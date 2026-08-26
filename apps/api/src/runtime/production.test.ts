import { afterEach, describe, expect, it } from "vitest";
import { assertProductionApiRuntime } from "./production.js";

describe("production API runtime", () => {
  const prev = { ...process.env };

  afterEach(() => {
    process.env.NODE_ENV = prev.NODE_ENV;
    process.env.DEVREFRACT_GITHUB_MODE = prev.DEVREFRACT_GITHUB_MODE;
    process.env.GITHUB_APP_ID = prev.GITHUB_APP_ID;
    process.env.GITHUB_APP_PRIVATE_KEY = prev.GITHUB_APP_PRIVATE_KEY;
    process.env.GITHUB_WEBHOOK_SECRET = prev.GITHUB_WEBHOOK_SECRET;
    process.env.DEVREFRACT_API_AUTH = prev.DEVREFRACT_API_AUTH;
  });

  it("refuses recording mode in production", () => {
    process.env.NODE_ENV = "production";
    process.env.DEVREFRACT_GITHUB_MODE = "recording";
    process.env.GITHUB_APP_ID = "1";
    process.env.GITHUB_APP_PRIVATE_KEY = "key";
    process.env.GITHUB_WEBHOOK_SECRET = "secret";
    expect(() => assertProductionApiRuntime()).toThrow(/recording/);
  });

  it("refuses API auth off in production", () => {
    process.env.NODE_ENV = "production";
    process.env.DEVREFRACT_API_AUTH = "off";
    process.env.GITHUB_APP_ID = "1";
    process.env.GITHUB_APP_PRIVATE_KEY = "key";
    process.env.GITHUB_WEBHOOK_SECRET = "secret";
    delete process.env.DEVREFRACT_GITHUB_MODE;
    expect(() => assertProductionApiRuntime()).toThrow(/AUTH/);
  });
});
