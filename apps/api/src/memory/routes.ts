import type { FastifyInstance } from "fastify";
import type { AnalysisStore } from "@devrefract/database";
import {
  denyUnlessRepoOwned,
  githubInstallationIdFromQuery,
  ownerUserId,
} from "../auth/tenant.js";
import type { MemoryReadModel } from "./readModel.js";

export async function registerMemoryRoutes(
  app: FastifyInstance,
  memory: MemoryReadModel,
  store: AnalysisStore,
): Promise<void> {
  app.get("/v1/memory/overview", async (req) =>
    memory.getOverview(ownerUserId(req), githubInstallationIdFromQuery(req)),
  );

  app.get("/v1/memory/repositories", async (req) => ({
    repositories: await memory.listRepositories(
      ownerUserId(req),
      githubInstallationIdFromQuery(req),
    ),
  }));

  app.get<{ Params: { id: string } }>(
    "/v1/memory/repositories/:id/history",
    async (req, reply) => {
      if (!(await denyUnlessRepoOwned(store, req, reply, req.params.id))) {
        return;
      }
      return memory.getHistory(req.params.id);
    },
  );

  app.get<{ Params: { id: string } }>(
    "/v1/memory/repositories/:id/merge-checks",
    async (req, reply) => {
      if (!(await denyUnlessRepoOwned(store, req, reply, req.params.id))) {
        return;
      }
      const checks = await memory.getMergeChecks(req.params.id);
      if (!checks) return reply.code(404).send({ error: "not_found" });
      return checks;
    },
  );

  app.get("/v1/memory/account", async (req) => {
    const account = await memory.getAccount(
      ownerUserId(req),
      githubInstallationIdFromQuery(req),
    );
    const email = req.authUser?.email;
    if (!email) return account;
    const displayName = email.split("@")[0] || account.displayName;
    return { ...account, displayName };
  });

  app.get<{ Params: { id: string } }>(
    "/v1/memory/repositories/:id/plan",
    async (req, reply) => {
      if (!(await denyUnlessRepoOwned(store, req, reply, req.params.id))) {
        return;
      }
      const plan = await memory.getLatestPlan(req.params.id);
      if (!plan) return reply.code(404).send({ error: "not_found" });
      return plan;
    },
  );

  app.get<{ Params: { id: string } }>(
    "/v1/memory/repositories/:id/integrity",
    async (req, reply) => {
      if (!(await denyUnlessRepoOwned(store, req, reply, req.params.id))) {
        return;
      }
      const integrity = await memory.getRepositoryIntegrity(req.params.id);
      if (!integrity) return reply.code(404).send({ error: "not_found" });
      return integrity;
    },
  );
}
