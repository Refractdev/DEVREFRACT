/**
 * Phase G.2 — connect repositories, prepare plan steps, expose ChangeSets + events.
 * Mutating product routes use AnalysisStore directly (not DEMO fixtures).
 */

import type { FastifyInstance } from "fastify";
import type { AnalysisStore } from "@devrefract/database";
import { listInstallationRepositories } from "@devrefract/github";
import type {
  InstallState,
  MemoryChangeSetPreview,
  MemoryPrepareResult,
  MemoryRepositoryEvent,
  Posture,
} from "@devrefract/shared";
import { loadGithubAppCreds } from "../github/creds.js";
import {
  denyUnlessRepoOwned,
  denyUnlessRepoOwnerRole,
  ownerUserId,
} from "../auth/tenant.js";
import {
  assessPrepareCapability,
  toMemoryImprovementPlan,
} from "@devrefract/shared";
import {
  updateFixtureRepositorySettings,
  type MemoryReadModel,
} from "./readModel.js";

function stableGithubRepoId(owner: string, name: string): number {
  let h = 2166136261;
  const s = `${owner}/${name}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 2_000_000_000;
}

function eventSummary(type: string, payload: Record<string, unknown>): string {
  switch (type) {
    case "repository_settings_updated":
      return "Repository protection settings updated";
    case "repository_connected":
      return `Repository connected (${payload.ownerLogin}/${payload.repoName})`;
    case "analysis_completed":
      return `Analysis completed (${payload.instanceCount ?? 0} findings)`;
    case "improvement_proposed":
      return `Improvement plan proposed (${payload.stepCount ?? 0} steps)`;
    case "plan_step_prepared":
      return `Prepared plan step for GitHub Accept (${payload.correctionId ?? "—"})`;
    case "change_approved":
      return `Change approved on GitHub (${payload.correctionId ?? "—"})`;
    case "correction_mutation_snapshot":
      return "Change applied (mutation snapshot)";
    case "correction_validation_failed":
      return "Validation failed after apply";
    case "correction_verified":
    case "correction_applied":
      return "Validation passed / change verified";
    case "improvement_completed":
      return "Improvement completed (validated)";
    case "correction_rolled_back":
      return "Change rolled back";
    case "correction_rollback_failed":
      return "Rollback failed";
    default:
      return type.replace(/_/g, " ");
  }
}

function previewFromCorrection(input: {
  correction: {
    id: string;
    filePath: string;
    files?: Array<{ path: string; kind: "create" | "modify" | "delete" }>;
    changeSetId?: string;
  };
  changeSet: {
    id: string;
    kind: string;
    summary: string;
    confidence: number;
    operations: Array<{ path: string; kind: "create" | "modify" | "delete" }>;
    validationRequirements: string[];
    evidence: MemoryChangeSetPreview["evidence"];
  } | null;
}): MemoryChangeSetPreview {
  const files =
    input.changeSet?.operations.map((o) => ({
      path: o.path,
      kind: o.kind,
    })) ??
    input.correction.files?.map((f) => ({
      path: f.path,
      kind: f.kind,
    })) ??
    [{ path: input.correction.filePath, kind: "modify" as const }];

  return {
    changeSetId: input.changeSet?.id ?? input.correction.changeSetId,
    correctionId: input.correction.id,
    kind: input.changeSet?.kind ?? "single_file_correct",
    summary:
      input.changeSet?.summary ??
      `Deterministic Correct for ${input.correction.filePath}`,
    confidence: input.changeSet?.confidence ?? 0,
    riskNote:
      input.changeSet?.evidence.uncertainties?.[0] ??
      "Confidence and Evidence come from packaging/validation — not a health score.",
    files,
    validationRequirements:
      input.changeSet?.validationRequirements ?? ["typecheck", "project_validate"],
    evidence: input.changeSet?.evidence ?? {
      supportingInstances: [],
      supportingEvidence: [`Correction ${input.correction.id}`],
      confidenceFactors: [],
      uncertainties: [],
    },
    acceptHint:
      "Review this preview, then use Accept Correction on the DevRefract GitHub Check. Web never applies code.",
  };
}

export async function registerProductRoutes(
  app: FastifyInstance,
  store: AnalysisStore,
  memory: MemoryReadModel,
): Promise<void> {
  app.post<{
    Body: {
      githubInstallationId?: number;
      accountLogin?: string;
      repositories: Array<{
        githubRepoId?: number;
        ownerLogin: string;
        repoName: string;
      }>;
    };
  }>("/v1/repositories/connect", async (req, reply) => {
    const raw = req.body as unknown;
    const body =
      Buffer.isBuffer(raw)
        ? (JSON.parse(raw.toString("utf8")) as {
            githubInstallationId?: number;
            accountLogin?: string;
            repositories: Array<{
              githubRepoId?: number;
              ownerLogin: string;
              repoName: string;
            }>;
          })
        : (raw as {
            githubInstallationId?: number;
            accountLogin?: string;
            repositories: Array<{
              githubRepoId?: number;
              ownerLogin: string;
              repoName: string;
            }>;
          });
    if (!body?.repositories?.length) {
      return reply.code(400).send({ error: "repositories_required" });
    }
    const githubInstallationId = Number(body.githubInstallationId);
    if (!Number.isInteger(githubInstallationId) || githubInstallationId <= 0) {
      return reply.code(400).send({ error: "installation_required" });
    }

    const userId = ownerUserId(req);
    if (userId) {
      const role = await store.getGithubInstallationRole(
        userId,
        githubInstallationId,
      );
      if (!role) {
        return reply.code(404).send({ error: "not_found" });
      }
      if (role !== "owner") {
        return reply.code(403).send({ error: "owner_required" });
      }
    }

    const creds =
      process.env.NODE_ENV === "test" ? null : loadGithubAppCreds();
    const allowed = creds
      ? await listInstallationRepositories(creds, githubInstallationId)
      : null;
    if (creds && allowed && allowed.length === 0) {
      return reply.code(404).send({ error: "installation_has_no_repos" });
    }

    const install = await store.ensureInstallation({
      githubInstallationId,
      accountLogin: body.accountLogin ?? "local",
      accountType: "User",
    });

    const connected: Array<{
      repositoryId: string;
      ownerLogin: string;
      repoName: string;
      fullName: string;
    }> = [];

    for (const r of body.repositories) {
      const ownerLogin = r.ownerLogin.trim();
      const repoName = r.repoName.trim();
      if (!ownerLogin || !repoName) continue;
      const fromGithub = allowed?.find(
        (row) =>
          row.ownerLogin.toLowerCase() === ownerLogin.toLowerCase() &&
          row.repoName.toLowerCase() === repoName.toLowerCase(),
      );
      if (allowed && !fromGithub) continue;
      const githubRepoId =
        fromGithub?.githubRepoId ??
        r.githubRepoId ??
        stableGithubRepoId(ownerLogin, repoName);
      const repo = await store.ensureRepository({
        installationId: install.installationId,
        githubRepoId,
        ownerLogin,
        repoName,
      });
      await store.writeHistoryEvent({
        repositoryId: repo.repositoryId,
        type: "repository_connected",
        payload: {
          ownerLogin,
          repoName,
          githubRepoId,
          installationId: install.installationId,
        },
      });
      connected.push({
        repositoryId: repo.repositoryId,
        ownerLogin: repo.ownerLogin,
        repoName: repo.repoName,
        fullName: `${repo.ownerLogin}/${repo.repoName}`,
      });
    }

    if (connected.length === 0) {
      return reply.code(400).send({ error: "no_matching_repos" });
    }

    return {
      ok: true,
      installationId: install.installationId,
      githubInstallationId: install.githubInstallationId,
      repositories: connected,
      note: "Repositories are stored. Open a pull request to start a review.",
    };
  });

  app.get<{ Params: { id: string; stepId: string } }>(
    "/v1/memory/repositories/:id/plan/steps/:stepId",
    async (req, reply) => {
      if (!(await denyUnlessRepoOwned(store, req, reply, req.params.id))) {
        return;
      }
      const plan = await memory.getLatestPlan(req.params.id);
      if (!plan) return reply.code(404).send({ error: "plan_not_found" });
      const step = plan.steps.find((s) => s.id === req.params.stepId);
      if (!step) return reply.code(404).send({ error: "step_not_found" });
      return step;
    },
  );

  app.post<{ Params: { id: string; stepId: string } }>(
    "/v1/memory/repositories/:id/plan/steps/:stepId/prepare",
    async (req, reply) => {
      if (!(await denyUnlessRepoOwned(store, req, reply, req.params.id))) {
        return;
      }
      const stored = await store.getLatestPlan(req.params.id);
      if (!stored) {
        return reply.code(404).send({
          prepared: false,
          reason: "No ImprovementPlan stored for this repository.",
          repositoryId: req.params.id,
          planStepId: req.params.stepId,
        } satisfies MemoryPrepareResult);
      }

      const step = stored.plan.planSteps.find((s) => s.id === req.params.stepId);
      if (!step) {
        return reply.code(404).send({
          prepared: false,
          reason: "Plan step not found.",
          repositoryId: req.params.id,
          planStepId: req.params.stepId,
        } satisfies MemoryPrepareResult);
      }

      let correctionReady: boolean | undefined;
      let lifecycle: string | undefined;
      if (step.correctionId) {
        const c = await store.getCorrection(step.correctionId);
        correctionReady = c?.ready;
        lifecycle = c?.lifecycle;
      }

      const capability = assessPrepareCapability({
        step,
        correctionReady,
        correctionLifecycle: lifecycle,
      });

      if (!capability.canPrepare || !step.correctionId) {
        return {
          prepared: false,
          reason:
            capability.cannotPrepareReason ??
            "Refract can explain this improvement but cannot safely apply it yet.",
          repositoryId: req.params.id,
          planStepId: step.id,
        } satisfies MemoryPrepareResult;
      }

      const correction = await store.getCorrection(step.correctionId);
      if (!correction || !correction.ready) {
        return {
          prepared: false,
          reason:
            "Correction is no longer ready — re-run analysis on the pull request.",
          repositoryId: req.params.id,
          planStepId: step.id,
        } satisfies MemoryPrepareResult;
      }

      const changeSet = correction.changeSetId
        ? await store.getStoredChangeSet(correction.changeSetId)
        : null;

      await store.setPreparedCorrection(
        correction.pullRequestId,
        correction.id,
      );
      await store.writeHistoryEvent({
        repositoryId: req.params.id,
        pullRequestId: correction.pullRequestId,
        type: "plan_step_prepared",
        payload: {
          planStepId: step.id,
          correctionId: correction.id,
          changeSetId: correction.changeSetId ?? null,
          title: step.title,
        },
      });

      const preview = previewFromCorrection({
        correction,
        changeSet,
      });

      return {
        prepared: true,
        repositoryId: req.params.id,
        planStepId: step.id,
        pullRequestId: correction.pullRequestId,
        preview,
      } satisfies MemoryPrepareResult;
    },
  );

  app.get<{ Params: { id: string; changeSetId: string } }>(
    "/v1/memory/repositories/:id/change-sets/:changeSetId",
    async (req, reply) => {
      if (!(await denyUnlessRepoOwned(store, req, reply, req.params.id))) {
        return;
      }
      const cs = await store.getStoredChangeSet(req.params.changeSetId);
      if (!cs) return reply.code(404).send({ error: "not_found" });
      const correctionId = cs.correctionId;
      if (!correctionId) {
        return previewFromCorrection({
          correction: {
            id: "unknown",
            filePath: cs.affectedFiles[0] ?? "unknown",
            changeSetId: cs.id,
            files: cs.operations.map((o) => ({
              path: o.path,
              kind: o.kind,
            })),
          },
          changeSet: cs,
        });
      }
      const correction = await store.getCorrection(correctionId);
      return previewFromCorrection({
        correction: correction ?? {
          id: correctionId,
          filePath: cs.affectedFiles[0] ?? "unknown",
          changeSetId: cs.id,
          files: cs.operations.map((o) => ({ path: o.path, kind: o.kind })),
        },
        changeSet: cs,
      });
    },
  );

  app.get<{ Params: { id: string } }>(
    "/v1/memory/repositories/:id/events",
    async (req, reply) => {
      if (!(await denyUnlessRepoOwned(store, req, reply, req.params.id))) {
        return;
      }
      const repo = await store.getRepository(req.params.id);
      if (!repo) return reply.code(404).send({ error: "not_found" });
      const rows = await store.listHistoryEvents(req.params.id, 80);
      const events: MemoryRepositoryEvent[] = rows.map((r) => ({
        id: r.id,
        repositoryId: r.repositoryId,
        pullRequestId: r.pullRequestId,
        type: r.type,
        createdAt: r.createdAt,
        summary: eventSummary(r.type, r.payload),
        payload: r.payload,
      }));
      return { repositoryId: req.params.id, events };
    },
  );

  app.patch<{
    Params: { id: string };
    Body: { posture?: Posture; installState?: InstallState };
  }>("/v1/memory/repositories/:id/settings", async (req, reply) => {
    if (!(await denyUnlessRepoOwned(store, req, reply, req.params.id))) {
      return;
    }
    if (!(await denyUnlessRepoOwnerRole(store, req, reply, req.params.id))) {
      return;
    }
    const raw = req.body as unknown;
    const body =
      Buffer.isBuffer(raw)
        ? (JSON.parse(raw.toString("utf8")) as {
            posture?: Posture;
            installState?: InstallState;
          })
        : ((raw ?? {}) as { posture?: Posture; installState?: InstallState });

    const postures: Posture[] = ["relaxed", "balanced", "strict"];
    const states: InstallState[] = ["installed", "enforced"];
    if (body.posture && !postures.includes(body.posture)) {
      return reply.code(400).send({ error: "invalid_posture" });
    }
    if (body.installState && !states.includes(body.installState)) {
      return reply.code(400).send({ error: "invalid_install_state" });
    }
    if (!body.posture && !body.installState) {
      return reply.code(400).send({ error: "patch_required" });
    }

    const patch = {
      posture: body.posture,
      installState: body.installState,
    };

    const stored = await store.updateRepositorySettings(req.params.id, patch);
    if (stored) {
      const [attention, openPrCount] = await Promise.all([
        store.getRepositoryAttention(stored.id),
        store.countPullRequests(stored.id),
      ]);
      const repository = {
        id: stored.id,
        ownerLogin: stored.ownerLogin,
        name: stored.repoName,
        installState: stored.installState,
        posture: stored.posture,
        attention,
        openPrCount,
      };
      await store
        .writeHistoryEvent({
          repositoryId: req.params.id,
          type: "repository_settings_updated",
          payload: {
            posture: repository.posture,
            installState: repository.installState,
          },
        })
        .catch(() => undefined);
      return { ok: true, repository };
    }

    const fixture = updateFixtureRepositorySettings(req.params.id, patch);
    if (!fixture) {
      return reply.code(404).send({ error: "repository_not_found" });
    }

    return { ok: true, repository: fixture };
  });

  // Keep memory plan enrichment available for tests
  void toMemoryImprovementPlan;
}
