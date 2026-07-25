/**
 * Phase E — Controlled Restructure plan generation.
 * Evidence-driven bounded structural ops — never generative architecture rewrite.
 */

import type {
  ImprovementPlan,
  Instance,
  PlanEvidence,
  PlanRisk,
  PlanStep,
  RestructureOperation,
  RestructureOperationType,
  RestructurePlan,
} from "@devrefract/shared";
import type { FileMap } from "../types.js";
import type { RepositoryUnderstanding } from "../understanding/types.js";
import { computeBlastRadius } from "../understanding/blastRadius.js";
import type { PackagedCorrection } from "../transforms/types.js";
import { rememberRestructurePlan } from "./registry.js";

export interface GenerateRestructurePlansInput {
  repositoryId: string;
  understanding: RepositoryUnderstanding;
  improvementPlan: ImprovementPlan;
  instances: Instance[];
  corrections: PackagedCorrection[];
  files: FileMap;
  createdAt?: string;
}

function stableHash(parts: string[]): string {
  let h = 2166136261;
  const s = parts.join("|");
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

function uniqueSorted(values: string[]): string[] {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b));
}

function ownershipStrong(
  files: string[],
  understanding: RepositoryUnderstanding,
): { ok: boolean; ratio: number; unknowns: string[] } {
  const byPath = new Map(understanding.ownership.map((o) => [o.filePath, o]));
  let known = 0;
  const unknowns: string[] = [];
  for (const f of files) {
    const o = byPath.get(f);
    if (
      !o ||
      o.primary === "unknown" ||
      o.grade === "unknown" ||
      o.confidence < 60
    ) {
      unknowns.push(`Ownership weak/unknown for ${f}`);
    } else {
      known += 1;
    }
  }
  const ratio = files.length === 0 ? 0 : known / files.length;
  return { ok: ratio >= 0.6, ratio, unknowns };
}

function opId(
  type: RestructureOperationType,
  source: string,
  destination: string,
): string {
  return `rop_${stableHash([type, source, destination])}`;
}

function makeEvidence(
  instanceIds: string[],
  supporting: string[],
  factors: string[],
  uncertainties: string[],
): PlanEvidence {
  return {
    supportingInstances: uniqueSorted(instanceIds),
    supportingEvidence: uniqueSorted(supporting),
    confidenceFactors: uniqueSorted(factors),
    uncertainties: uniqueSorted(uncertainties),
  };
}

function isSeparationStep(step: PlanStep): boolean {
  const t = step.title.toLowerCase();
  return (
    t.includes("responsibilit") ||
    t.includes("boundaries") ||
    t.includes("separate")
  );
}

function isExtractStep(step: PlanStep): boolean {
  return /duplicat|extract/i.test(step.title);
}

