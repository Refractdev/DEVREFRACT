import type { Instance, PRVerdictState, Verdict } from "@devrefract/shared";
import { randomUUID } from "node:crypto";

export interface ComputeVerdictInput {
  pullRequestId: string;
  analysisRunId: string;
  commitSha: string;
  analysisSucceeded: boolean;
  instances: Pick<Instance, "act">[];
  /** Ready Correct packages present */
  readyCorrectionCount?: number;
  computedAt?: string;
}

/**
 * Pure Verdict fold. Incomplete/failed analysis never yields Healthy.
 * Ready Corrects ⇒ corrections_ready; Advise-only ⇒ needs_judgment.
 */
export function computeVerdict(input: ComputeVerdictInput): Verdict {
  const computedAt = input.computedAt ?? new Date().toISOString();
  const ready = input.readyCorrectionCount ?? 0;

  let state: PRVerdictState;

  if (!input.analysisSucceeded) {
    state = "error";
  } else if (input.instances.length === 0) {
    state = "healthy";
  } else if (ready > 0) {
    state = "corrections_ready";
  } else {
    state = "needs_judgment";
  }

  return {
    id: randomUUID(),
    pullRequestId: input.pullRequestId,
    analysisRunId: input.analysisRunId,
    commitSha: input.commitSha,
    state,
    computedAt,
  };
}
