import type { ParsedFile } from "../parsing/index.js";
import type { StructuralModel } from "../structural/index.js";
import type { CodeGraph } from "../graph/index.js";
import type { RepositoryUnderstanding } from "../understanding/types.js";
import type { DetectorCandidate } from "../types.js";
import { detectApiInComponent } from "./apiInComponent.js";
import { detectEffectLeak } from "./effectLeak.js";
import { detectEffectNoDeps } from "./effectNoDeps.js";
import { detectStateExplosion } from "./stateExplosion.js";
import { detectPropDrilling } from "./propDrilling.js";
import { detectDuplicateLogic } from "./duplicateLogic.js";
import { detectDeadState } from "./deadState.js";
import { detectBusinessLogicInUi } from "./businessLogicInUi.js";
import { detectLayerViolation } from "./layerViolation.js";
import { detectMissingTimeout } from "./missingTimeout.js";
import { detectMissingErrorBoundary } from "./missingErrorBoundary.js";
import { detectSecretInSource } from "./secretInSource.js";
import { detectDangerousCodeExecution } from "./dangerousCodeExecution.js";
import { detectUnsafeCommandExecution } from "./unsafeCommandExecution.js";
import { detectSqlInjectionRisk } from "./sqlInjectionRisk.js";
import { detectWeakCryptography } from "./weakCryptography.js";

/** Run all internal detectors (structural + security). */
export function runDetectors(
  files: ParsedFile[],
  structural: StructuralModel,
  graph: CodeGraph,
  understanding?: RepositoryUnderstanding,
): DetectorCandidate[] {
  return [
    ...detectApiInComponent(files, structural),
    ...detectEffectNoDeps(files),
    ...detectStateExplosion(files),
    ...detectEffectLeak(files),
    ...detectPropDrilling(files, structural),
    ...detectDuplicateLogic(files),
    ...detectDeadState(files),
    ...detectBusinessLogicInUi(files, structural),
    ...detectLayerViolation(files, graph),
    ...detectMissingTimeout(files, structural),
    ...detectMissingErrorBoundary(files),
    // Phase F — Security domain (same Instance lifecycle)
    ...detectSecretInSource(files, understanding),
    ...detectDangerousCodeExecution(files, understanding),
    ...detectUnsafeCommandExecution(files, understanding),
    ...detectSqlInjectionRisk(files, understanding),
    ...detectWeakCryptography(files, understanding),
  ];
}
