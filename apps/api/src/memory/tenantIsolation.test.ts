import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import {
  createMemoryAnalysisStore,
  type AnalysisStore,
} from "@devrefract/database";
import { registerInstallRoutes } from "../install/routes.js";
import { registerMemoryRoutes } from "./routes.js";
import { registerProductRoutes } from "./productRoutes.js";
import { createStoreMemoryReadModel } from "./readModel.js";
import { signInstallState } from "../install/state.js";

async function buildApp(store: AnalysisStore, userId: string) {
  const memory = createStoreMemoryReadModel(store);
  const app = Fastify({ logger: false });
  app.addContentTypeParser(
    "application/json",
    { parseAs: "buffer" },
    (_req, body, done) => {
      done(null, body);
    },
  );
  app.addHook("onRequest", async (req) => {
    req.authUser = { id: userId, email: `${userId}@example.com` };
  });
  await registerInstallRoutes(app, store);
  await registerMemoryRoutes(app, memory, store);
  await registerProductRoutes(app, store, memory);
  await app.ready();
  return app;
}

describe("tenant isolation", () => {
  it("hides another user's repositories and refuses their connect", async () => {
    const store = createMemoryAnalysisStore();
    const appA = await buildApp(store, "user_a");
    const appB = await buildApp(store, "user_b");

    const claim = await appA.inject({
      method: "POST",
      url: "/v1/github/installations/claim",
      headers: { "content-type": "application/json" },
      payload: JSON.stringify({
        githubInstallationId: 42,
        state: signInstallState("user_a"),
      }),
    });
    expect(claim.statusCode).toBe(200);

    const connect = await appA.inject({
      method: "POST",
      url: "/v1/repositories/connect",
      headers: { "content-type": "application/json" },
      payload: JSON.stringify({
        githubInstallationId: 42,
        accountLogin: "acme",
        repositories: [{ ownerLogin: "acme", repoName: "checkout-web" }],
      }),
    });
    expect(connect.statusCode).toBe(200);
    const repoId = (
      connect.json() as { repositories: Array<{ repositoryId: string }> }
    ).repositories[0]!.repositoryId;

    const listed = await appA.inject({
      method: "GET",
      url: "/v1/memory/repositories",
    });
    expect(
      (listed.json() as { repositories: Array<{ id: string }> }).repositories,
    ).toHaveLength(1);

    const hidden = await appB.inject({
      method: "GET",
      url: "/v1/memory/repositories",
    });
    expect(
      (hidden.json() as { repositories: Array<{ id: string }> }).repositories,
    ).toEqual([]);

    const peek = await appB.inject({
      method: "GET",
      url: `/v1/memory/repositories/${repoId}/history`,
    });
    expect(peek.statusCode).toBe(404);

    const steal = await appB.inject({
      method: "POST",
      url: "/v1/repositories/connect",
      headers: { "content-type": "application/json" },
      payload: JSON.stringify({
        githubInstallationId: 42,
        accountLogin: "acme",
        repositories: [{ ownerLogin: "acme", repoName: "checkout-web" }],
      }),
    });
    expect(steal.statusCode).toBe(404);

    const stealClaim = await appB.inject({
      method: "POST",
      url: "/v1/github/installations/claim",
      headers: { "content-type": "application/json" },
      payload: JSON.stringify({
        githubInstallationId: 42,
        state: signInstallState("user_b"),
      }),
    });
    expect(stealClaim.statusCode).toBe(403);

    await appA.close();
    await appB.close();
  });
});
