import type { FastifyInstance } from "fastify";
import type { AnalysisStore } from "@devrefract/database";
import {
  getAppInstallation,
  listAppInstallations,
  listInstallationRepositories,
} from "@devrefract/github";
import { loadGithubAppCreds } from "../github/creds.js";
import {
  denyUnlessGithubInstallationOwned,
  ownerUserId,
} from "../auth/tenant.js";
import { githubAppInstallUrl, signInstallState, verifyInstallState } from "./state.js";

function skipLiveGithub(): boolean {
  return process.env.NODE_ENV === "test";
}

export async function registerInstallRoutes(
  app: FastifyInstance,
  store: AnalysisStore,
): Promise<void> {
  app.get("/v1/github/install-url", async (req) => {
    const userId = ownerUserId(req);
    const state = userId ? signInstallState(userId) : undefined;
    return { url: githubAppInstallUrl(state) };
  });

  app.post<{
    Body: { githubInstallationId?: number; state?: string };
  }>("/v1/github/installations/claim", async (req, reply) => {
    const userId = ownerUserId(req);
    if (!userId) {
      return reply.code(401).send({ error: "unauthorized" });
    }
    const raw = req.body as unknown;
    const body = Buffer.isBuffer(raw)
      ? (JSON.parse(raw.toString("utf8")) as {
          githubInstallationId?: number;
          state?: string;
        })
      : ((raw ?? {}) as { githubInstallationId?: number; state?: string });
    const githubInstallationId = Number(body.githubInstallationId);
    if (!Number.isInteger(githubInstallationId) || githubInstallationId <= 0) {
      return reply.code(400).send({ error: "invalid_installation_id" });
    }
    if (!body.state || !verifyInstallState(body.state, userId)) {
      return reply.code(400).send({ error: "invalid_install_state" });
    }

    const creds = skipLiveGithub() ? null : loadGithubAppCreds();
    if (!creds && !skipLiveGithub()) {
      return reply.code(503).send({ error: "github_unconfigured" });
    }
    let accountLogin: string | undefined;
    let accountType: string | undefined;
    if (creds) {
      const live = await getAppInstallation(creds, githubInstallationId);
      if (!live || live.suspended) {
        return reply.code(404).send({ error: "installation_not_found" });
      }
      accountLogin = live.accountLogin;
      accountType = live.accountType;
    }

    const claimed = await store.claimInstallation(userId, githubInstallationId, {
      accountLogin,
      accountType,
      email: req.authUser?.email,
    });
    if (claimed.status === "unavailable") {
      return reply.code(403).send({ error: "installation_not_available" });
    }
    if (claimed.status === "member_blocked") {
      return reply.code(403).send({ error: "member_claim_blocked" });
    }
    return {
      ok: true,
      githubInstallationId: claimed.githubInstallationId,
      installationId: claimed.installationId,
      status: claimed.status,
    };
  });

  app.get("/v1/github/installations", async (req, reply) => {
    const userId = ownerUserId(req);
    if (userId) {
      const owned = await store.listInstallationsForOwner(userId);
      const creds = skipLiveGithub() ? null : loadGithubAppCreds();
      const installations = [];
      for (const row of owned) {
        let accountLogin = row.accountLogin ?? "unknown";
        let accountType = row.accountType ?? "User";
        let suspended = false;
        if (creds) {
          const live = await getAppInstallation(creds, row.githubInstallationId);
          if (live) {
            accountLogin = live.accountLogin;
            accountType = live.accountType;
            suspended = live.suspended;
          }
        }
        if (suspended) continue;
        installations.push({
          githubInstallationId: row.githubInstallationId,
          accountLogin,
          accountType,
          suspended: false,
        });
      }
      return { installations };
    }

    const creds = loadGithubAppCreds();
    if (!creds) {
      return reply.code(503).send({ error: "github_unconfigured" });
    }
    const installations = await listAppInstallations(creds);
    return {
      installations: installations.filter((row) => !row.suspended),
    };
  });

  app.get<{ Params: { githubInstallationId: string } }>(
    "/v1/github/installations/:githubInstallationId",
    async (req, reply) => {
      const githubInstallationId = Number(req.params.githubInstallationId);
      if (!Number.isInteger(githubInstallationId) || githubInstallationId <= 0) {
        return reply.code(400).send({ error: "invalid_installation_id" });
      }
      if (
        !(await denyUnlessGithubInstallationOwned(
          store,
          req,
          reply,
          githubInstallationId,
        ))
      ) {
        return;
      }
      const creds = loadGithubAppCreds();
      if (!creds) {
        if (skipLiveGithub()) {
          const userId = ownerUserId(req);
          const owned = userId
            ? await store.listInstallationsForOwner(userId)
            : [];
          const row = owned.find(
            (o) => o.githubInstallationId === githubInstallationId,
          );
          return {
            installation: {
              githubInstallationId,
              accountLogin: row?.accountLogin ?? "test",
              accountType: row?.accountType ?? "User",
              suspended: false,
            },
            repositories: [],
          };
        }
        return reply.code(503).send({ error: "github_unconfigured" });
      }
      const installation = await getAppInstallation(creds, githubInstallationId);
      if (!installation || installation.suspended) {
        return reply.code(404).send({ error: "installation_not_found" });
      }
      const repositories = await listInstallationRepositories(
        creds,
        githubInstallationId,
      );
      return { installation, repositories };
    },
  );
}
