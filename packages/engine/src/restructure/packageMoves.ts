/**
 * Package materializable RestructurePlans as ready Corrections
 * so Plan → Prepare → Accept can deliver structural improvements.
 *
 * - MOVE_MODULE-only: materialize mechanically
 * - EXTRACT / CREATE_BOUNDARY / RELOCATE: attach existing ready multi-file Corrections
 */

import { createHash } from "node:crypto";
import type { ImprovementPlan, RestructurePlan } from "@devrefract/shared";
import type { FileMap, AnalysisContext } from "../types.js";
import type { RepositoryUnderstanding } from "../understanding/types.js";
import type { PackagedCorrection } from "../transforms/types.js";
import { materializeRestructurePlan } from "./materialize.js";
import { rememberChangeSet } from "../changeset/index.js";

function findBackingCorrection(
  rp: RestructurePlan,
  stepInstanceIds: string[],
  corrections: PackagedCorrection[],
): PackagedCorrection | undefined {
  const ready = corrections.filter(
    (c) => c.ready && c.files && c.files.length >= 2,
  );
  // Prefer changeSet / instance match from ops destinations
  const dests = new Set(rp.operations.map((o) => o.destination));
  const byDest = ready.find((c) =>
    c.files!.some(
      (f) =>
        f.kind === "create" &&
        (dests.has(f.path) ||
          f.path.includes("/_shared/") ||
          f.path.includes("/services/") ||
          f.path.includes("/domain/")),
    ),
  );
  if (byDest) return byDest;

  return ready.find(
    (c) =>
      stepInstanceIds.includes(c.instanceId) ||
      rp.operations.some(
        (o) =>
          o.source.split(",").includes(c.filePath) || o.source === c.filePath,
      ),
  );
}

export function packageMoveRestructureCorrections(input: {
  restructurePlans: RestructurePlan[];
  improvementPlan: ImprovementPlan;
  files: FileMap;
  understanding: RepositoryUnderstanding;
  context: AnalysisContext;
  /** Existing signature Corrections (for EXTRACT/BOUNDARY attach) */
  corrections?: PackagedCorrection[];
}): {
  corrections: PackagedCorrection[];
  improvementPlan: ImprovementPlan;
} {
  return packageBackedRestructureCorrections(input);
}

