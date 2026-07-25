import { describe, expect, it } from "vitest";
import { buildAiCodeReceipt } from "./buildAiCodeReceipt.js";
import type { Instance } from "@devrefract/shared";

function inst(partial: Partial<Instance> & { id: string; fingerprint: string }): Instance {
  return {
    signatureId: "layer_violation",
    analysisRunId: "run",
    repositoryId: "repo",
    pullRequestId: "pr",
    act: "advise",
    filePath: "src/a.ts",
    startLine: 1,
    endLine: 2,
    status: "open",
    title: "Layer violation",
    confidence: 80,
    ...partial,
  };
}

describe("buildAiCodeReceipt", () => {
  it("computes introduced/eliminated debt and deep links", () => {
    const receipt = buildAiCodeReceipt({
      gateEffect: "warn",
      repositoryId: "repo_1",
      webAppBaseUrl: "https://app.refract.test",
      previousFingerprints: ["fp_old"],
      previousInstanceSummaries: [
        {
          fingerprint: "fp_old",
          instanceId: "inst_old",
          signatureId: "dead_state",
          title: "Dead state",
          filePath: "src/old.ts",
        },
      ],
      instances: [
        inst({ id: "inst_new", fingerprint: "fp_new", title: "New finding" }),
      ],
    });

    expect(receipt.gate).toBe("WARNING");
    expect(receipt.introducedDebt).toHaveLength(1);
    expect(receipt.eliminatedDebt).toHaveLength(1);
    expect(receipt.findings[0]!.deepLink).toContain(
      "/repositories/repo_1?instance=inst_new",
    );
    expect(receipt.summary).toContain("Gate WARNING");
  });
});
