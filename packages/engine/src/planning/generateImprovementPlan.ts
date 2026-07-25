/**
 * Phase C — ImprovementPlan generation.
 *
 * Folds Instances into domain-level PlanSteps (not one step per finding).
 * Deterministic: same repository state → same plan structure and order.
 * Does not execute Corrections or Restructure.
 */

import type {
  Act,
  ImprovementPlan,
  Instance,
  PlanEvidence,
  PlanRisk,
  PlanStep,
} from "@devrefract/shared";
import type { PackagedCorrection } from "../transforms/types.js";
import { computeBlastRadius } from "../understanding/blastRadius.js";
import type {
  DomainArea,
  OwnershipAssignment,
  RepositoryUnderstanding,
} from "../understanding/types.js";
import type { GenerateImprovementPlanInput } from "./types.js";
import { rememberPlan } from "./registry.js";

const UNGROUPED = "__ungrouped__";

type StepKind =
  | "security_integrity"
  | "local_correctness"
  | "separate_responsibilities"
  | "extract_duplication"
  | "reduce_state"
  | "address_findings";

const SEPARATION_SIGS = new Set([
  "fetch_in_component",
  "business_logic_in_ui",
  "layer_violation",
  "prop_drilling",
]);

const STATE_SIGS = new Set(["state_explosion", "dead_state"]);

const DUPLICATE_SIGS = new Set(["duplicate_logic"]);

const LOCAL_CORRECT_SIGS = new Set([
  "effect_deps_gap",
  "effect_leak",
  "missing_timeout",
]);

const SECURITY_SIGS = new Set([
  "secret_in_source",
  "dangerous_code_execution",
  "unsafe_command_execution",
  "sql_injection_risk",
  "weak_cryptography",
]);

const KIND_ORDER: Record<StepKind, number> = {
  security_integrity: 0,
  local_correctness: 1,
  separate_responsibilities: 2,
  extract_duplication: 3,
  reduce_state: 4,
  address_findings: 5,
};

interface DomainBucket {
  domainId: string;
  domainName: string;
  domain?: DomainArea;
  instances: Instance[];
}

interface StepDraft {
  kind: StepKind;
  domainId: string;
  domainName: string;
  title: string;
  description: string;
  instances: Instance[];
  act: Act;
  correctionId?: string;
  changeSetId?: string;
  affectedFiles: string[];
  affectedDomains: string[];
  risk: PlanRisk;
  confidence: number;
  evidence: PlanEvidence;
  validationRequirements: string[];
  /** Temporary dependency keys: `${domainId}:${kind}` */
  dependsOnKinds: StepKind[];
  priorityScore: number;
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

function severityWeight(sev: Instance["severity"]): number {
  if (sev === "high") return 3;
  if (sev === "low") return 1;
  return 2;
}

function riskRank(r: PlanRisk): number {
  if (r === "high") return 3;
  if (r === "medium") return 2;
  return 1;
}

function bumpRisk(r: PlanRisk): PlanRisk {
  if (r === "low") return "medium";
  if (r === "medium") return "high";
  return "high";
}

function maxRisk(a: PlanRisk, b: PlanRisk): PlanRisk {
  return riskRank(a) >= riskRank(b) ? a : b;
}

function minConfidence(instances: Instance[]): number {
  if (instances.length === 0) return 0;
  return Math.min(...instances.map((i) => i.confidence ?? 50));
}

function avgConfidence(instances: Instance[]): number {
  if (instances.length === 0) return 0;
  const sum = instances.reduce((acc, i) => acc + (i.confidence ?? 50), 0);
  return Math.round(sum / instances.length);
}

function uniqueSorted(values: string[]): string[] {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b));
}

function resolveDomainForFile(
  filePath: string,
  domains: DomainArea[],
): DomainArea | undefined {
  const norm = filePath.replace(/\\/g, "/");
  const hits = domains.filter(
    (d) =>
      d.files.some((f) => f.replace(/\\/g, "/") === norm) ||
      norm.startsWith(d.rootPath.replace(/\\/g, "/") + "/"),
  );
  if (hits.length === 0) return undefined;
  hits.sort(
    (a, b) =>
      b.rootPath.length - a.rootPath.length || a.id.localeCompare(b.id),
  );
  return hits[0];
}

