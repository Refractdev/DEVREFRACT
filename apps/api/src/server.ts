import Fastify from "fastify";
import { createConfiguredAnalysisStore } from "@devrefract/database";
import { verifyWebhookSignature } from "@devrefract/github";
import { CONFIDENCE_COLD_START_N, DEFAULT_POSTURE } from "@devrefract/shared";
import {
  ingestCheckRunAction,
  ingestPullRequestWebhook,
  type CheckRunActionPayload,
  type PullRequestWebhookPayload,
} from "./ingestPullRequest.js";
import {
  ingestIssueCommentWebhook,
  type IssueCommentWebhookPayload,
} from "./ingestIssueComment.js";
import {
  createFixtureMemoryReadModel,
  createStoreMemoryReadModel,
} from "./memory/readModel.js";
import { registerCors } from "./http/cors.js";
import { registerV1Auth } from "./auth/requireUser.js";
import { registerInstallRoutes } from "./install/routes.js";
import { registerMemoryRoutes } from "./memory/routes.js";
import { registerProductRoutes } from "./memory/productRoutes.js";
import { registerWorkspaceRoutes } from "./workspace/routes.js";
import { assertProductionApiRuntime } from "./runtime/production.js";

assertProductionApiRuntime();
const store = createConfiguredAnalysisStore();
/**
 * Outcomes from AnalysisStore when not in DEMO mode.
 * DEVREFRACT_MEMORY_DEMO=cold|warm → fixture Overview for local UX without merges.
 */
const memory = process.env.DEVREFRACT_MEMORY_DEMO
  ? createFixtureMemoryReadModel()
  : createStoreMemoryReadModel(store);
const webhookSecret = process.env.GITHUB_WEBHOOK_SECRET ?? "";

const app = Fastify({
  logger: true,
});

app.addContentTypeParser(
  "application/json",
  { parseAs: "buffer" },
  (_req, body, done) => {
    done(null, body);
  },
);

app.get("/health", async () => ({
  ok: true,
  service: "devrefract-api",
  phase: 6,
  defaults: {
    posture: DEFAULT_POSTURE,
    confidenceColdStartN: CONFIDENCE_COLD_START_N,
  },
}));

await registerCors(app);
await registerV1Auth(app);
await registerInstallRoutes(app, store);
await registerMemoryRoutes(app, memory, store);
await registerProductRoutes(app, store, memory);
await registerWorkspaceRoutes(app, store);

app.post("/webhooks/github", async (req, reply) => {
  const raw = req.body as Buffer;
  const signature = req.headers["x-hub-signature-256"] as string | undefined;
  const eventName = String(req.headers["x-github-event"] ?? "");
  const deliveryId = String(req.headers["x-github-delivery"] ?? "");

  if (!deliveryId) {
    return reply.code(400).send({ ok: false, error: "missing_delivery_id" });
  }

  if (webhookSecret) {
    const ok = verifyWebhookSignature(raw, signature, webhookSecret);
    if (!ok) {
      return reply.code(401).send({ ok: false, error: "invalid_signature" });
    }
  } else if (process.env.NODE_ENV === "production") {
    return reply.code(500).send({ ok: false, error: "webhook_secret_unset" });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(raw.toString("utf8"));
  } catch {
    return reply.code(400).send({ ok: false, error: "invalid_json" });
  }

  if (eventName === "pull_request") {
    const result = await ingestPullRequestWebhook(
      store,
      payload as PullRequestWebhookPayload,
      deliveryId,
    );
    return reply.code(202).send({ ok: true, ...result });
  }

  if (eventName === "check_run") {
    const result = await ingestCheckRunAction(
      store,
      payload as CheckRunActionPayload,
      deliveryId,
    );
    return reply.code(202).send({ ok: true, ...result });
  }

  if (eventName === "issue_comment") {
    const result = await ingestIssueCommentWebhook(
      store,
      payload as IssueCommentWebhookPayload,
      deliveryId,
    );
    return reply.code(202).send({ ok: true, ...result });
  }

  if (eventName === "installation" || eventName === "installation_repositories") {
    const body = payload as {
      installation?: { id: number; account?: { login?: string; type?: string } };
      repositories_added?: Array<{
        id: number;
        name: string;
        full_name?: string;
      }>;
      sender?: { login?: string };
    };
    if (body.installation?.id) {
      const install = await store.ensureInstallation({
        githubInstallationId: body.installation.id,
        accountLogin: body.installation.account?.login,
        accountType: body.installation.account?.type,
      });
      for (const r of body.repositories_added ?? []) {
        const ownerLogin =
          body.installation.account?.login ??
          r.full_name?.split("/")[0] ??
          "unknown";
        const repo = await store.ensureRepository({
          installationId: install.installationId,
          githubRepoId: r.id,
          ownerLogin,
          repoName: r.name,
        });
        await store.writeHistoryEvent({
          repositoryId: repo.repositoryId,
          type: "repository_connected",
          payload: {
            ownerLogin: repo.ownerLogin,
            repoName: repo.repoName,
            githubRepoId: r.id,
            source: eventName,
          },
        });
      }
    }
    await store.tryRecordDelivery(deliveryId, eventName);
    return reply.code(202).send({
      ok: true,
      enqueued: false,
      reason: "install_recorded",
    });
  }

  await store.tryRecordDelivery(deliveryId, eventName || "unknown");
  return reply.code(202).send({ ok: true, enqueued: false, reason: "ignored_event" });
});

const port = Number(process.env.PORT ?? 3001);

await app.listen({ port, host: "0.0.0.0" });
