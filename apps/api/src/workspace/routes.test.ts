import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import {
  createMemoryAnalysisStore,
  type AnalysisStore,
} from "@devrefract/database";
import { registerInstallRoutes } from "../install/routes.js";
import { registerMemoryRoutes } from "../memory/routes.js";
import { registerProductRoutes } from "../memory/productRoutes.js";
import { createStoreMemoryReadModel } from "../memory/readModel.js";
import { signInstallState } from "../install/state.js";
import { registerWorkspaceRoutes } from "./routes.js";

async function buildApp(store: AnalysisStore, userId: string, email?: string) {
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
    req.authUser = { id: userId, email: email ?? `${userId}@example.com` };
  });
  await registerInstallRoutes(app, store);
  await registerMemoryRoutes(app, memory, store);
  await registerProductRoutes(app, store, memory);
  await registerWorkspaceRoutes(app, store);
  await app.ready();
  return app;
}

describe("workspace membership API", () => {
  it("returns 401 when inviting without a user", async () => {
    const store = createMemoryAnalysisStore();
    const app = Fastify({ logger: false });
    app.addContentTypeParser(
      "application/json",
      { parseAs: "buffer" },
      (_req, body, done) => {
        done(null, body);
      },
    );
    await registerWorkspaceRoutes(app, store);
    await app.ready();
    const res = await app.inject({
      method: "POST",
      url: "/v1/workspace/invites",
      headers: { "content-type": "application/json" },
      payload: JSON.stringify({
        githubInstallationId: 42,
        email: "b@example.com",
      }),
    });
    expect(res.statusCode).toBe(401);
    await app.close();
  });

  it("lets an invited member see repos and refuses their settings write", async () => {
    const store = createMemoryAnalysisStore();
    const owner = await buildApp(store, "user_a", "a@example.com");
    const member = await buildApp(store, "user_b", "b@example.com");

    const claim = await owner.inject({
      method: "POST",
      url: "/v1/github/installations/claim",
      headers: { "content-type": "application/json" },
      payload: JSON.stringify({
        githubInstallationId: 42,
        state: signInstallState("user_a"),
      }),
    });
    expect(claim.statusCode).toBe(200);

    const connect = await owner.inject({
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

    const invite = await owner.inject({
      method: "POST",
      url: "/v1/workspace/invites",
      headers: { "content-type": "application/json" },
      payload: JSON.stringify({
        githubInstallationId: 42,
        email: "b@example.com",
      }),
    });
    expect(invite.statusCode).toBe(200);
    const inviteUrl = (invite.json() as { inviteUrl: string }).inviteUrl;
    const token = inviteUrl.split("/invite/")[1]!;

    const accept = await member.inject({
      method: "POST",
      url: "/v1/workspace/invites/accept",
      headers: { "content-type": "application/json" },
      payload: JSON.stringify({ token }),
    });
    expect(accept.statusCode).toBe(200);
    const accepted = accept.json() as {
      githubInstallationId: number;
      role: string;
      repositories: Array<{ fullName: string }>;
    };
    expect(accepted.role).toBe("member");
    expect(accepted.githubInstallationId).toBe(42);
    expect(accepted.repositories).toHaveLength(1);

    const listed = await member.inject({
      method: "GET",
      url: "/v1/memory/repositories?githubInstallationId=42",
    });
    expect(
      (listed.json() as { repositories: Array<{ id: string }> }).repositories,
    ).toHaveLength(1);

    const patch = await member.inject({
      method: "PATCH",
      url: `/v1/memory/repositories/${repoId}/settings`,
      headers: { "content-type": "application/json" },
      payload: JSON.stringify({ posture: "strict" }),
    });
    expect(patch.statusCode).toBe(403);
    expect((patch.json() as { error: string }).error).toBe("owner_required");

    const stealConnect = await member.inject({
      method: "POST",
      url: "/v1/repositories/connect",
      headers: { "content-type": "application/json" },
      payload: JSON.stringify({
        githubInstallationId: 42,
        accountLogin: "acme",
        repositories: [{ ownerLogin: "acme", repoName: "other" }],
      }),
    });
    expect(stealConnect.statusCode).toBe(403);

    const mismatch = await buildApp(store, "user_c", "c@example.com");
    const wrongEmail = await mismatch.inject({
      method: "POST",
      url: "/v1/workspace/invites/accept",
      headers: { "content-type": "application/json" },
      payload: JSON.stringify({ token }),
    });
    expect(wrongEmail.statusCode).toBe(403);

    await owner.close();
    await member.close();
    await mismatch.close();
  });
});