function bucketInstances(
  instances: Instance[],
  domains: DomainArea[],
): DomainBucket[] {
  const map = new Map<string, DomainBucket>();

  for (const inst of [...instances].sort((a, b) => a.id.localeCompare(b.id))) {
    const domain = resolveDomainForFile(inst.filePath, domains);
    const domainId = domain?.id ?? UNGROUPED;
    const domainName = domain?.name ?? "Cross-cutting";
    const bucket = map.get(domainId) ?? {
      domainId,
      domainName,
      domain,
      instances: [],
    };
    bucket.instances.push(inst);
    map.set(domainId, bucket);
  }

  return [...map.values()].sort((a, b) => a.domainId.localeCompare(b.domainId));
}

function partitionByFamily(instances: Instance[]): Record<StepKind, Instance[]> {
  const out: Record<StepKind, Instance[]> = {
    security_integrity: [],
    local_correctness: [],
    separate_responsibilities: [],
    extract_duplication: [],
    reduce_state: [],
    address_findings: [],
  };

  for (const inst of instances) {
    if (SECURITY_SIGS.has(inst.signatureId)) {
      out.security_integrity.push(inst);
    } else if (LOCAL_CORRECT_SIGS.has(inst.signatureId)) {
      out.local_correctness.push(inst);
    } else if (SEPARATION_SIGS.has(inst.signatureId)) {
      out.separate_responsibilities.push(inst);
    } else if (DUPLICATE_SIGS.has(inst.signatureId)) {
      out.extract_duplication.push(inst);
    } else if (STATE_SIGS.has(inst.signatureId)) {
      out.reduce_state.push(inst);
    } else {
      out.address_findings.push(inst);
    }
  }

  return out;
}

function ownershipForFiles(
  files: string[],
  ownership: OwnershipAssignment[],
): {
  knownRatio: number;
  unknowns: string[];
  responsibilities: string[];
} {
  const byPath = new Map(ownership.map((o) => [o.filePath, o]));
  let known = 0;
  const unknowns: string[] = [];
  const responsibilities = new Set<string>();

  for (const f of files) {
    const o = byPath.get(f);
    if (!o || o.primary === "unknown" || o.grade === "unknown") {
      unknowns.push(`Ownership unknown for ${f}`);
    } else {
      known += 1;
      for (const r of o.responsibilities) responsibilities.add(r);
    }
  }

  return {
    knownRatio: files.length === 0 ? 0 : known / files.length,
    unknowns: uniqueSorted(unknowns),
    responsibilities: [...responsibilities].sort(),
  };
}

function blastScore(
  files: string[],
  understanding: RepositoryUnderstanding,
): number {
  let score = 0;
  for (const f of files) {
    const br = computeBlastRadius(f, understanding.graph);
    score += br.direct.length + Math.min(br.transitive.length, 20);
  }
  return score;
}

function pickAct(instances: Instance[]): Act {
  if (instances.some((i) => i.act === "refuse")) return "refuse";
  if (instances.some((i) => i.act === "advise")) return "advise";
  if (instances.every((i) => i.act === "correct")) return "correct";
  return "advise";
}

function pickCorrectionId(
  instances: Instance[],
  corrections: PackagedCorrection[],
): string | undefined {
  const byInstance = new Map(corrections.map((c) => [c.instanceId, c]));
  const ready = instances
    .map((i) => byInstance.get(i.id))
    .filter((c): c is PackagedCorrection => Boolean(c?.ready));
  ready.sort((a, b) => a.id.localeCompare(b.id));
  return ready[0]?.id;
}

function pickChangeSetId(
  instances: Instance[],
  corrections: PackagedCorrection[],
): string | undefined {
  const byInstance = new Map(corrections.map((c) => [c.instanceId, c]));
  const withCs = instances
    .map((i) => byInstance.get(i.id))
    .filter((c): c is PackagedCorrection => Boolean(c?.ready && c.changeSetId));
  withCs.sort((a, b) => a.id.localeCompare(b.id));
  return withCs[0]?.changeSetId;
}

function buildEvidence(
  instances: Instance[],
  supportingEvidence: string[],
  confidenceFactors: string[],
  uncertainties: string[],
): PlanEvidence {
  return {
    supportingInstances: uniqueSorted(instances.map((i) => i.id)),
    supportingEvidence: uniqueSorted(supportingEvidence),
    confidenceFactors: uniqueSorted(confidenceFactors),
    uncertainties: uniqueSorted(uncertainties),
  };
}

