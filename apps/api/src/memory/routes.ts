import type { FastifyInstance } from "fastify";
import type { MemoryReadModel } from "./readModel.js";

export async function registerMemoryRoutes(
  app: FastifyInstance,
  memory: MemoryReadModel,
): Promise<void> {
  app.get("/v1/memory/overview", async () => memory.getOverview());

  app.get("/v1/memory/repositories", async () => ({
    repositories: await memory.listRepositories(),
  }));

  app.get<{ Params: { id: string } }>(
    "/v1/memory/repositories/:id/history",
    async (req) => memory.getHistory(req.params.id),
  );

  app.get<{ Params: { id: string } }>(
    "/v1/memory/repositories/:id/merge-checks",
    async (req, reply) => {
      const checks = await memory.getMergeChecks(req.params.id);
      if (!checks) return reply.code(404).send({ error: "not_found" });
      return checks;
    },
  );

  app.get("/v1/memory/account", async () => memory.getAccount());

  app.get<{ Params: { id: string } }>(
    "/v1/memory/repositories/:id/plan",
    async (req, reply) => {
      const plan = await memory.getLatestPlan(req.params.id);
      if (!plan) return reply.code(404).send({ error: "not_found" });
      return plan;
    },
  );

  app.get<{ Params: { id: string } }>(
    "/v1/memory/repositories/:id/integrity",
    async (req, reply) => {
      const integrity = await memory.getRepositoryIntegrity(req.params.id);
      if (!integrity) return reply.code(404).send({ error: "not_found" });
      return integrity;
    },
  );
}
