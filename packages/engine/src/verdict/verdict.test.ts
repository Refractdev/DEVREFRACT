import { describe, expect, it } from "vitest";
import { computeVerdict } from "./computeVerdict.js";
import { buildPublishCopy } from "./publishCopy.js";

describe("computeVerdict", () => {
  it("returns healthy when analysis succeeded with zero instances", () => {
    const v = computeVerdict({
      pullRequestId: "pr",
      analysisRunId: "run",
      commitSha: "abc",
      analysisSucceeded: true,
      instances: [],
    });
    expect(v.state).toBe("healthy");
  });

  it("returns needs_judgment when Advise-only instances present", () => {
    const v = computeVerdict({
      pullRequestId: "pr",
      analysisRunId: "run",
      commitSha: "abc",
      analysisSucceeded: true,
      instances: [{ act: "advise" }],
      readyCorrectionCount: 0,
    });
    expect(v.state).toBe("needs_judgment");
  });

  it("returns corrections_ready when ready Corrections exist", () => {
    const v = computeVerdict({
      pullRequestId: "pr",
      analysisRunId: "run",
      commitSha: "abc",
      analysisSucceeded: true,
      instances: [{ act: "correct" }],
      readyCorrectionCount: 1,
    });
    expect(v.state).toBe("corrections_ready");
  });

  it("never returns healthy when analysis failed", () => {
    const v = computeVerdict({
      pullRequestId: "pr",
      analysisRunId: "run",
      commitSha: "abc",
      analysisSucceeded: false,
      instances: [],
    });
    expect(v.state).toBe("error");
  });
});

describe("buildPublishCopy", () => {
  it("omits score language and uses Installed honesty", () => {
    const { check, comment } = buildPublishCopy({
      state: "needs_judgment",
      installState: "installed",
      instances: [
        {
          signatureId: "fetch_in_component",
          filePath: "a.tsx",
          act: "advise",
        },
      ],
    });
    expect(check.summary.toLowerCase()).not.toMatch(/score|health index/);
    expect(comment.body).toContain("Needs judgment");
    expect(comment.body).toContain("not claiming merge protection");
    expect(comment.body).not.toMatch(/protected|merge blocked/i);
    expect(check.actions).toBeUndefined();
  });

  it("uses timeout-honest Error copy", () => {
    const { check, comment } = buildPublishCopy({
      state: "error",
      installState: "installed",
      instances: [],
      errorClass: "TimeoutError",
    });
    expect(check.conclusion).toBe("failure");
    expect(check.summary.toLowerCase()).toContain("timed out");
    expect(comment.body.toLowerCase()).toContain("not");
    expect(comment.body.toLowerCase()).toContain("healthy");
  });

  it("exposes Accept actions only for corrections_ready", () => {
    const { check, comment } = buildPublishCopy({
      state: "corrections_ready",
      installState: "installed",
      readyCorrectionCount: 1,
      instances: [
        {
          signatureId: "effect_deps_gap",
          filePath: "a.tsx",
          act: "correct",
        },
      ],
    });
    expect(check.actions?.some((a) => a.identifier === "accept_correction")).toBe(
      true,
    );
    expect(comment.body).toContain("Accept Correction");
    expect(comment.body).not.toMatch(/merge blocked/i);
  });

  it("exposes accept_restructure with honest move/delete copy", () => {
    const { check, comment } = buildPublishCopy({
      state: "corrections_ready",
      installState: "installed",
      readyCorrectionCount: 1,
      instances: [
        {
          signatureId: "layer_violation",
          filePath: "src/utils/formatMoney.ts",
          act: "correct",
        },
      ],
      restructureAccept: {
        source: "src/utils/formatMoney.ts",
        destination: "src/domain/formatMoney.ts",
        importRewriteCount: 3,
        deletesSource: true,
      },
    });
    expect(
      check.actions?.some((a) => a.identifier === "accept_restructure"),
    ).toBe(true);
    expect(
      check.actions?.some((a) => a.identifier === "accept_correction"),
    ).toBe(true);
    expect(check.summary).toContain("src/utils/formatMoney.ts");
    expect(check.summary).toContain("src/domain/formatMoney.ts");
    expect(check.summary).toContain("delete source");
    expect(check.summary.toLowerCase()).not.toContain("healthy");
    expect(comment.body).toContain("Accept Restructure");
    expect(comment.body).toContain("delete source");
    expect(comment.body).toContain("not Healthy");
    expect(comment.body).not.toMatch(/Verdict: Healthy/);
  });

  it("includes ImprovementPlan and Security section without Accept for Advise", () => {
    const { check, comment } = buildPublishCopy({
      state: "needs_judgment",
      installState: "installed",
      instances: [
        {
          signatureId: "secret_in_source",
          filePath: "src/config/api.ts",
          act: "advise",
          title: "Hardcoded secret detected in source",
          severity: "high",
          confidence: 90,
        },
      ],
      improvementPlan: {
        summary: "Address security integrity in Checkout.",
        overallRisk: "high",
        domains: ["Checkout"],
        evidence: {
          supportingInstances: [],
          supportingEvidence: ["secret_in_source at src/config/api.ts"],
          confidenceFactors: ["security_domain"],
          uncertainties: ["Manual remediation required"],
        },
        planSteps: [
          {
            id: "step_1",
            order: 1,
            title: "Remediate security integrity issues in Checkout",
            description: "Hardcoded API secret needs env migration.",
            instanceIds: ["inst_1"],
            act: "advise",
            affectedFiles: ["src/config/api.ts"],
            affectedDomains: ["Checkout"],
            risk: "high",
            confidence: 88,
            evidence: {
              supportingInstances: ["inst_1"],
              supportingEvidence: ["secret pattern"],
              confidenceFactors: [],
              uncertainties: ["Deployment context unknown"],
            },
            dependencies: [],
            validationRequirements: ["manual_review"],
          },
        ],
      },
    });
    expect(check.actions).toBeUndefined();
    expect(comment.body).toContain("### Security");
    expect(comment.body).toContain("Secret-in-Source");
    expect(comment.body).toContain("### Improvement plan");
    expect(comment.body).toContain("Remediate security integrity");
    expect(comment.body).toContain("Manual / judgment");
    expect(comment.body).toContain("Weak confidence does not Block");
  });

  it("states no security concerns when none present", () => {
    const { comment } = buildPublishCopy({
      state: "healthy",
      installState: "installed",
      instances: [],
    });
    expect(comment.body).toContain("No security concerns detected");
  });
});
