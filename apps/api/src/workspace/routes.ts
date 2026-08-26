import type { FastifyInstance } from "fastify";
import type { AnalysisStore } from "@devrefract/database";
import {
  githubInstallationIdFromQuery,
  ownerUserId,
  requireInstallationRole,
} from "../auth/tenant.js";

function webAppBaseUrl(): string {
  return (process.env.WEB_APP_BASE_URL ?? "http://localhost:5173").replace(
    /\/$/,
    "",
  );
}

function inviteUrl(token: string): string {
  return `${webAppBaseUrl()}/invite/${encodeURIComponent(token)}`;
}

function parseBody<T>(raw: unknown): T {
  if (Buffer.isBuffer(raw)) {
    return JSON.parse(raw.toString("utf8")) as T;
  }
  return (raw ?? {}) as T;
}

export async function registerWorkspaceRoutes(
  app: FastifyInstance,
  store: AnalysisStore,
): Promise<void> {
  app.get("/v1/workspace", async (req, reply) => {
    const userId = ownerUserId(req);
    if (!userId) {
      return reply.code(401).send({ error: "unauthorized" });
    }
    if (req.authUser?.email) {
      await store.upsertUserProfile(userId, { email: req.authUser.email });
    }

    const installations = await store.listInstallationsForOwner(userId);
    const requested = githubInstallationIdFromQuery(req);
    const active =
      (requested
        ? installations.find((i) => i.githubInstallationId === requested)
        : undefined) ?? installations[0];

    if (requested && !active) {
      return reply.code(404).send({ error: "not_found" });
    }

    if (!active) {
      return {
        installations: [],
        githubInstallationId: null,
        accountLogin: null,
        accountType: null,
        role: null,
        members: [],
        invites: [],
        repositories: [],
      };
    }

    const [members, invites, repos] = await Promise.all([
      store.listMembers(active.githubInstallationId),
      store.listInvites(active.githubInstallationId),
      store.listRepositoriesForOwner(userId, active.githubInstallationId),
    ]);

    return {
      installations: installations.map((row) => ({
        installationId: row.installationId,
        githubInstallationId: row.githubInstallationId,
        accountLogin: row.accountLogin ?? "org",
        accountType: row.accountType ?? "Organization",
        role: row.role,
      })),
      githubInstallationId: active.githubInstallationId,
      accountLogin: active.accountLogin ?? "org",
      accountType: active.accountType ?? "Organization",
      role: active.role,
      members: members.map((m) => ({
        ...m,
        you: m.userId === userId,
      })),
      invites,
      repositories: repos.map((r) => ({
        repositoryId: r.id,
        ownerLogin: r.ownerLogin,
        repoName: r.repoName,
        fullName: `${r.ownerLogin}/${r.repoName}`,
      })),
    };
  });

  app.post<{ Body: { email?: string; githubInstallationId?: number } }>(
    "/v1/workspace/invites",
    async (req, reply) => {
      const userId = ownerUserId(req);
      if (!userId) {
        return reply.code(401).send({ error: "unauthorized" });
      }
      const body = parseBody<{
        email?: string;
        githubInstallationId?: number;
      }>(req.body);
      const githubInstallationId = Number(body.githubInstallationId);
      if (!Number.isInteger(githubInstallationId) || githubInstallationId <= 0) {
        return reply.code(400).send({ error: "installation_required" });
      }
      const role = await requireInstallationRole(
        store,
        req,
        reply,
        githubInstallationId,
        "owner",
      );
      if (!role) return;

      const result = await store.inviteMember({
        actorUserId: userId,
        githubInstallationId,
        email: body.email ?? "",
      });
      if (result.status === "invalid_email") {
        return reply.code(400).send({ error: "invalid_email" });
      }
      if (result.status === "already_member") {
        return reply.code(409).send({ error: "already_member" });
      }
      if (result.status === "not_found") {
        return reply.code(404).send({ error: "not_found" });
      }
      if (result.status === "forbidden") {
        return reply.code(403).send({ error: "owner_required" });
      }
      return {
        ok: true,
        inviteId: result.inviteId,
        email: result.email,
        expiresAt: result.expiresAt,
        inviteUrl: inviteUrl(result.token),
      };
    },
  );

  app.delete<{ Params: { id: string } }>(
    "/v1/workspace/invites/:id",
    async (req, reply) => {
      const userId = ownerUserId(req);
      if (!userId) {
        return reply.code(401).send({ error: "unauthorized" });
      }
      const result = await store.revokeInvite({
        actorUserId: userId,
        inviteId: req.params.id,
      });
      if (result === "not_found") {
        return reply.code(404).send({ error: "not_found" });
      }
      if (result === "forbidden") {
        return reply.code(403).send({ error: "owner_required" });
      }
      return { ok: true };
    },
  );

  app.post<{ Body: { token?: string } }>(
    "/v1/workspace/invites/accept",
    async (req, reply) => {
      const userId = ownerUserId(req);
      const email = req.authUser?.email;
      if (!userId || !email) {
        return reply.code(401).send({ error: "unauthorized" });
      }
      const body = parseBody<{ token?: string }>(req.body);
      const token = body.token?.trim() ?? "";
      if (!token) {
        return reply.code(400).send({ error: "token_required" });
      }
      const result = await store.acceptInvite({ userId, email, token });
      if (
        result.status !== "accepted" &&
        result.status !== "already_member"
      ) {
        if (result.status === "not_found") {
          return reply.code(404).send({ error: "invite_not_found" });
        }
        if (result.status === "expired") {
          return reply.code(410).send({ error: "invite_expired" });
        }
        if (result.status === "revoked") {
          return reply.code(410).send({ error: "invite_revoked" });
        }
        return reply.code(403).send({ error: "email_mismatch" });
      }

      const repositories = await store.listRepositoriesForOwner(
        userId,
        result.githubInstallationId,
      );
      return {
        ok: true,
        status: result.status,
        githubInstallationId: result.githubInstallationId,
        accountLogin: result.accountLogin ?? "org",
        role: result.role,
        repositories: repositories.map((r) => ({
          repositoryId: r.id,
          ownerLogin: r.ownerLogin,
          repoName: r.repoName,
          fullName: `${r.ownerLogin}/${r.repoName}`,
        })),
      };
    },
  );

  app.patch<{
    Params: { userId: string };
    Body: { role?: "owner" | "member"; githubInstallationId?: number };
  }>("/v1/workspace/members/:userId", async (req, reply) => {
    const actorUserId = ownerUserId(req);
    if (!actorUserId) {
      return reply.code(401).send({ error: "unauthorized" });
    }
    const body = parseBody<{
      role?: "owner" | "member";
      githubInstallationId?: number;
    }>(req.body);
    const githubInstallationId = Number(body.githubInstallationId);
    if (!Number.isInteger(githubInstallationId) || githubInstallationId <= 0) {
      return reply.code(400).send({ error: "installation_required" });
    }
    if (body.role !== "owner" && body.role !== "member") {
      return reply.code(400).send({ error: "invalid_role" });
    }
    const actorRole = await requireInstallationRole(
      store,
      req,
      reply,
      githubInstallationId,
      "owner",
    );
    if (!actorRole) return;

    const result = await store.setMemberRole({
      actorUserId,
      githubInstallationId,
      userId: req.params.userId,
      role: body.role,
    });
    if (result === "not_found") {
      return reply.code(404).send({ error: "not_found" });
    }
    if (result === "last_owner") {
      return reply.code(409).send({ error: "last_owner" });
    }
    if (result === "forbidden") {
      return reply.code(403).send({ error: "owner_required" });
    }
    return { ok: true };
  });

  app.delete<{
    Params: { userId: string };
    Querystring: { githubInstallationId?: string };
  }>("/v1/workspace/members/:userId", async (req, reply) => {
    const actorUserId = ownerUserId(req);
    if (!actorUserId) {
      return reply.code(401).send({ error: "unauthorized" });
    }
    const githubInstallationId = githubInstallationIdFromQuery(req);
    if (!githubInstallationId) {
      return reply.code(400).send({ error: "installation_required" });
    }
    const result = await store.removeMember({
      actorUserId,
      githubInstallationId,
      userId: req.params.userId,
    });
    if (result === "not_found") {
      return reply.code(404).send({ error: "not_found" });
    }
    if (result === "last_owner") {
      return reply.code(409).send({ error: "last_owner" });
    }
    if (result === "forbidden") {
      return reply.code(403).send({ error: "owner_required" });
    }
    return { ok: true };
  });
}