function opsForSeparation(input: {
  step: PlanStep;
  instances: Instance[];
  corrections: PackagedCorrection[];
  understanding: RepositoryUnderstanding;
}): RestructureOperation[] {
  const ops: RestructureOperation[] = [];
  const stepInstances = input.instances.filter((i) =>
    input.step.instanceIds.includes(i.id),
  );
  const fetchLike = stepInstances.filter((i) =>
    ["fetch_in_component", "business_logic_in_ui", "layer_violation"].includes(
      i.signatureId,
    ),
  );
  if (fetchLike.length === 0) return ops;

  const primary = [...fetchLike].sort((a, b) =>
    a.filePath.localeCompare(b.filePath),
  )[0]!;
  const own = ownershipStrong([primary.filePath], input.understanding);
  const br = computeBlastRadius(primary.filePath, input.understanding.graph);
  const blastOk = br.transitive.length <= 25;

  const dir = primary.filePath
    .replace(/\\/g, "/")
    .split("/")
    .slice(0, -1)
    .join("/");
  const componentName =
    primary.filePath.split("/").pop()?.replace(/\.(tsx?|jsx?)$/, "") ?? "Module";
  const destination = `${dir}/services/${componentName}Api.ts`;

  let confidence = Math.min(
    input.step.confidence,
    Math.round(70 + own.ratio * 20),
  );
  const uncertainties = [...own.unknowns];
  if (!own.ok) {
    confidence = Math.max(0, confidence - 20);
    uncertainties.push(
      "Ownership Evidence insufficient for high-confidence restructure",
    );
  }
  if (!blastOk) {
    confidence = Math.max(0, confidence - 15);
    uncertainties.push("Blast radius too large for automatic boundary creation");
  }

  const readyCs = input.corrections.find(
    (c) =>
      c.ready &&
      c.changeSetId &&
      (input.step.changeSetId === c.changeSetId ||
        c.instanceId === primary.id ||
        c.filePath === primary.filePath),
  );

  if (!own.ok && !readyCs) {
    return ops;
  }

  // Prefer Correction create path (services/ or domain/) over invented Api path
  const createPath = readyCs?.files?.find((f) => f.kind === "create")?.path;
  const dest = createPath ?? destination;

  const evidence = makeEvidence(
    fetchLike.map((i) => i.id),
    [
      `${primary.signatureId} at ${primary.filePath}`,
      `Target service boundary: ${dest}`,
      ...input.understanding.domains
        .filter((d) => d.files.includes(primary.filePath))
        .flatMap((d) => d.evidence),
    ],
    [
      `ownership_ratio=${own.ratio.toFixed(2)}`,
      `blast_direct=${br.direct.length}`,
      readyCs ? "backed_by_ready_changeset" : "proposed_boundary",
    ],
    uncertainties,
  );

  const boundaryId = opId("CREATE_BOUNDARY", primary.filePath, dest);
  ops.push({
    id: boundaryId,
    type: "CREATE_BOUNDARY",
    source: primary.filePath,
    destination: dest,
    affectedFiles: uniqueSorted([primary.filePath, dest, ...br.direct]),
    dependencies: [],
    reason:
      `${componentName} mixes presentation with data access. ` +
      `Creating a service boundary at ${dest} isolates API responsibility.`,
    risk: confidence >= 75 ? "medium" : "high",
    confidence,
    evidence,
    validationRequirements: [
      "typecheck",
      "import_integrity",
      "manual_review",
      "human_approval_required",
    ],
  });

  ops.push({
    id: opId("RELOCATE_RESPONSIBILITY", primary.filePath, dest),
    type: "RELOCATE_RESPONSIBILITY",
    source: primary.filePath,
    destination: dest,
    affectedFiles: uniqueSorted([primary.filePath, dest]),
    dependencies: [boundaryId],
    reason:
      "Relocate deterministic API/fetch responsibility out of the presentation module into the new service boundary.",
    risk: "medium",
    confidence: Math.max(0, confidence - 3),
    evidence,
    validationRequirements: [
      "typecheck",
      "project_validate",
      "human_approval_required",
    ],
  });

  return ops;
}

function opsForExtract(input: {
  step: PlanStep;
  instances: Instance[];
  corrections: PackagedCorrection[];
  understanding: RepositoryUnderstanding;
}): RestructureOperation[] {
  const ops: RestructureOperation[] = [];
  const dups = input.instances.filter(
    (i) =>
      input.step.instanceIds.includes(i.id) &&
      i.signatureId === "duplicate_logic",
  );
  if (dups.length === 0) return ops;

  const corr = input.corrections.find(
    (c) =>
      c.ready &&
      c.files &&
      c.files.some((f) => f.kind === "create" && f.path.includes("_shared")),
  );
  const created = corr?.files?.find(
    (f) => f.kind === "create" && f.path.includes("_shared"),
  );
  if (!created || !corr) return ops;

  const sources = uniqueSorted(
    dups.map((d) => d.filePath).concat(corr.filePath),
  );
  const own = ownershipStrong(sources, input.understanding);
  let confidence = Math.min(corr.confidence ?? 85, input.step.confidence);
  const uncertainties = [...own.unknowns];
  if (!own.ok) confidence = Math.max(0, confidence - 15);

  ops.push({
    id: opId("EXTRACT_MODULE", sources[0]!, created.path),
    type: "EXTRACT_MODULE",
    source: sources.join(","),
    destination: created.path,
    affectedFiles: uniqueSorted([
      ...sources,
      created.path,
      ...(corr.files?.map((f) => f.path) ?? []),
    ]),
    dependencies: [],
    reason:
      "Identical pure logic spans modules. Extract into a shared utility module and rewrite imports — bounded EXTRACT_MODULE.",
    risk: "low",
    confidence,
    evidence: makeEvidence(
      dups.map((d) => d.id),
      [`Shared module ${created.path}`, `Correction ${corr.id}`],
      [
        `multi_file=${corr.files?.length ?? 0}`,
        `ownership_ratio=${own.ratio.toFixed(2)}`,
      ],
      uncertainties,
    ),
    validationRequirements: [
      "typecheck",
      "import_integrity",
      "human_approval_required",
    ],
  });

  return ops;
}

