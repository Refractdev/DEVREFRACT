import type {
  GateEffect,
  InstallState,
  Posture,
  PRVerdictState,
} from "@devrefract/shared";
import { isSecuritySignature } from "@devrefract/shared";

export type ReceiptGateLabel = "PASS" | "WARNING" | "FAIL";

export interface ComputeGateEffectInput {
  verdictState: PRVerdictState;
  posture: Posture;
  /** Signature ids on this HEAD — security-only never blocks */
  signatureIds?: string[];
}

/**
 * Map Verdict × Posture → GateEffect per GATE_POSTURE.md.
 * Security Advise-only findings never elevate to block by themselves.
 */
export function computeGateEffect(input: ComputeGateEffectInput): GateEffect {
  const { verdictState, posture } = input;
  const ids = input.signatureIds ?? [];
  const onlySecurity =
    ids.length > 0 && ids.every((id) => isSecuritySignature(id));

  if (verdictState === "healthy" || verdictState === "pending") {
    return "pass";
  }

  if (verdictState === "error") {
    if (posture === "strict") return "block";
    return "warn";
  }

  if (verdictState === "corrections_ready") {
    if (posture === "relaxed") return "warn";
    return "block";
  }

  // needs_judgment / blocked
  if (onlySecurity) {
    // Security path: Advise — never Block solely on security heuristics
    if (posture === "relaxed") return "pass";
    return "warn";
  }

  if (posture === "relaxed") return "pass";
  return "warn";
}

export function gateEffectToLabel(effect: GateEffect): ReceiptGateLabel {
  if (effect === "pass") return "PASS";
  if (effect === "warn") return "WARNING";
  return "FAIL";
}

export function gateEffectToCheckConclusion(
  effect: GateEffect,
  _installState: InstallState,
): "success" | "action_required" | "failure" | "neutral" {
  if (effect === "pass") return "success";
  if (effect === "warn") return "action_required";
  return "failure";
}
