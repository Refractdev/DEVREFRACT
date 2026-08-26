import Fastify from "fastify";
import { afterEach, describe, expect, it } from "vitest";
import { createMemoryAnalysisStore } from "@devrefract/database";
import { registerInstallRoutes } from "./routes.js";
import { signInstallState } from "./state.js";

describe("install routes", () => {
  const prev = {
    GITHUB_APP_ID: process.env.GITHUB_APP_ID,
    GITHUB_APP_PRIVATE_KEY: process.env.GITHUB_APP_PRIVATE_KEY,
  };

  afterEach(() => {
    process.env.GITHUB_APP_ID = prev.GITHUB_APP_ID;
    process.env.GITHUB_APP_PRIVATE_KEY = prev.GITHUB_APP_PRIVATE_KEY;
  });

  it("returns 503 when GitHub App credentials are missing", async () => {
    delete process.env.GITHUB_APP_ID;
    delete process.env.GITHUB_APP_PRIVATE_KEY;
    const app = Fastify({ logger: false });
    await registerInstallRoutes(app, createMemoryAnalysisStore());
    await app.ready();
    const res = await app.inject({ method: "GET", url: "/v1/github/installations" });
    expect(res.statusCode).toBe(503);
    expect(res.json()).toEqual({ error: "github_unconfigured" });
    await app.close();
  });

  it("returns 403 member_claim_blocked when a Member claims a second org", async () => {
    delete process.env.GITHUB_APP_ID;
    delete process.env.GITHUB_APP_PRIVATE_KEY;
    const store = createMemoryAnalysisStore();
    const app = Fastify({ logger: false });
    app.addContentTypeParser(
      "application/json",
      { parseAs: "buffer" },
      (_req, body, done) => {
        done(null, body);
      },
    );
    app.addHook("onRequest", async (req) => {
      req.authUser = { id: "user_b", email: "b@example.com" };
    });
    await registerInstallRoutes(app, store);
    await app.ready();

    await store.claimInstallation("user_a", 42, {
      accountLogin: "acme",
      email: "a@example.com",
    });
    const invited = await store.inviteMember({
      actorUserId: "user_a",
      githubInstallationId: 42,
      email: "b@example.com",
    });
    expect(invited.status).toBe("created");
    if (invited.status !== "created") throw new Error("expected token");
    await store.acceptInvite({
      userId: "user_b",
      email: "b@example.com",
      token: invited.token,
    });

    const res = await app.inject({
      method: "POST",
      url: "/v1/github/installations/claim",
      headers: { "content-type": "application/json" },
      payload: JSON.stringify({
        githubInstallationId: 43,
        state: signInstallState("user_b"),
      }),
    });
    expect(res.statusCode).toBe(403);
    expect(res.json()).toEqual({ error: "member_claim_blocked" });
    await app.close();
  });
});
