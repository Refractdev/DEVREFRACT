import type { ContractViolation } from "@devrefract/shared";
import type { DetectorCandidate } from "../types.js";

/**
 * Map contract violations to detector candidates for Instance creation.
 */
export function violationsToDetectorCandidates(
  violations: ContractViolation[],
): DetectorCandidate[] {
  return violations.map((v, idx) => ({
    detectorId: "architectureContractViolation",
    filePath: v.filePath ?? ".refract/architecture.lock",
    startLine: 1,
    endLine: 1,
    localKey: `${v.ruleId}|${v.fromModule ?? ""}|${v.toModule ?? ""}|${idx}`,
    details: {
      contractViolation: {
        ruleId: v.ruleId,
        severity: v.severity,
        message: v.message,
        evidenceSummary: v.evidence.summary,
        fromModule: v.fromModule,
        toModule: v.toModule,
      },
    },
  }));
}
