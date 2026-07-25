/**
 * Phase G.1 — integrity / plan projection honesty (product read models).
 */

import { describe, expect, it } from "vitest";
import {
  buildRepositoryIntegrity,
  toMemoryImprovementPlan,
  type ImprovementPlan,
  type Instance,
} from "@devrefract/shared";

const emptyEvidence = {
  supportingInstances: [] as string[],
  supportingEvidence: [] as string[],
  confidenceFactors: [] as string[],
  uncertainties: [] as string[],
};

describe("Phase G.1 — repository integrity projection", () => {
  it("keeps unknowns when no plan and no findings", () => {
    const integrity = buildRepositoryIntegrity({
      repositoryId: "repo",
      ownerLogin: "acme",
      name: "app",
      openInstances: [],
      correctReadyCount: 0,
      latestPlan: null,
    });
    expect(integrity.unknowns.length).toBeGreaterThan(0);
    expect(integrity.analyzedAt).toBeNull();
  });

  it("surfaces security as manual attention", () => {
    const instances: Instance[] = [
      {
        id: "i1",
        signatureId: "secret_in_source",
        analysisRunId: "r",
        repositoryId: "repo",
        pullRequestId: "pr",
        act: "advise",
        filePath: "a.ts",
        startLine: 1,
        endLine: 1,
        status: "open",
        fingerprint: "f",
        title: "Hardcoded secret",
        confidence: 90,
      },
    ];
    const plan: ImprovementPlan = {
      id: "p",
      repositoryId: "repo",
      createdAt: "2026-07-22T00:00:00.000Z",
      status: "ready_for_review",
      scope: "head",
      summary: "Security first",
      instanceIds: ["i1"],
      domains: [],
      planSteps: [],
      overallRisk: "high",
      overallConfidence: 80,
      evidence: emptyEvidence,
    };
    const integrity = buildRepositoryIntegrity({
      repositoryId: "repo",
      ownerLogin: "acme",
      name: "app",
      openInstances: instances,
      correctReadyCount: 0,
      latestPlan: toMemoryImprovementPlan(plan, "r"),
    });
    expect(integrity.securityFindingCount).toBe(1);
    expect(
      integrity.attentionAreas.find((a) => a.kind === "security")
        ?.requiresManualAction,
    ).toBe(true);
  });
});