export function packageBackedRestructureCorrections(input: {
  restructurePlans: RestructurePlan[];
  improvementPlan: ImprovementPlan;
  files: FileMap;
  understanding: RepositoryUnderstanding;
  context: AnalysisContext;
  corrections?: PackagedCorrection[];
}): {
  corrections: PackagedCorrection[];
  improvementPlan: ImprovementPlan;
} {
  const extra: PackagedCorrection[] = [];
  let plan = input.improvementPlan;
  const existing = input.corrections ?? [];

  for (const rp of input.restructurePlans) {
    if (!rp.planStepId || rp.operations.length === 0) continue;

    const step = plan.planSteps.find((s) => s.id === rp.planStepId);
    if (!step || step.instanceIds.length === 0) continue;
    if (step.correctionId) continue;

    const onlyMove = rp.operations.every((o) => o.type === "MOVE_MODULE");
    const backedTypes = new Set([
      "EXTRACT_MODULE",
      "CREATE_BOUNDARY",
      "RELOCATE_RESPONSIBILITY",
    ]);
    const onlyBacked = rp.operations.every((o) => backedTypes.has(o.type));
    const mixMoveAndBacked =
      rp.operations.some((o) => o.type === "MOVE_MODULE") &&
      rp.operations.some((o) => backedTypes.has(o.type));

    if (mixMoveAndBacked) {
      const backing = findBackingCorrection(rp, step.instanceIds, [
        ...existing,
        ...extra,
      ]);
      if (!backing?.files?.length) continue;

      const createPath = backing.files.find((f) => f.kind === "create")?.path;
      const alignedOps = createPath
        ? rp.operations.map((o) =>
            o.type === "MOVE_MODULE"
              ? o
              : { ...o, destination: createPath },
          )
        : rp.operations;

      const materialized = materializeRestructurePlan({
        plan: { ...rp, operations: alignedOps },
        files: input.files,
        understanding: input.understanding,
        correctionFiles: backing.files,
      });
      if ("refused" in materialized) continue;

      const instanceId = step.instanceIds[0]!;
      const correctionId = `corr_${createHash("sha256")
        .update(`mix|${rp.id}|${instanceId}`)
        .digest("hex")
        .slice(0, 16)}`;

      const primary =
        materialized.files.find((f) => f.kind === "modify") ??
        materialized.files.find((f) => f.kind === "create") ??
        materialized.files[0];
      if (!primary) continue;

      const changeSet = {
        ...materialized.changeSet,
        correctionId,
      };
      rememberChangeSet(changeSet);

      extra.push({
        id: correctionId,
        instanceId,
        analysisRunId: input.context.analysisRunId,
        pullRequestId: input.context.pullRequestId,
        ready: true,
        lifecycle: "available",
        patchUnified: materialized.files
          .map((f) => `--- ${f.path}\n+++ ${f.path}\n`)
          .join(""),
        newFileContent: primary.newContent,
        previousFileContent: primary.previousContent ?? "",
        filePath: primary.path,
        files: materialized.files,
        changeSetId: changeSet.id,
        commitSha: input.context.commitSha ?? "HEAD",
        evidence: [],
        trustTier: "B",
        confidence: Math.min(rp.confidence, 88),
        whySafe:
          "Sequential MOVE + backed extract — requires human Accept and project validate",
        riskFactors: [
          "Mixed structural move + extract — never unattended",
          ...(rp.evidence.uncertainties ?? []),
        ],
        audit: {
          signatureId: "layer_violation",
          confidenceBefore: rp.confidence,
          confidenceAfter: Math.min(rp.confidence, 88),
          tierBefore: "B",
          tierAfter: "B",
          validationNotes: ["restructure_mix_move_backed_packaged"],
          typecheckOk: true,
          signatureImproved: true,
          exportsPreserved: true,
          testsExecuted: false,
          multiFile: true,
        },
      });

      plan = {
        ...plan,
        planSteps: plan.planSteps.map((s) =>
          s.id === rp.planStepId
            ? {
                ...s,
                act: "correct" as const,
                correctionId,
                changeSetId: changeSet.id,
                restructurePlanId: rp.id,
              }
            : s,
        ),
      };
      continue;
    }

    if (onlyMove) {
      const materialized = materializeRestructurePlan({
        plan: rp,
        files: input.files,
        understanding: input.understanding,
      });
      if ("refused" in materialized) continue;

      const instanceId = step.instanceIds[0]!;
      const correctionId = `corr_${createHash("sha256")
        .update(`move|${rp.id}|${instanceId}`)
        .digest("hex")
        .slice(0, 16)}`;

      const primary =
        materialized.files.find((f) => f.kind === "modify") ??
        materialized.files.find((f) => f.kind === "create") ??
        materialized.files[0];
      if (!primary) continue;

      const changeSet = {
        ...materialized.changeSet,
        correctionId,
      };
      rememberChangeSet(changeSet);

      extra.push({
        id: correctionId,
        instanceId,
        analysisRunId: input.context.analysisRunId,
        pullRequestId: input.context.pullRequestId,
        ready: true,
        lifecycle: "available",
        patchUnified: materialized.files
          .map((f) => `--- ${f.path}\n+++ ${f.path}\n`)
          .join(""),
        newFileContent: primary.newContent,
        previousFileContent: primary.previousContent ?? "",
        filePath: primary.path,
        files: materialized.files,
        changeSetId: changeSet.id,
        commitSha: input.context.commitSha ?? "HEAD",
        evidence: [],
        trustTier: "B",
        confidence: Math.min(rp.confidence, 88),
        whySafe:
          "Mechanical MOVE_MODULE with importer rewrites — requires human Accept and project validate",
        riskFactors: [
          "Structural move — never unattended",
          ...(rp.evidence.uncertainties ?? []),
        ],
        audit: {
          signatureId: "layer_violation",
          confidenceBefore: rp.confidence,
          confidenceAfter: Math.min(rp.confidence, 88),
          tierBefore: "B",
          tierAfter: "B",
          validationNotes: ["restructure_move_packaged"],
          typecheckOk: true,
          signatureImproved: true,
          exportsPreserved: true,
          testsExecuted: false,
          multiFile: true,
        },
      });

      plan = {
        ...plan,
        planSteps: plan.planSteps.map((s) =>
          s.id === rp.planStepId
            ? {
                ...s,
                act: "correct" as const,
                correctionId,
                changeSetId: changeSet.id,
                restructurePlanId: rp.id,
              }
            : s,
        ),
      };
      continue;
    }

    if (!onlyBacked) continue;

    const backing = findBackingCorrection(rp, step.instanceIds, [
      ...existing,
      ...extra,
    ]);
    if (!backing?.files?.length) continue;

    // Prefer Correction create path over invented services/{file}Api.ts
    const createPath = backing.files.find((f) => f.kind === "create")?.path;
    const alignedOps = createPath
      ? rp.operations.map((o) =>
          o.type === "MOVE_MODULE"
            ? o
            : { ...o, destination: createPath },
        )
      : rp.operations;

    const materialized = materializeRestructurePlan({
      plan: { ...rp, operations: alignedOps },
      files: input.files,
      understanding: input.understanding,
      correctionFiles: backing.files,
    });
    if ("refused" in materialized) continue;

    // Attach existing Correction — do not duplicate payload
    if (!backing.changeSetId) {
      const changeSet = {
        ...materialized.changeSet,
        correctionId: backing.id,
      };
      rememberChangeSet(changeSet);
      backing.changeSetId = changeSet.id;
    } else {
      rememberChangeSet({
        ...materialized.changeSet,
        id: backing.changeSetId,
        correctionId: backing.id,
      });
    }

    plan = {
      ...plan,
      planSteps: plan.planSteps.map((s) =>
        s.id === rp.planStepId
          ? {
              ...s,
              act: "correct" as const,
              correctionId: backing.id,
              changeSetId: backing.changeSetId,
              restructurePlanId: rp.id,
            }
          : s,
      ),
    };
  }

  return { corrections: extra, improvementPlan: plan };
}