function draftStep(args: {
  kind: StepKind;
  bucket: DomainBucket;
  instances: Instance[];
  understanding: RepositoryUnderstanding;
  corrections: PackagedCorrection[];
  title: string;
  description: string;
  supportingEvidence: string[];
  confidenceFactors: string[];
  uncertainties: string[];
  validationRequirements: string[];
  dependsOnKinds: StepKind[];
  baseRisk: PlanRisk;
}): StepDraft {
  const files = uniqueSorted(args.instances.map((i) => i.filePath));
  const own = ownershipForFiles(files, args.understanding.ownership);
  const blast = blastScore(files, args.understanding);
  const act = pickAct(args.instances);
  let risk = args.baseRisk;
  let confidence = avgConfidence(args.instances);

  const uncertainties = [...args.uncertainties, ...own.unknowns];
  if (args.bucket.domain?.uncertainty?.length) {
    uncertainties.push(...args.bucket.domain.uncertainty);
  }
  if (own.knownRatio < 0.5) {
    risk = bumpRisk(risk);
    confidence = Math.max(0, confidence - 15);
    uncertainties.push("Ownership boundaries are uncertain for affected files");
  }
  if (args.bucket.domain && args.bucket.domain.grade === "unknown") {
    risk = bumpRisk(risk);
    confidence = Math.max(0, confidence - 10);
    uncertainties.push(`Domain ${args.bucket.domainName} boundaries are uncertain`);
  }
  if (args.instances.some((i) => (i.uncertaintyFactors?.length ?? 0) > 0)) {
    confidence = Math.max(0, confidence - 5);
    for (const i of args.instances) {
      for (const u of i.uncertaintyFactors ?? []) {
        uncertainties.push(u);
      }
    }
  }

  const confidenceFactors = [
    ...args.confidenceFactors,
    `avg_instance_confidence=${avgConfidence(args.instances)}`,
    `min_instance_confidence=${minConfidence(args.instances)}`,
    `blast_score=${blast}`,
    `ownership_known_ratio=${own.knownRatio.toFixed(2)}`,
  ];

  if (own.responsibilities.length > 0) {
    confidenceFactors.push(
      `observed_responsibilities=${own.responsibilities.join(",")}`,
    );
  }

  const severity = Math.max(
    ...args.instances.map((i) => severityWeight(i.severity)),
    1,
  );
  const priorityScore =
    severity * 100 +
    Math.min(blast, 50) * 2 +
    confidence -
    riskRank(risk) * 25 +
    (act === "correct" ? 10 : 0) -
    KIND_ORDER[args.kind];

  return {
    kind: args.kind,
    domainId: args.bucket.domainId,
    domainName: args.bucket.domainName,
    title: args.title,
    description: args.description,
    instances: args.instances,
    act,
    correctionId: pickCorrectionId(args.instances, args.corrections),
    changeSetId: pickChangeSetId(args.instances, args.corrections),
    affectedFiles: files,
    affectedDomains:
      args.bucket.domainId === UNGROUPED ? [] : [args.bucket.domainName],
    risk,
    confidence: Math.round(Math.min(100, Math.max(0, confidence))),
    evidence: buildEvidence(
      args.instances,
      args.supportingEvidence,
      confidenceFactors,
      uncertainties,
    ),
    validationRequirements: args.validationRequirements,
    dependsOnKinds: args.dependsOnKinds,
    priorityScore,
  };
}