function opsForMoveUtility(input: {
  step: PlanStep;
  understanding: RepositoryUnderstanding;
  files: FileMap;
}): RestructureOperation[] {
  const ops: RestructureOperation[] = [];
  const domainFiles = input.understanding.domains
    .filter((d) => input.step.affectedDomains.includes(d.name))
    .flatMap((d) => d.files);
  const utilCandidates = uniqueSorted([
    ...input.step.affectedFiles,
    ...domainFiles,
  ]).filter(
    (f) =>
      /\/(utils|lib|helpers)\//.test(f) &&
      /\.(tsx?|jsx?)$/.test(f) &&
      input.files[f] !== undefined,
  );

  for (const source of uniqueSorted(utilCandidates)) {
    const own = input.understanding.ownership.find((o) => o.filePath === source);
    // Path heuristic: utils/lib/helpers count as utility candidates when ownership weak
    const pathIsUtil = /\/(utils|lib|helpers)\//.test(source);
    if (own?.grade === "contradicted") continue;
    if (own && own.primary === "presentation") continue;
    if (own && own.confidence < 40 && !pathIsUtil) continue;
    if (
      own &&
      own.primary !== "utility" &&
      own.primary !== "business_logic" &&
      own.primary !== "unknown" &&
      !pathIsUtil
    ) {
      continue;
    }

    const importers = input.understanding.graph.importedBy[source] ?? [];
    if (importers.some((p) => input.files[p] === undefined)) continue;
    if (importers.length === 0 || importers.length > 12) continue;

    const base = source.split("/").pop()!.replace(/\.(tsx?|jsx?)$/, "");
    const parent = source.replace(/\\/g, "/").split("/").slice(0, -1).join("/");
    if (source.endsWith("/index.ts") || source.endsWith("/index.tsx")) continue;
    // Prefer sibling domain/ folder — avoids pricing.ts vs pricing/index.ts clash
    const grand = parent.split("/").slice(0, -1).join("/");
    const leaf = parent.split("/").pop();
    const destination =
      leaf === "utils" || leaf === "lib" || leaf === "helpers"
        ? `${grand}/domain/${base}.ts`
        : `${parent}/${base}Module.ts`;
    if (input.files[destination] !== undefined) continue;
    if (destination === source) continue;

    const br = computeBlastRadius(source, input.understanding.graph);
    const baseConf = own?.confidence ?? (pathIsUtil ? 75 : 50);
    const confidence = Math.min(
      88,
      Math.round(baseConf - (importers.length > 5 ? 8 : 0) - (own?.grade === "unknown" ? 10 : 0)),
    );

    const uncertainties = [...(own?.uncertainty ?? [])];
    if (!own || own.grade === "unknown" || own.primary === "unknown") {
      uncertainties.push("Ownership inferred from path heuristic (utils/lib)");
    }

    ops.push({
      id: opId("MOVE_MODULE", source, destination),
      type: "MOVE_MODULE",
      source,
      destination,
      affectedFiles: uniqueSorted([source, destination, ...importers]),
      dependencies: [],
      reason:
        `${source} is a ${own?.primary ?? "utility"} module with known importers. ` +
        `Moving to ${destination} clarifies module boundary; source path is removed after importers resolve via index.`,
      risk: importers.length <= 3 ? "medium" : "high",
      confidence,
      evidence: makeEvidence(
        input.step.instanceIds,
        [
          `Ownership primary=${own?.primary ?? "path:utility"} grade=${own?.grade ?? "qualified"}`,
          `Importers: ${importers.join(", ")}`,
          ...(own?.evidence ?? [`Path ${source} under utils/lib/helpers`]),
        ],
        [
          `importer_count=${importers.length}`,
          `blast_direct=${br.direct.length}`,
          "move_preserves_export_surface",
        ],
        uncertainties,
      ),
      validationRequirements: [
        "typecheck",
        "import_integrity",
        "export_integrity",
        "human_approval_required",
      ],
    });
  }
  return ops;
}

