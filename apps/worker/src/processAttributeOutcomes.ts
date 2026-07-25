import { randomUUID } from "node:crypto";
import type { AnalysisStore } from "@devrefract/database";
import type { Outcome, OutcomeAttributionJobPayload } from "@devrefract/shared";

/**
 * Merge attribution: Avoided / Shipped / Neutral per CONFIDENCE_MODEL.
 * Resolves signatureId from all PR Instances (including accepted/dismissed).
 */
export async function processAttributeOutcomes(
  payload: OutcomeAttributionJobPayload,
  store: AnalysisStore,
): Promise<{ written: number }> {
  const instances = await store.listInstancesForPullRequest(
    payload.pullRequestId,
  );
  const byId = new Map(instances.map((i) => [i.id, i]));
  const decisions = await store.listDecisions(payload.pullRequestId);

  const outcomes: Outcome[] = [];
  const seen = new Set<string>();

  for (const d of decisions) {
    if (!d.instanceId || d.result !== "succeeded") continue;
    if (seen.has(d.instanceId)) continue;
    seen.add(d.instanceId);

    const inst = byId.get(d.instanceId);
    let polarity: Outcome["polarity"] = "neutral";
    if (d.type === "accept") polarity = "avoided";
    else if (d.type === "dismiss") polarity = "shipped";

    outcomes.push({
      id: randomUUID(),
      repositoryId: payload.repositoryId,
      pullRequestId: payload.pullRequestId,
      instanceId: d.instanceId,
      signatureId: inst?.signatureId ?? "unknown",
      polarity,
      mergedAt: payload.mergedAt,
    });
  }

  for (const inst of instances) {
    if (seen.has(inst.id)) continue;
    if (inst.status !== "open") continue;
    seen.add(inst.id);
    // Advise/Refuse still open at merge → Neutral; Correct-class open → Shipped
    const polarity =
      inst.act === "advise" || inst.act === "refuse" ? "neutral" : "shipped";
    outcomes.push({
      id: randomUUID(),
      repositoryId: payload.repositoryId,
      pullRequestId: payload.pullRequestId,
      instanceId: inst.id,
      signatureId: inst.signatureId,
      polarity,
      mergedAt: payload.mergedAt,
    });
  }

  await store.writeOutcomes(outcomes);
  await store.writeHistoryEvent({
    repositoryId: payload.repositoryId,
    pullRequestId: payload.pullRequestId,
    type: "outcomes_attributed",
    payload: { count: outcomes.length, mergeCommitSha: payload.mergeCommitSha },
  });

  return { written: outcomes.length };
}