function foldBucket(
  bucket: DomainBucket,
  understanding: RepositoryUnderstanding,
  corrections: PackagedCorrection[],
): StepDraft[] {
  const families = partitionByFamily(bucket.instances);
  const drafts: StepDraft[] = [];
  const domainLabel =
    bucket.domainId === UNGROUPED
      ? "cross-cutting areas"
      : `the ${bucket.domainName} domain`;

  const domainMixed = Boolean(bucket.domain?.mixed);
  const responsibilities = uniqueSorted(
    bucket.domain?.responsibilities?.filter((r) => r !== "unknown") ?? [],
  );

  const hasSeparation = families.separate_responsibilities.length > 0;
  const hasOtherFamilies =
    families.extract_duplication.length +
      families.reduce_state.length +
      families.address_findings.length >
    0;

  if (families.security_integrity.length > 0) {
    const sec = families.security_integrity;
    const highRisk = sec.some((i) => i.severity === "high");
    drafts.push(
      draftStep({
        kind: "security_integrity",
        bucket,
        instances: sec,
        understanding,
        corrections,
        title: `Remediate security integrity issues in ${bucket.domainName}`,
        description: [
          `Security-domain findings in ${domainLabel} indicate software integrity risks.`,
          `Signatures: ${uniqueSorted(sec.map((i) => i.signatureId)).join(", ")}.`,
          "Automatic remediation is refused when Evidence is incomplete — prefer manual env/config moves and parameterized APIs.",
        ].join(" "),
        supportingEvidence: sec.map(
          (i) =>
            `${i.signatureId} at ${i.filePath}:${i.startLine}${i.snippet ? ` — ${i.snippet.slice(0, 80)}` : ""}`,
        ),
        confidenceFactors: [
          "security_domain",
          `signature_count=${sec.length}`,
        ],
        uncertainties: [
          "Security Corrects are scarce — most steps require human remediation",
        ],
        validationRequirements: [
          "typecheck",
          "manual_review",
          "no_secret_exfiltration",
        ],
        dependsOnKinds: [],
        baseRisk: highRisk ? "high" : "medium",
      }),
    );
  }

  // Prefer one domain narrative over per-finding steps
  if (
    hasSeparation &&
    (domainMixed ||
      families.separate_responsibilities.length >= 2 ||
      hasOtherFamilies ||
      responsibilities.length >= 2)
  ) {
    const sepInstances = [
      ...families.separate_responsibilities,
      // Fold related advise/correct signals into the same narrative when mixed
      ...(domainMixed ? families.address_findings : []),
    ];
    const uniqueSep = uniqueById(sepInstances);
    const respList =
      responsibilities.length > 0
        ? responsibilities.join(", ")
        : "presentation, data access, and business rules";

    drafts.push(
      draftStep({
        kind: "separate_responsibilities",
        bucket,
        instances: uniqueSep,
        understanding,
        corrections,
        title: `Separate ${bucket.domainName} responsibilities`,
        description: [
          `${domainLabel} mixes concerns that should not share one boundary.`,
          `Observed responsibilities: ${respList}.`,
          `Related findings (${uniqueSorted(uniqueSep.map((i) => i.signatureId)).join(", ")}) support a domain-level separation strategy before further structural work.`,
        ].join(" "),
        supportingEvidence: [
          ...uniqueSep.map(
            (i) =>
              `${i.signatureId} at ${i.filePath}:${i.startLine}${i.snippet ? ` — ${i.snippet.slice(0, 80)}` : ""}`,
          ),
          ...(bucket.domain?.evidence ?? []),
        ],
        confidenceFactors: [
          domainMixed ? "domain_marked_mixed" : "multi_signature_cluster",
          `signature_count=${uniqueSep.length}`,
        ],
        uncertainties: [],
        validationRequirements: [
          "typecheck",
          "manual_review",
          "no_execution_in_phase_c",
        ],
        dependsOnKinds: [],
        baseRisk: "medium",
      }),
    );
    families.address_findings = domainMixed ? [] : families.address_findings;
  } else if (hasSeparation) {
    // Single separation-class finding still becomes a domain step, not a raw "fix X"
    drafts.push(
      draftStep({
        kind: "separate_responsibilities",
        bucket,
        instances: families.separate_responsibilities,
        understanding,
        corrections,
        title: `Clarify ${bucket.domainName} boundaries`,
        description: `Findings in ${domainLabel} indicate UI/data/business coupling. Treat as a responsibility boundary improvement, not an isolated warning.`,
        supportingEvidence: families.separate_responsibilities.map(
          (i) => `${i.signatureId} at ${i.filePath}:${i.startLine}`,
        ),
        confidenceFactors: ["single_cluster_separation"],
        uncertainties: [],
        validationRequirements: ["typecheck", "manual_review"],
        dependsOnKinds: [],
        baseRisk: "medium",
      }),
    );
  }

  if (families.local_correctness.length > 0) {
    drafts.push(
      draftStep({
        kind: "local_correctness",
        bucket,
        instances: families.local_correctness,
        understanding,
        corrections,
        title: `Stabilize local correctness in ${bucket.domainName}`,
        description: `High-confidence, reversible Correct-class findings in ${domainLabel} should land before broader structural moves.`,
        supportingEvidence: families.local_correctness.map(
          (i) => `${i.signatureId} at ${i.filePath}:${i.startLine}`,
        ),
        confidenceFactors: ["local_correct_family"],
        uncertainties: [],
        validationRequirements: ["typecheck", "test"],
        dependsOnKinds: [],
        baseRisk: "low",
      }),
    );
  }

  if (families.extract_duplication.length > 0) {
    drafts.push(
      draftStep({
        kind: "extract_duplication",
        bucket,
        instances: families.extract_duplication,
        understanding,
        corrections,
        title: `Extract duplicated logic in ${bucket.domainName}`,
        description: `Repeated pure logic was detected across ${domainLabel}. Extract shared utilities after ownership boundaries are clear.`,
        supportingEvidence: families.extract_duplication.map(
          (i) => `${i.signatureId} at ${i.filePath}:${i.startLine}`,
        ),
        confidenceFactors: ["duplicate_logic_family"],
        uncertainties: [],
        validationRequirements: ["typecheck", "test"],
        dependsOnKinds: hasSeparation ? ["separate_responsibilities"] : [],
        baseRisk: "low",
      }),
    );
  }

  if (families.reduce_state.length > 0) {
    drafts.push(
      draftStep({
        kind: "reduce_state",
        bucket,
        instances: families.reduce_state,
        understanding,
        corrections,
        title: `Reduce state complexity in ${bucket.domainName}`,
        description: `State ownership in ${domainLabel} is unclear or overloaded. Simplify state after responsibilities are separated.`,
        supportingEvidence: families.reduce_state.map(
          (i) => `${i.signatureId} at ${i.filePath}:${i.startLine}`,
        ),
        confidenceFactors: ["state_family"],
        uncertainties: [],
        validationRequirements: ["typecheck", "manual_review"],
        dependsOnKinds: hasSeparation ? ["separate_responsibilities"] : [],
        baseRisk: "medium",
      }),
    );
  }

  if (families.address_findings.length > 0) {
    drafts.push(
      draftStep({
        kind: "address_findings",
        bucket,
        instances: families.address_findings,
        understanding,
        corrections,
        title: `Address remaining ${bucket.domainName} findings`,
        description: `Residual findings in ${domainLabel} that do not yet form a stronger domain narrative.`,
        supportingEvidence: families.address_findings.map(
          (i) => `${i.signatureId} at ${i.filePath}:${i.startLine}`,
        ),
        confidenceFactors: ["residual_findings"],
        uncertainties: ["Residual cluster — strategy may refine as catalog grows"],
        validationRequirements: ["typecheck", "manual_review"],
        dependsOnKinds: hasSeparation ? ["separate_responsibilities"] : [],
        baseRisk: "medium",
      }),
    );
  }

  return drafts;
}