function buildPlanFromStep(input: {
  repositoryId: string;
  createdAt: string;
  step: PlanStep;
  operations: RestructureOperation[];
  understanding: RepositoryUnderstanding;
}): RestructurePlan | null {
  if (input.operations.length === 0) return null;

  const affectedFiles = uniqueSorted(
    input.operations.flatMap((o) => o.affectedFiles),
  );
  const dependents: string[] = [];
  for (const f of affectedFiles) {
    const br = computeBlastRadius(f, input.understanding.graph);
    dependents.push(...br.direct);
  }

  const domain =
    input.step.affectedDomains[0] ??
    input.understanding.domains.find((d) =>
      d.files.some((f) => affectedFiles.includes(f)),
    )?.name ??
    "Cross-cutting";

  const risk: PlanRisk = input.operations.reduce<PlanRisk>((acc, o) => {
    const rank = { low: 1, medium: 2, high: 3 };
    return rank[o.risk] > rank[acc] ? o.risk : acc;
  }, "low");

  const confidence = Math.min(
    88,
    Math.round(
      input.operations.reduce((a, o) => a + o.confidence, 0) /
        input.operations.length,
    ),
  );

  const id = `rsp_${stableHash([
    input.repositoryId,
    input.step.id,
    ...input.operations.map((o) => o.id),
  ])}`;

  const plan: RestructurePlan = {
    id,
    repositoryId: input.repositoryId,
    createdAt: input.createdAt,
    status: "ready_for_review",
    domain,
    problemStatement: input.step.description,
    currentStructure: `Affected: ${affectedFiles.join(", ")}. Mixed/unclear boundaries per PlanStep "${input.step.title}".`,
    targetStructure: input.operations
      .map((o) => `${o.type}: ${o.source} → ${o.destination}`)
      .join("; "),
    relatedInstances: uniqueSorted(input.step.instanceIds),
    operations: input.operations,
    affectedFiles,
    affectedDomains: input.step.affectedDomains,
    blastRadius: {
      files: affectedFiles,
      modules: affectedFiles.filter((p) => /\.(tsx?|jsx?)$/.test(p)),
      dependents: uniqueSorted(dependents).filter(
        (d) => !affectedFiles.includes(d),
      ),
    },
    risk,
    confidence,
    evidence: makeEvidence(
      input.step.instanceIds,
      [input.step.title, ...input.operations.map((o) => o.reason)],
      [
        `operation_count=${input.operations.length}`,
        `confidence=${confidence}`,
        "never_unattended_safe",
      ],
      uniqueSorted(input.operations.flatMap((o) => o.evidence.uncertainties)),
    ),
    validationRequirements: uniqueSorted([
      "typecheck",
      "human_approval_required",
      ...input.operations.flatMap((o) => o.validationRequirements),
    ]),
    planStepId: input.step.id,
  };

  rememberRestructurePlan(plan);
  return plan;
}

/**
 * Generate RestructurePlans from ImprovementPlan steps.
 * Refuses when ownership/blast Evidence is weak and no ready ChangeSet backs the op.
 */
export function generateRestructurePlans(
  input: GenerateRestructurePlansInput,
): RestructurePlan[] {
  const createdAt = input.createdAt ?? new Date().toISOString();
  const plans: RestructurePlan[] = [];

  for (const step of input.improvementPlan.planSteps) {
    const operations: RestructureOperation[] = [];

    if (isSeparationStep(step)) {
      operations.push(
        ...opsForSeparation({
          step,
          instances: input.instances,
          corrections: input.corrections,
          understanding: input.understanding,
        }),
      );
      operations.push(
        ...opsForMoveUtility({
          step,
          understanding: input.understanding,
          files: input.files,
        }),
      );
    }

    if (isExtractStep(step)) {
      operations.push(
        ...opsForExtract({
          step,
          instances: input.instances,
          corrections: input.corrections,
          understanding: input.understanding,
        }),
      );
    }

    const byId = new Map(operations.map((o) => [o.id, o]));
    const plan = buildPlanFromStep({
      repositoryId: input.repositoryId,
      createdAt,
      step,
      operations: [...byId.values()],
      understanding: input.understanding,
    });
    if (plan) plans.push(plan);
  }

  return plans.sort((a, b) => a.id.localeCompare(b.id));
}

/** Lookup helper used by tests / API */
export function getRestructurePlanFromList(
  plans: RestructurePlan[],
  id: string,
): RestructurePlan | undefined {
  return plans.find((p) => p.id === id);
}
