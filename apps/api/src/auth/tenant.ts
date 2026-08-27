import type { FastifyReply, FastifyRequest } from "fastify";
import type { AnalysisStore, InstallationRole } from "@devrefract/database";

export function ownerUserId(req: FastifyRequest): string | undefined {
  return req.authUser?.id;
}

export function githubInstallationIdFromQuery(
  req: FastifyRequest,
): number | undefined {
  const raw = (
    req.query as { githubInstallationId?: string | number }
  ).githubInstallationId;
  const n = Number(raw);
  if (!Number.isInteger(n) || n <= 0) return undefined;
  return n;
}

/** 404 (not 403) so we do not leak whether a repo exists. */
export async function denyUnlessRepoOwned(
  store: AnalysisStore,
  req: FastifyRequest,
  reply: FastifyReply,
  repositoryId: string,
): Promise<boolean> {
  const userId = ownerUserId(req);
  if (!userId) return true;
  const ok = await store.userOwnsRepository(userId, repositoryId);
  if (!ok) {
    await reply.code(404).send({ error: "not_found" });
    return false;
  }
  return true;
}

export async function denyUnlessGithubInstallationOwned(
  store: AnalysisStore,
  req: FastifyRequest,
  reply: FastifyReply,
  githubInstallationId: number,
): Promise<boolean> {
  const userId = ownerUserId(req);
  if (!userId) return true;
  const ok = await store.userOwnsGithubInstallation(userId, githubInstallationId);
  if (!ok) {
    await reply.code(404).send({ error: "not_found" });
    return false;
  }
  return true;
}

export async function requireInstallationRole(
  store: AnalysisStore,
  req: FastifyRequest,
  reply: FastifyReply,
  githubInstallationId: number,
  needed: InstallationRole,
): Promise<InstallationRole | null> {
  const userId = ownerUserId(req);
  if (!userId) {
    await reply.code(401).send({ error: "unauthorized" });
    return null;
  }
  const role = await store.getGithubInstallationRole(userId, githubInstallationId);
  if (!role) {
    await reply.code(404).send({ error: "not_found" });
    return null;
  }
  if (needed === "owner" && role !== "owner") {
    await reply.code(403).send({ error: "owner_required" });
    return null;
  }
  return role;
}

export async function denyUnlessRepoOwnerRole(
  store: AnalysisStore,
  req: FastifyRequest,
  reply: FastifyReply,
  repositoryId: string,
): Promise<boolean> {
  const userId = ownerUserId(req);
  if (!userId) return true;
  const repo = await store.getRepository(repositoryId);
  if (!repo) {
    await reply.code(404).send({ error: "not_found" });
    return false;
  }
  const owned = await store.listInstallationsForOwner(userId);
  const match = owned.find((o) => o.installationId === repo.installationId);
  if (!match) {
    await reply.code(404).send({ error: "not_found" });
    return false;
  }
  if (match.role !== "owner") {
    await reply.code(403).send({ error: "owner_required" });
    return false;
  }
  return true;
}