function uniqueById(instances: Instance[]): Instance[] {
  const map = new Map<string, Instance>();
  for (const i of instances) map.set(i.id, i);
  return [...map.values()].sort((a, b) => a.id.localeCompare(b.id));
}

function orderDrafts(drafts: StepDraft[]): StepDraft[] {
  const byDomain = new Map<string, StepDraft[]>();
  for (const d of drafts) {
    const list = byDomain.get(d.domainId) ?? [];
    list.push(d);
    byDomain.set(d.domainId, list);
  }

  const domainIds = [...byDomain.keys()].sort((a, b) => {
    const scoreA = Math.max(
      ...byDomain.get(a)!.map((d) => d.priorityScore),
      0,
    );
    const scoreB = Math.max(
      ...byDomain.get(b)!.map((d) => d.priorityScore),
      0,
    );
    if (scoreB !== scoreA) return scoreB - scoreA;
    return a.localeCompare(b);
  });

  const result: StepDraft[] = [];
  for (const domainId of domainIds) {
    const domainDrafts = [...byDomain.get(domainId)!].sort((a, b) => {
      // Kind order encodes safe deps: local → separate → extract → state → residual
      const kindDiff = KIND_ORDER[a.kind] - KIND_ORDER[b.kind];
      if (kindDiff !== 0) return kindDiff;
      if (b.priorityScore !== a.priorityScore) {
        return b.priorityScore - a.priorityScore;
      }
      return a.title.localeCompare(b.title);
    });
    result.push(...domainDrafts);
  }
  return result;
}

function toPlanSteps(drafts: StepDraft[], repositoryId: string): PlanStep[] {
  const keyToId = new Map<string, string>();

  for (const d of drafts) {
    const key = `${d.domainId}:${d.kind}`;
    const id = `ps_${stableHash([
      repositoryId,
      d.domainId,
      d.kind,
      ...d.instances.map((i) => i.id),
    ])}`;
    keyToId.set(key, id);
  }

  return drafts.map((d, index) => {
    const id = keyToId.get(`${d.domainId}:${d.kind}`)!;
    const dependencies = d.dependsOnKinds
      .map((k) => keyToId.get(`${d.domainId}:${k}`))
      .filter((x): x is string => Boolean(x));

    return {
      id,
      order: index + 1,
      title: d.title,
      description: d.description,
      instanceIds: uniqueSorted(d.instances.map((i) => i.id)),
      act: d.act,
      correctionId: d.correctionId,
      changeSetId: d.changeSetId,
      affectedFiles: d.affectedFiles,
      affectedDomains: d.affectedDomains,
      risk: d.risk,
      confidence: d.confidence,
      evidence: d.evidence,
      dependencies,
      validationRequirements: d.validationRequirements,
    };
  });
}

