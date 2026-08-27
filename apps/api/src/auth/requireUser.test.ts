import Fastify from "fastify";
import { afterEach, describe, expect, it } from "vitest";
import { registerV1Auth, v1AuthRequired } from "./requireUser.js";

describe("v1 auth", () => {
  const prev = {
    NODE_ENV: process.env.NODE_ENV,
    DEVREFRACT_API_AUTH: process.env.DEVREFRACT_API_AUTH,
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY,
  };

  afterEach(() => {
    process.env.NODE_ENV = prev.NODE_ENV;
    process.env.DEVREFRACT_API_AUTH = prev.DEVREFRACT_API_AUTH;
    process.env.SUPABASE_URL = prev.SUPABASE_URL;
    process.env.SUPABASE_ANON_KEY = prev.SUPABASE_ANON_KEY;
  });

  it("stays off during tests by default", () => {
    process.env.NODE_ENV = "test";
    delete process.env.DEVREFRACT_API_AUTH;
    expect(v1AuthRequired()).toBe(false);
  });

  it("rejects /v1 without a bearer token when forced on", async () => {
    process.env.DEVREFRACT_API_AUTH = "on";
    process.env.SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_ANON_KEY = "test-anon";

    const app = Fastify({ logger: false });
    await registerV1Auth(app);
    app.get("/v1/memory/overview", async () => ({ ok: true }));
    app.get("/health", async () => ({ ok: true }));
    await app.ready();

    const locked = await app.inject({ method: "GET", url: "/v1/memory/overview" });
    expect(locked.statusCode).toBe(401);

    const health = await app.inject({ method: "GET", url: "/health" });
    expect(health.statusCode).toBe(200);

    await app.close();
  });
});
