import { describe, expect, it } from "vitest";
import { signInstallState, verifyInstallState } from "./state.js";

describe("install state", () => {
  it("round-trips a signed user id", () => {
    const token = signInstallState("user_1");
    expect(verifyInstallState(token, "user_1")).toBe(true);
    expect(verifyInstallState(token, "user_2")).toBe(false);
    expect(verifyInstallState("not-a-token", "user_1")).toBe(false);
  });
});
