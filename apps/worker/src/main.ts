import { ENGINE_VERSION } from "@devrefract/engine";
import { createConfiguredAnalysisStore, type AnalysisStore } from "@devrefract/database";
import {
  createBotCommit,
  createInstallationOctokit,
  loadFileMapFromDirectory,
  loadFileMapFromGitHub,
  replyToIssueComment,
  upsertCheckRun,
  upsertPrSummaryComment,
  type GitHubAppCredentials,
} from "@devrefract/github";
import type { AnalysisJobPayload, ApplyCorrectionJobPayload } from "@devrefract/shared";
import {
  processAnalysisJob,
  type GithubPublisher,
} from "./processAnalysisJob.js";
import { processApplyCorrectionJob } from "./processApplyCorrection.js";
import { processAttributeOutcomes } from "./processAttributeOutcomes.js";

const workerId = `worker_${process.pid}`;

function assertProductionWorkerRuntime(): void {
  if (process.env.NODE_ENV !== "production") return;
  if (process.env.DEVREFRACT_GITHUB_MODE === "recording") {
    throw new Error(
      "DEVREFRACT_GITHUB_MODE=recording is forbidden when NODE_ENV=production",
    );
  }
  if (!process.env.GITHUB_APP_ID || !process.env.GITHUB_APP_PRIVATE_KEY) {
    throw new Error(
      "GITHUB_APP_ID and GITHUB_APP_PRIVATE_KEY are required when NODE_ENV=production",
    );
  }
}

assertProductionWorkerRuntime();

type FileLoadPayload = {
  ownerLogin: string;
  repoName: string;
  commitSha: string;
  githubInstallationId: number;
  baseSha?: string;
};

function createStore(): AnalysisStore {
  return createConfiguredAnalysisStore();
}

function createRecordingPublisher(): GithubPublisher {
  let checkSeq = 1;
  let commentSeq = 1;
  let commitSeq = 1;
  return {
    async upsertCheck(input) {
      const id = input.checkRunId ?? checkSeq++;
      console.log(
        JSON.stringify({ publish: "check", id, title: input.copy.title }),
      );
      return { checkRunId: id };
    },
    async upsertComment(input) {
      const id = input.commentId ?? commentSeq++;
      console.log(
        JSON.stringify({
          publish: "comment",
          id,
          preview: input.body.slice(0, 80),
        }),
      );
      return { commentId: id };
    },
    async replyToComment(input) {
      const id = commentSeq++;
      console.log(
        JSON.stringify({
          publish: "summon_reply",
          id,
          inReplyTo: input.inReplyToCommentId,
          preview: input.body.slice(0, 80),
        }),
      );
      return { commentId: id };
    },
    async createBotCommit(input) {
      const sha = `botsha_${commitSeq++}`;
      console.log(
        JSON.stringify({
          publish: "bot_commit",
          sha,
          file: input.filePath,
          message: input.message.split("\n")[0],
        }),
      );
      return { commitSha: sha, applied: true };
    },
  };
}

function loadGithubCreds(): GitHubAppCredentials {
  return {
    appId: process.env.GITHUB_APP_ID ?? "",
    privateKey: process.env.GITHUB_APP_PRIVATE_KEY ?? "",
    clientId: process.env.GITHUB_CLIENT_ID || undefined,
    clientSecret: process.env.GITHUB_CLIENT_SECRET || undefined,
  };
}

function createBoundGithubPublisher(
  githubInstallationId: number,
): GithubPublisher {
  if (process.env.DEVREFRACT_GITHUB_MODE === "recording") {
    return createRecordingPublisher();
  }

  const creds = loadGithubCreds();
  if (!creds.appId || !creds.privateKey) {
    throw new Error(
      "GITHUB_APP_ID and GITHUB_APP_PRIVATE_KEY required (or DEVREFRACT_GITHUB_MODE=recording)",
    );
  }

  const octokit = createInstallationOctokit(creds, githubInstallationId);

  return {
    async upsertCheck(input) {
      return upsertCheckRun(octokit, input);
    },
    async upsertComment(input) {
      return upsertPrSummaryComment(octokit, input);
    },
    async replyToComment(input) {
      return replyToIssueComment(octokit, input);
    },
    async createBotCommit(input) {
      return createBotCommit(octokit, input);
    },
  };
}

