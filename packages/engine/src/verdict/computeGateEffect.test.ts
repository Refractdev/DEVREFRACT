import { describe, expect, it } from "vitest";
import {
  computeGateEffect,
  gateEffectToLabel,
  gateEffectToCheckConclusion,
} from "./computeGateEffect.js";

describe("computeGateEffect", () => {
  it("maps healthy to pass for all postures", () => {
    for (const posture of ["relaxed", "balanced", "strict"] as const) {
      expect(
        computeGateEffect({ verdictState: "healthy", posture }),
      ).toBe("pass");
    }
  });

  it("maps corrections_ready per posture matrix", () => {
    expect(
      computeGateEffect({
        verdictState: "corrections_ready",
        posture: "relaxed",
      }),
    ).toBe("warn");
    expect(
      computeGateEffect({
        verdictState: "corrections_ready",
        posture: "balanced",
      }),
    ).toBe("block");
    expect(
      computeGateEffect({
        verdictState: "corrections_ready",
        posture: "strict",
      }),
    ).toBe("block");
  });

  it("maps needs_judgment per posture", () => {
    expect(
      computeGateEffect({
        verdictState: "needs_judgment",
        posture: "relaxed",
        signatureIds: ["layer_violation"],
      }),
    ).toBe("pass");
    expect(
      computeGateEffect({
        verdictState: "needs_judgment",
        posture: "balanced",
        signatureIds: ["layer_violation"],
      }),
    ).toBe("warn");
  });

  it("never blocks on security-only findings", () => {
    expect(
      computeGateEffect({
        verdictState: "needs_judgment",
        posture: "strict",
        signatureIds: ["secret_in_source"],
      }),
    ).toBe("warn");
  });

  it("maps error: warn unless strict", () => {
    expect(
      computeGateEffect({ verdictState: "error", posture: "balanced" }),
    ).toBe("warn");
    expect(
      computeGateEffect({ verdictState: "error", posture: "strict" }),
    ).toBe("block");
  });

  it("labels and check conclusions", () => {
    expect(gateEffectToLabel("pass")).toBe("PASS");
    expect(gateEffectToLabel("warn")).toBe("WARNING");
    expect(gateEffectToLabel("block")).toBe("FAIL");
    expect(gateEffectToCheckConclusion("pass", "installed")).toBe("success");
    expect(gateEffectToCheckConclusion("warn", "installed")).toBe(
      "action_required",
    );
    expect(gateEffectToCheckConclusion("block", "enforced")).toBe("failure");
  });
});
