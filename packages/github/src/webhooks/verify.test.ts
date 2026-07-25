import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { verifyWebhookSignature } from "./verify.js";

describe("verifyWebhookSignature", () => {
  it("accepts a valid HMAC", () => {
    const body = '{"ok":true}';
    const secret = "test_secret";
    const sig =
      "sha256=" + createHmac("sha256", secret).update(body).digest("hex");
    expect(verifyWebhookSignature(body, sig, secret)).toBe(true);
  });

  it("rejects a bad signature", () => {
    expect(
      verifyWebhookSignature("{}", "sha256=deadbeef", "test_secret"),
    ).toBe(false);
  });
});