async function loadFilesForPayload(payload: FileLoadPayload) {
  const localRoot = process.env.DEVREFRACT_LOCAL_FILES;
  if (localRoot) {
    return loadFileMapFromDirectory(localRoot);
  }

  if (process.env.DEVREFRACT_GITHUB_MODE === "recording") {
    const fixture =
      process.env.DEVREFRACT_FIXTURE_FILES ??
      new URL("../../../packages/engine/fixtures/positive", import.meta.url)
        .pathname;
    return loadFileMapFromDirectory(fixture);
  }

  const creds = loadGithubCreds();
  const octokit = createInstallationOctokit(
    creds,
    payload.githubInstallationId,
  );
  return loadFileMapFromGitHub(
    octokit,
    payload.ownerLogin,
    payload.repoName,
    payload.commitSha,
    { baseSha: payload.baseSha },
  );
}

async function loadFilesForJob(payload: AnalysisJobPayload) {
  return loadFilesForPayload(payload);
}

async function loadFilesForApply(payload: ApplyCorrectionJobPayload) {
  return loadFilesForPayload(payload);
}

async function tick(store: AnalysisStore) {
  const job = await store.claimJob(workerId);
  if (!job) return false;

  try {
    if (
      job.payload.type === "analyze_pull_request" ||
      job.payload.type === "revalidate_pull_request"
    ) {
      const result = await processAnalysisJob(job.payload, {
        store,
        loadFiles: loadFilesForJob,
        github: createBoundGithubPublisher(job.payload.githubInstallationId),
      });
      await store.completeJob(job.id, "succeeded");
      console.log(
        JSON.stringify({
          service: "devrefract-worker",
          jobId: job.id,
          type: job.payload.type,
          verdict: result.verdictState,
          instances: result.instanceCount,
          readyCorrections: result.readyCorrectionCount,
        }),
      );
    } else if (job.payload.type === "apply_correction") {
      let files;
      try {
        files = await loadFilesForApply(job.payload);
      } catch (loadErr) {
        const message =
          loadErr instanceof Error ? loadErr.message : String(loadErr);
        await store.completeJob(job.id, "failed", `filemap_load_failed: ${message}`);
        console.error(
          JSON.stringify({
            service: "devrefract-worker",
            jobId: job.id,
            type: "apply_correction",
            error: "filemap_load_failed",
            message,
          }),
        );
        return true;
      }

      const result = await processApplyCorrectionJob(job.payload, {
        store,
        github: createBoundGithubPublisher(job.payload.githubInstallationId),
        files,
      });
      // Applied with rollback queued still "succeeded" as job work completed
      const jobOk =
        result.applied ||
        result.error === "validation_failed_rollback_queued";
      await store.completeJob(
        job.id,
        jobOk ? "succeeded" : "failed",
        result.error,
      );
      console.log(
        JSON.stringify({
          service: "devrefract-worker",
          jobId: job.id,
          type: "apply_correction",
          applied: result.applied,
          commitSha: result.commitSha,
          lifecycle: result.lifecycle,
          deliveryConfidence: result.deliveryConfidence,
          rollbackQueued: result.rollbackQueued,
          error: result.error,
        }),
      );
    } else if (job.payload.type === "rollback_correction") {
      const { processRollbackCorrectionJob } = await import(
        "./processRollbackCorrection.js"
      );
      const result = await processRollbackCorrectionJob(job.payload, {
        store,
        github: createBoundGithubPublisher(job.payload.githubInstallationId),
      });
      await store.completeJob(
        job.id,
        result.rolledBack ? "succeeded" : "failed",
        result.error,
      );
      console.log(
        JSON.stringify({
          service: "devrefract-worker",
          jobId: job.id,
          type: "rollback_correction",
          rolledBack: result.rolledBack,
          commitSha: result.commitSha,
          error: result.error,
        }),
      );
    } else if (job.payload.type === "attribute_outcomes") {
      const result = await processAttributeOutcomes(job.payload, store);
      await store.completeJob(job.id, "succeeded");
      console.log(
        JSON.stringify({
          service: "devrefract-worker",
          jobId: job.id,
          type: "attribute_outcomes",
          written: result.written,
        }),
      );
    } else {
      await store.completeJob(job.id, "succeeded");
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const outcome = await store.failOrRetryJob(job.id, job.attempts, message);
    console.error(
      JSON.stringify({
        jobId: job.id,
        error: message,
        outcome,
        attempts: job.attempts,
      }),
    );
  }
  return true;
}

const store = createStore();
const pollMs = Number(process.env.WORKER_POLL_MS ?? 2000);

console.log(
  JSON.stringify({
    service: "devrefract-worker",
    phase: 5,
    engineVersion: ENGINE_VERSION,
    workerId,
    store: process.env.DEVREFRACT_STORE ?? "supabase",
    githubMode: process.env.DEVREFRACT_GITHUB_MODE ?? "live",
  }),
);

for (;;) {
  const worked = await tick(store);
  if (!worked) {
    await new Promise((r) => setTimeout(r, pollMs));
  }
}
