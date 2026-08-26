import type { AnalysisContext, FileMap } from "../types.js";
import {
  correctionFileEntries,
  type PackagedCorrection,
} from "../transforms/types.js";
import { runMutationLifecycle } from "./mutation.js";
import type { MutationLifecycleResult } from "./types.js";

/**
 * Apply a packaged Correction through the Phase B mutation lifecycle:
 * snapshot → isolated apply (all files) → project validate → deliver | rollback.
 *
 * Phase D: multi-file via correction.files[]; single-file remains length-1.
 * Does not touch production git — FileMap only.
 */
export function applyCorrectionWithValidation(input: {
  files: FileMap;
  correction: PackagedCorrection;
  context: AnalysisContext;
  skipScripts?: boolean;
  timeoutMs?: number;
  keepWorkspace?: boolean;
}): MutationLifecycleResult {
  const { correction } = input;
  const entries = correctionFileEntries(correction);
  return runMutationLifecycle({
    files: input.files,
    mutations: entries.map((e) => ({
      path: e.path,
      afterContent: e.kind === "delete" ? "" : e.newContent,
      remove: e.kind === "delete",
    })),
    context: input.context,
    confidenceBefore: correction.confidence ?? 80,
    signatureId: correction.audit?.signatureId,
    skipScripts: input.skipScripts,
    timeoutMs: input.timeoutMs,
    keepWorkspace: input.keepWorkspace,
    correctionId: correction.id,
    analysisRunId: correction.analysisRunId,
  });
}