function emptyPlan(
  repositoryId: string,
  createdAt: string,
  understanding: RepositoryUnderstanding,
): ImprovementPlan {
  const id = `plan_${stableHash([repositoryId, "empty"])}`;
  const plan: ImprovementPlan = {
    id,
    repositoryId,
    createdAt,
    status: "ready_for_review",
    scope: "repository",
    summary:
      "No open Instances — no improvement steps. Understanding is available for future planning.",
    instanceIds: [],
    domains: understanding.domains.map((d) => d.name).sort(),
    planSteps: [],
    overallRisk: "low",
    overallConfidence: understanding.summary.ownershipKnownRatio > 0.5 ? 80 : 55,
    evidence: {
      supportingInstances: [],
      supportingEvidence: [
        `modules=${understanding.summary.moduleCount}`,
        `domains=${understanding.summary.domainCount}`,
      ],
      confidenceFactors: [
        `ownership_known_ratio=${understanding.summary.ownershipKnownRatio.toFixed(2)}`,
      ],
      uncertainties: [...understanding.summary.unknowns],
    },
  };
  return plan;
}

/**
 * Generate a deterministic ImprovementPlan from Understanding + Instances.
 * Does not mutate the repository.
 */
export function generateImprovementPlan(
  input: GenerateImprovementPlanInput,
): ImprovementPlan {
  const createdAt = input.createdAt ?? new Date().toISOString();
  const { repositoryId, understanding, instances, corrections } = input;

  const openInstances = instances
    .filter((i) => i.status === "open")
    .sort((a, b) => a.id.localeCompare(b.id));

  if (openInstances.length === 0) {
    const plan = emptyPlan(repositoryId, createdAt, understanding);
    rememberPlan(plan);
    return plan;
  }

  const buckets = bucketInstances(openInstances, understanding.domains);
  const drafts: StepDraft[] = [];
  for (const bucket of buckets) {
    drafts.push(...foldBucket(bucket, understanding, corrections));
  }

  const ordered = orderDrafts(drafts);
  const planSteps = toPlanSteps(ordered, repositoryId);

  const overallRisk = planSteps.reduce<PlanRisk>(
    (acc, s) => maxRisk(acc, s.risk),
    "low",
  );
  const overallConfidence =
    planSteps.length === 0
      ? 0
      : Math.round(
          planSteps.reduce((acc, s) => acc + s.confidence, 0) / planSteps.length,
        );

  const domainNames = uniqueSorted(
    planSteps.flatMap((s) => s.affectedDomains).filter(Boolean),
  );

  const summaryParts = [
    `Proposed ${planSteps.length} improvement step${planSteps.length === 1 ? "" : "s"}`,
    domainNames.length > 0
      ? `across ${domainNames.join(", ")}`
      : "across cross-cutting areas",
    `from ${openInstances.length} open Instance${openInstances.length === 1 ? "" : "s"}.`,
    "Steps are recommendations only — Phase C does not execute changes.",
  ];

  const plan: ImprovementPlan = {
    id: `plan_${stableHash([
      repositoryId,
      ...openInstances.map((i) => i.id),
      ...planSteps.map((s) => s.id),
    ])}`,
    repositoryId,
    createdAt,
    status: "ready_for_review",
    scope: "repository",
    summary: summaryParts.join(" "),
    instanceIds: uniqueSorted(openInstances.map((i) => i.id)),
    domains: domainNames.length
      ? domainNames
      : uniqueSorted(understanding.domains.map((d) => d.name)),
    planSteps,
    overallRisk,
    overallConfidence,
    evidence: {
      supportingInstances: uniqueSorted(openInstances.map((i) => i.id)),
      supportingEvidence: planSteps.flatMap((s) =>
        s.evidence.supportingEvidence.slice(0, 3),
      ),
      confidenceFactors: [
        `step_count=${planSteps.length}`,
        `domain_count=${domainNames.length}`,
        `overall_confidence=${overallConfidence}`,
      ],
      uncertainties: uniqueSorted(
        planSteps.flatMap((s) => s.evidence.uncertainties),
      ),
    },
  };

  rememberPlan(plan);
  return plan;
}
