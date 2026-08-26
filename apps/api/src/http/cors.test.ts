import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registerCors } from "./cors.js";
import { registerV1Auth } from "../auth/requireUser.js";

describe("cors", () => {
  it("answers OPTIONS preflight for the app origin before auth", async () => {
    const prev = process.env.DEVREFRACT_API_AUTH;
    process.env.DEVREFRACT_API_AUTH = "on";
    process.env.SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_ANON_KEY = "test-anon";

    const app = Fastify({ logger: false });
    await registerCors(app);
    await registerV1Auth(app);
    app.get("/v1/memory/overview", async () => ({ ok: true }));
    await app.ready();

    const preflight = await app.inject({
      method: "OPTIONS",
      url: "/v1/memory/overview",
      headers: {
        origin: "https://app.devrefract.com",
        "access-control-request-method": "GET",
      },
    });
    expect(preflight.statusCode).toBe(204);
    expect(preflight.headers["access-control-allow-origin"]).toBe(
      "https://app.devrefract.com",
    );

    const blocked = await app.inject({
      method: "OPTIONS",
      url: "/v1/memory/overview",
      headers: { origin: "https://evil.example" },
    });
    expect(blocked.headers["access-control-allow-origin"]).toBeUndefined();

    await app.close();
    process.env.DEVREFRACT_API_AUTH = prev;
  });
});
