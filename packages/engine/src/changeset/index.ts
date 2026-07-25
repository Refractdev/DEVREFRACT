/**
 * Phase D — ChangeSet generation + atomic apply/validate/rollback.
 */

import type { ChangeSet, ChangeSetOperation, PlanEvidence } from "@devrefract/shared";
import { computeBlastRadius } from "../understanding/blastRadius.js";
import type { RepositoryUnderstanding } from "../understanding/types.js";
import type { AnalysisContext, FileMap } from "../types.js";
import type {
  CorrectionFileEntry,
  MultiFileTransformResult,
} from "../transforms/types.js";
import { runMutationLifecycle } from "../validation/mutation.js";
import type { MutationLifecycleResult } from "../validation/types.js";

const changeSets = new Map<string, ChangeSet>();

export function rememberChangeSet(cs: ChangeSet): void {
  changeSets.set(cs.id, cs);
}

export function getChangeSet(id: string): ChangeSet | undefined {
  return changeSets.get(id);
}

export function listRememberedChangeSets(): ChangeSet[] {
  return [...changeSets.values()];
}

export function clearChangeSetRegistry(): void {
  changeSets.clear();
}

function stableId(parts: string[]): string {
  let h = 2166136261;
  const s = parts.join("|");
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

function entriesToOperations(entries: CorrectionFileEntry[]): ChangeSetOperation[] {
  return entries.map((e) => ({
    path: e.path,
    kind: e.kind,
    afterContent: e.kind === "delete" ? undefined : e.newContent,
    beforeContent: e.previousContent,
  }));
}

export function buildChangeSet(input: {
  correctionId?: string;
  planStepId?: string;
  restructurePlanId?: string;
  kind: ChangeSet["kind"];
  summary: string;
  files: CorrectionFileEntry[];
  confidence: number;
  understanding?: RepositoryUnderstanding;
  evidence?: PlanEvidence;
  validationRequirements?: string[];
}): ChangeSet {
  const affected = [...new Set(input.files.map((f) => f.path))].sort();
  const dependents: string[] = [];
  const modules = affected.filter((p) => /\.(tsx?|jsx?)$/.test(p));

  if (input.understanding) {
    for (const f of affected) {
      const br = computeBlastRadius(f, input.understanding.graph);
      dependents.push(...br.direct);
    }
  }

  const uniqueDeps = [...new Set(dependents)]
    .filter((d) => !affected.includes(d))
    .sort();

  const id = `cs_${stableId([
    input.kind,
    input.correctionId ?? "",
    input.planStepId ?? "",
    input.restructurePlanId ?? "",
    ...affected,
  ])}`;

  const cs: ChangeSet = {
    id,
    planStepId: input.planStepId,
    correctionId: input.correctionId,
    restructurePlanId: input.restructurePlanId,
    affectedFiles: affected,
    operations: entriesToOperations(input.files),
    blastRadius: {
      files: affected,
      modules,
      dependents: uniqueDeps,
    },
    confidence: input.confidence,
    evidence: input.evidence ?? {
      supportingInstances: [],
      supportingEvidence: [input.summary],
      confidenceFactors: [`confidence=${input.confidence}`],
      uncertainties: [],
    },
    validationRequirements: input.validationRequirements ?? [
      "typecheck",
      "import_integrity",
      "project_validate",
    ],
    status: "draft",
    kind: input.kind,
    summary: input.summary,
  };

  rememberChangeSet(cs);
  return cs;
}

export function changeSetFromMultiTransform(input: {
  transform: MultiFileTransformResult;
  correctionId: string;
  confidence: number;
  understanding?: RepositoryUnderstanding;
  planStepId?: string;
}): ChangeSet {
  return buildChangeSet({
    correctionId: input.correctionId,
    planStepId: input.planStepId,
    kind: input.transform.kind,
    summary: input.transform.summary,
    files: input.transform.files,
    confidence: input.confidence,
    understanding: input.understanding,
    evidence: {
      supportingInstances: [],
      supportingEvidence: [
        input.transform.summary,
        ...input.transform.files.map((f) => `${f.kind} ${f.path}`),
      ],
      confidenceFactors: [`multi_file=${input.transform.files.length}`],
      uncertainties: [],
    },
  });
}

/**
 * Apply a ChangeSet atomically through Phase B mutation lifecycle.
 * Snapshot → apply all ops → validate → deliver | rollback FileMap.
 */
export function applyChangeSetWithValidation(input: {
  files: FileMap;
  changeSet: ChangeSet;
  context: AnalysisContext;
  confidenceBefore?: number;
  skipScripts?: boolean;
  timeoutMs?: number;
  keepWorkspace?: boolean;
}): MutationLifecycleResult & { changeSetStatus: ChangeSet["status"] } {
  const mutations = input.changeSet.operations.map((op) => ({
    path: op.path,
    afterContent: op.kind === "delete" ? "" : (op.afterContent ?? ""),
    remove: op.kind === "delete",
  }));

  const result = runMutationLifecycle({
    files: input.files,
    mutations,
    context: input.context,
    confidenceBefore: input.confidenceBefore ?? input.changeSet.confidence,
    skipScripts: input.skipScripts,
    timeoutMs: input.timeoutMs,
    keepWorkspace: input.keepWorkspace,
    correctionId: input.changeSet.correctionId,
    analysisRunId: input.context.analysisRunId,
  });

  let changeSetStatus: ChangeSet["status"] = "applying";
  if (result.validation.verdict === "fail" || result.rolledBack) {
    changeSetStatus = "rolled_back";
  } else if (result.validation.verdict === "pass") {
    changeSetStatus = "validated";
  } else {
    changeSetStatus = "applying";
  }

  const updated: ChangeSet = { ...input.changeSet, status: changeSetStatus };
  rememberChangeSet(updated);

  return { ...result, changeSetStatus };
}
