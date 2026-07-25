import type { AnalysisStore } from "@devrefract/database";
import type { ApplyCorrectionJobPayload } from "@devrefract/shared";
import type { FileMap, MutationLifecycleResult, ValidationRecord } from "@devrefract/engine";
import { applyCorrectionWithValidation } from "@devrefract/engine";
import type { GithubPublisher } from "./processAnalysisJob.js";

function summarizeValidation(v: ValidationRecord) {
  return {
    verdict: v.verdict,
    summary: v.summary,
    confidenceBefore: v.confidenceBefore,
    confidenceAfter: v.confidenceAfter,
    deliveryConfidence: v.confidenceAfter,
    scope: v.scope,
    steps: v.steps.map((s) => ({
      type: s.type,
      command: s.command,
      result: s.result,
      grade: s.grade,
      confidenceImpact: s.confidenceImpact,
      note: s.note,
      stdoutPreview: s.stdout?.slice(0, 500),
      stderrPreview: s.stderr?.slice(0, 500),
    })),
  };
}

/**
 * Accept path (Phase B complete):
 * Load FileMap (required) → bot commit → project validate →
 * PASS: verified | WARN: revalidating | FAIL: enqueue rollback_correction
 */
export async function processApplyCorrectionJob(
  payload: ApplyCorrectionJobPayload,
  deps: {
    store: AnalysisStore;
    github: GithubPublisher;
    /** Required HEAD FileMap — fail closed if missing/empty */
    files: FileMap;
    skipScripts?: boolean;
  },
): Promise<{
  applied: boolean;
  commitSha?: string;
  error?: string;
  lifecycle?: string;
  validation?: MutationLifecycleResult["validation"];
  deliveryConfidence?: number;
  rollbackQueued?: boolean;
}> {
  const { store, github } = deps;
  const correction = await store.getCorrection(payload.correctionId);

  if (!correction || !correction.ready || correction.lifecycle !== "available") {
    await store.recordDecision({
      pullRequestId: payload.pullRequestId,
      type: "accept",
      correctionId: payload.correctionId,
      instanceId: payload.instanceId,
      commitSha: payload.commitSha,
      result: "failed",
      errorNote: "Correction not ready for Accept",
    });
    return { applied: false, error: "not_ready" };
  }

  if (correction.commitSha !== payload.commitSha) {
    await store.recordDecision({
      pullRequestId: payload.pullRequestId,
      type: "accept",
      correctionId: payload.correctionId,
      instanceId: payload.instanceId,
      commitSha: payload.commitSha,
      result: "failed",
      errorNote: "Stale HEAD — Correction invalidated",
    });
    return { applied: false, error: "stale_sha" };
  }

  if (!github.createBotCommit) {
    await store.recordDecision({
      pullRequestId: payload.pullRequestId,
      type: "accept",
      correctionId: payload.correctionId,
      instanceId: payload.instanceId,
      commitSha: payload.commitSha,
      result: "failed",
      errorNote: "Bot commit unavailable",
    });
    return { applied: false, error: "no_bot_commit" };
  }

  const fileCount = Object.keys(deps.files).length;
  if (fileCount === 0) {
    await store.recordDecision({
      pullRequestId: payload.pullRequestId,
      type: "accept",
      correctionId: payload.correctionId,
      instanceId: payload.instanceId,
      commitSha: payload.commitSha,
      result: "failed",
      errorNote: "FileMap empty — cannot validate; fail closed",
    });
    await store.writeHistoryEvent({
      repositoryId: payload.repositoryId,
      pullRequestId: payload.pullRequestId,
      type: "correction_validation_skipped",
      payload: {
        correctionId: payload.correctionId,
        reason: "empty_filemap",
      },
    });
    return { applied: false, error: "empty_filemap" };
  }

  const previousContent =
    correction.previousFileContent ?? deps.files[correction.filePath] ?? "";
  const engineConfidence = 88;

  await store.updateCorrectionLifecycle(payload.correctionId, "applying");
  await store.writeHistoryEvent({
    repositoryId: payload.repositoryId,
    pullRequestId: payload.pullRequestId,
    type: "correction_mutation_snapshot",
    payload: {
      correctionId: payload.correctionId,
      filePath: correction.filePath,
      files: (correction.files ?? []).map((f) => f.path),
      changeSetId: correction.changeSetId,
      engineConfidence,
      previousContentBytes: previousContent.length,
      note: "Snapshot retained via previousFileContent / files[] for rollback",
    },
  });

  const commitFiles =
    correction.files && correction.files.length > 0
      ? correction.files
          .filter((f) => f.kind !== "delete")
          .map((f) => ({ path: f.path, content: f.newContent }))
      : [
          {
            path: correction.filePath,
            content: correction.newFileContent,
          },
        ];

  try {
    const result = await github.createBotCommit({
      owner: payload.ownerLogin,
      repo: payload.repoName,
      branch: payload.headRef,
      baseSha: payload.commitSha,
      files: commitFiles,
      filePath: commitFiles[0]?.path,
      newContent: commitFiles[0]?.content,
      message: `refract: apply correction${correction.changeSetId ? " (multi-file ChangeSet)" : ""}\n\nSigned-off-by: DevRefract <bot@devrefract.dev>`,
    });

    await store.updateCorrectionLifecycle(payload.correctionId, "revalidating");
    await store.updateInstanceStatus(payload.instanceId, "accepted");

    const mutation = applyCorrectionWithValidation({
      files: deps.files,
      correction: {
        id: correction.id,
        instanceId: correction.instanceId,
        analysisRunId: correction.analysisRunId,
        pullRequestId: correction.pullRequestId,
        ready: correction.ready,
        lifecycle: "available",
        patchUnified: correction.patchUnified,
        newFileContent: correction.newFileContent,
        previousFileContent: previousContent,
        filePath: correction.filePath,
        files: correction.files,
        changeSetId: correction.changeSetId,
        commitSha: correction.commitSha,
        evidence: [],
        confidence: engineConfidence,
      },
      context: {
        analysisRunId: correction.analysisRunId,
        repositoryId: payload.repositoryId,
        pullRequestId: payload.pullRequestId,
        commitSha: result.commitSha,
        skipSandboxValidation: true,
      },
      skipScripts: deps.skipScripts,
    });

    const validationSummary = summarizeValidation(mutation.validation);
    const deliveryConfidence = mutation.validation.confidenceAfter;

    if (mutation.validation.verdict === "fail") {
      await store.writeHistoryEvent({
        repositoryId: payload.repositoryId,
        pullRequestId: payload.pullRequestId,
        type: "correction_validation_failed",
        payload: {
          correctionId: payload.correctionId,
          applyCommitSha: result.commitSha,
          filePath: correction.filePath,
          whatChanged: `Applied ${correction.filePath} at ${result.commitSha}`,
          engineConfidence,
          deliveryConfidence,
          validation: validationSummary,
          next: "enqueue_rollback_correction",
        },
      });

      await store.enqueueJob({
        type: "rollback_correction",
        repositoryId: payload.repositoryId,
        pullRequestId: payload.pullRequestId,
        commitSha: payload.commitSha,
        githubPrNumber: payload.githubPrNumber,
        installationId: payload.installationId,
        githubInstallationId: payload.githubInstallationId,
        ownerLogin: payload.ownerLogin,
        repoName: payload.repoName,
        correctionId: payload.correctionId,
        instanceId: payload.instanceId,
        headRef: payload.headRef,
        applyCommitSha: result.commitSha,
        reason: mutation.validation.summary,
      });

      await store.recordDecision({
        pullRequestId: payload.pullRequestId,
        type: "accept",
        correctionId: payload.correctionId,
        instanceId: payload.instanceId,
        commitSha: result.commitSha,
        result: "failed",
        errorNote: `Validation failed — rollback queued: ${mutation.validation.summary}`,
      });

      return {
        applied: true,
        commitSha: result.commitSha,
        lifecycle: "failed",
        validation: mutation.validation,
        deliveryConfidence,
        rollbackQueued: true,
        error: "validation_failed_rollback_queued",
      };
    }

    const nextLifecycle =
      mutation.validation.verdict === "pass" ? "verified" : "revalidating";

    await store.updateCorrectionLifecycle(payload.correctionId, nextLifecycle);
    await store.recordDecision({
      pullRequestId: payload.pullRequestId,
      type: "accept",
      correctionId: payload.correctionId,
      instanceId: payload.instanceId,
      commitSha: result.commitSha,
      result: "succeeded",
    });
    await store.writeHistoryEvent({
      repositoryId: payload.repositoryId,
      pullRequestId: payload.pullRequestId,
      type:
        nextLifecycle === "verified"
          ? "correction_verified"
          : "correction_accepted_partial_validation",
      payload: {
        correctionId: payload.correctionId,
        commitSha: result.commitSha,
        lifecycle: nextLifecycle,
        filePath: correction.filePath,
        engineConfidence,
        deliveryConfidence,
        validation: validationSummary,
        note:
          nextLifecycle === "verified"
            ? "Project validation passed — delivery confidence updated"
            : "Partial/unknown tooling — not claiming full verified delivery",
      },
    });
    if (nextLifecycle === "verified") {
      await store.writeHistoryEvent({
        repositoryId: payload.repositoryId,
        pullRequestId: payload.pullRequestId,
        type: "improvement_completed",
        payload: {
          correctionId: payload.correctionId,
          changeSetId: correction.changeSetId ?? null,
          commitSha: result.commitSha,
          filePath: correction.filePath,
        },
      });
    }

    await store.enqueueJob({
      type: "revalidate_pull_request",
      repositoryId: payload.repositoryId,
      pullRequestId: payload.pullRequestId,
      commitSha: result.commitSha,
      githubPrNumber: payload.githubPrNumber,
      installationId: payload.installationId,
      githubInstallationId: payload.githubInstallationId,
      ownerLogin: payload.ownerLogin,
      repoName: payload.repoName,
    });

    return {
      applied: true,
      commitSha: result.commitSha,
      lifecycle: nextLifecycle,
      validation: mutation.validation,
      deliveryConfidence,
      rollbackQueued: false,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await store.updateCorrectionLifecycle(payload.correctionId, "failed");
    await store.recordDecision({
      pullRequestId: payload.pullRequestId,
      type: "accept",
      correctionId: payload.correctionId,
      instanceId: payload.instanceId,
      commitSha: payload.commitSha,
      result: "failed",
      errorNote: message,
    });
    return { applied: false, error: message };
  }
}
