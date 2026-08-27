import type { AnalysisStore } from "@devrefract/database";
import type { RollbackCorrectionJobPayload } from "@devrefract/shared";
import type { GithubPublisher } from "./processAnalysisJob.js";

/**
 * Restore previous content via bot commit after failed validation.
 * Modify/delete ops restore previousContent; create ops are deleted (sha: null).
 */
export async function processRollbackCorrectionJob(
  payload: RollbackCorrectionJobPayload,
  deps: {
    store: AnalysisStore;
    github: GithubPublisher;
  },
): Promise<{ rolledBack: boolean; commitSha?: string; error?: string }> {
  const { store, github } = deps;
  const correction = await store.getCorrection(payload.correctionId);

  if (!correction) {
    return { rolledBack: false, error: "correction_missing" };
  }

  const restoreFiles: Array<{
    path: string;
    content?: string;
    kind?: "create" | "modify" | "delete";
  }> = [];

  if (correction.files && correction.files.length > 0) {
    for (const f of correction.files) {
      if (f.kind === "create") {
        restoreFiles.push({ path: f.path, content: "", kind: "delete" });
        continue;
      }
      if (f.previousContent !== undefined) {
        restoreFiles.push({
          path: f.path,
          content: f.previousContent,
          kind: f.kind === "delete" ? "create" : "modify",
        });
      }
    }
  } else if (
    correction.previousFileContent !== undefined &&
    correction.previousFileContent !== null
  ) {
    restoreFiles.push({
      path: correction.filePath,
      content: correction.previousFileContent,
      kind: "modify",
    });
  }

  if (restoreFiles.length === 0) {
    await store.updateCorrectionLifecycle(payload.correctionId, "failed");
    await store.writeHistoryEvent({
      repositoryId: payload.repositoryId,
      pullRequestId: payload.pullRequestId,
      type: "correction_rollback_failed",
      payload: {
        correctionId: payload.correctionId,
        reason: "missing_previous_file_content",
        applyCommitSha: payload.applyCommitSha,
        validationReason: payload.reason,
      },
    });
    return { rolledBack: false, error: "no_previous_content" };
  }

  if (!github.createBotCommit) {
    return { rolledBack: false, error: "no_bot_commit" };
  }

  try {
    const result = await github.createBotCommit({
      owner: payload.ownerLogin,
      repo: payload.repoName,
      branch: payload.headRef,
      baseSha: payload.applyCommitSha,
      files: restoreFiles,
      filePath: restoreFiles[0]!.path,
      newContent: restoreFiles[0]!.content,
      message: `refract: rollback correction after validation failure\n\nReason: ${payload.reason}\n\nRestored: ${restoreFiles.map((f) => f.path).join(", ")}\n\nSigned-off-by: DevRefract <bot@devrefract.dev>`,
    });

    await store.updateCorrectionLifecycle(payload.correctionId, "failed");
    await store.writeHistoryEvent({
      repositoryId: payload.repositoryId,
      pullRequestId: payload.pullRequestId,
      type: "correction_rolled_back",
      payload: {
        correctionId: payload.correctionId,
        commitSha: result.commitSha,
        applyCommitSha: payload.applyCommitSha,
        restoredPaths: restoreFiles.map((f) => f.path),
        deletedCreates: restoreFiles
          .filter((f) => f.kind === "delete")
          .map((f) => f.path),
        whatRestored: restoreFiles.map((f) => f.path).join(", "),
        whyFailed: payload.reason,
        reason: payload.reason,
        rollback: "SUCCESS",
        changeSetId: correction.changeSetId,
      },
    });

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

    return { rolledBack: true, commitSha: result.commitSha };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await store.updateCorrectionLifecycle(payload.correctionId, "failed");
    await store.writeHistoryEvent({
      repositoryId: payload.repositoryId,
      pullRequestId: payload.pullRequestId,
      type: "correction_rollback_failed",
      payload: {
        correctionId: payload.correctionId,
        applyCommitSha: payload.applyCommitSha,
        whyFailed: payload.reason,
        error: message,
        rollback: "FAILED",
      },
    });
    return { rolledBack: false, error: message };
  }
}
