import type { ValidationStep, ValidationVerdict } from "./types.js";
import { tierFromConfidence, type TrustTier } from "../trust/assess.js";

/**
 * Apply project/mutation validation steps to correction confidence.
 * Failures decrease; proven steps increase. Never invent green.
 */
export function applyValidationConfidence(
  confidenceBefore: number,
  steps: ValidationStep[],
  verdict: ValidationVerdict,
): { confidenceAfter: number; tierAfter: TrustTier } {
  let confidence = confidenceBefore;

  for (const step of steps) {
    confidence += step.confidenceImpact;
  }

  if (verdict === "fail") {
    confidence = Math.min(confidence, 55);
  } else if (verdict === "warn") {
    confidence = Math.min(confidence, Math.max(confidenceBefore, 90));
  }

  confidence = Math.max(0, Math.min(99, Math.round(confidence)));
  return {
    confidenceAfter: confidence,
    tierAfter: tierFromConfidence(confidence),
  };
}
