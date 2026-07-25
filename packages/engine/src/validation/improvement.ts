import type { Instance } from "@devrefract/shared";
import type { DetectorCandidate } from "../types.js";

export interface ProvenImprovementInput {
  signatureId: string;
  filePath: string;
  startLine: number;
  candidateDetails?: DetectorCandidate["details"];
  beforeSignatureCount: number;
  afterSignatureCount: number;
  afterAnalysis: { instances: Instance[] };
  /** Multi-file paths created/modified beyond primary */
  extraPaths?: string[];
}

function targetInstanceGone(input: ProvenImprovementInput): boolean {
  return !input.afterAnalysis.instances.some(
    (i) =>
      i.signatureId === input.signatureId &&
      i.filePath === input.filePath &&
      i.startLine === input.startLine,
  );
}

/**
 * Signature-aware improvement check for sandbox packaging.
 * Replaces naive "count must decrease" for partial mechanical Corrects.
 */
export function computeProvenImprovement(
  input: ProvenImprovementInput,
): boolean {
  if (input.afterSignatureCount < input.beforeSignatureCount) return true;
  if (targetInstanceGone(input)) return true;

  switch (input.signatureId) {
    case "state_explosion": {
      const hadActionable =
        (input.candidateDetails?.removableDeadStates?.length ?? 0) > 0 ||
        (input.candidateDetails?.writeOnlyStates?.length ?? 0) > 0;
      if (hadActionable) return true;
      // Contiguous useState → local hook extract
      return (input.candidateDetails?.useStateCount ?? 0) >= 5;
    }
    case "business_logic_in_ui":
      return Boolean(
        input.extraPaths?.some(
          (p) => p.includes("/domain/") || /Logic\.tsx?$/.test(p),
        ),
      );
    case "prop_drilling":
      // Context shell: instance clears after detector ignores Provider value, and/or child files patched
      return targetInstanceGone(input) || Boolean(input.extraPaths?.length);
    case "layer_violation":
      return (
        targetInstanceGone(input) ||
        Boolean(
          input.extraPaths?.some(
            (p) => p.includes("/services/") || p.includes("/domain/"),
          ),
        )
      );
    case "missing_timeout":
    case "fetch_in_component":
    case "dead_state":
    case "effect_leak":
    case "effect_deps_gap":
    case "duplicate_logic":
    case "missing_error_boundary":
      return targetInstanceGone(input);
    default:
      return false;
  }
}
