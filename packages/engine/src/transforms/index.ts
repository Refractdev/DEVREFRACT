import type { DetectorCandidate, FileMap } from "../types.js";
import { transformEffectDepsGap } from "./effectDepsGap.js";
import { transformEffectLeak } from "./effectLeak.js";
import { transformDeadState } from "./deadState.js";
import { transformDuplicateLogic } from "./duplicateLogic.js";
import { transformDuplicateLogicMultiFile } from "./duplicateLogicMultiFile.js";
import { transformFetchInComponent } from "./fetchInComponent.js";
import { transformFetchToService } from "./fetchToService.js";
import { transformBusinessLogicInUi } from "./businessLogicInUi.js";
import { transformMissingTimeout } from "./missingTimeout.js";
import { transformMissingErrorBoundary } from "./missingErrorBoundary.js";
import { transformPropDrilling } from "./propDrilling.js";
import { transformLayerImportShim } from "./layerImportShim.js";
import { transformStateExplosion } from "./stateExplosion.js";
import type { CorrectionFileEntry, MultiFileTransformResult } from "./types.js";

export type TransformResult = {
  newContent: string;
  patchUnified: string;
  /** Phase D multi-file payload when present */
  files?: CorrectionFileEntry[];
  multiFileKind?: MultiFileTransformResult["kind"];
  summary?: string;
};

export type SignatureTransform = (
  files: FileMap,
  candidate: DetectorCandidate,
) => TransformResult | null;

function fromMulti(m: MultiFileTransformResult): TransformResult {
  return {
    newContent: m.newContent,
    patchUnified: m.patchUnified,
    files: m.files,
    multiFileKind: m.kind,
    summary: m.summary,
  };
}

/**
 * Correct transforms keyed by Signature id.
 */
export const TRANSFORM_REGISTRY: Readonly<
  Record<string, SignatureTransform>
> = {
  effect_deps_gap: (files, c) => {
    const missing = c.details?.missingDeps;
    if (!missing?.length) return null;
    return transformEffectDepsGap(files, c.filePath, c.startLine, missing);
  },
  effect_leak: (files, c) => transformEffectLeak(files, c),
  dead_state: (files, c) => transformDeadState(files, c),
  duplicate_logic: (files, c) => {
    if (c.details?.isPure === false) return null;
    if (c.details?.sameModule === false) {
      const multi = transformDuplicateLogicMultiFile(files, c);
      return multi ? fromMulti(multi) : null;
    }
    if (!c.details?.sameModule) return null;
    return transformDuplicateLogic(files, c);
  },
  fetch_in_component: (files, c) => {
    const multi = transformFetchToService(files, c);
    if (multi) return fromMulti(multi);
    if (c.details?.fetchInComponent?.dynamicDeps) return null;
    return transformFetchInComponent(files, c);
  },
  business_logic_in_ui: (files, c) => {
    const multi = transformBusinessLogicInUi(files, c);
    return multi ? fromMulti(multi) : null;
  },
  missing_timeout: (files, c) => transformMissingTimeout(files, c),
  missing_error_boundary: (files, c) => {
    const multi = transformMissingErrorBoundary(files, c);
    return multi ? fromMulti(multi) : null;
  },
  prop_drilling: (files, c) => {
    const multi = transformPropDrilling(files, c);
    return multi ? fromMulti(multi) : null;
  },
  layer_violation: (files, c) => {
    const result = transformLayerImportShim(files, c);
    if (!result) return null;
    if ("files" in result && result.files) return fromMulti(result);
    return result;
  },
  state_explosion: (files, c) => transformStateExplosion(files, c),
};

export function runSignatureTransform(
  signatureId: string,
  files: FileMap,
  candidate: DetectorCandidate,
): TransformResult | null {
  const fn = TRANSFORM_REGISTRY[signatureId];
  if (!fn) return null;
  return fn(files, candidate);
}
