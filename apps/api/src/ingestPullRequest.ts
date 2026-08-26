import type { AnalysisStore } from "@devrefract/database";
import type { AnalysisJobPayload } from "@devrefract/shared";

export interface PullRequestWebhookPayload {
  action: string;
  number: number;
  pull_request: {
    number: number;
    draft?: boolean;
    merged?: boolean;
    merge_commit_sha?: string | null;
    head: { sha: string; ref: string };
    base: { sha: string; ref: string };
  };
  repository: {
    id: number;
    name: string;
    owner: { login: string };
  };
  installation?: { id: number; account?: { login?: string; type?: string } };
}

export async function ingestPullRequestWebhook(
  store: AnalysisStore,
  event: PullRequestWebhookPayload,
  deliveryId: string,
): Promise<{ enqueued: boolean; jobId?: string; reason?: string }> {
  const action = event.action;

  if (!event.installation?.id) {
    return { enqueued: false, reason: "missing_installation" };
  }

  const fresh = await store.tryRecordDelivery(deliveryId, "pull_request");
  if (!fresh) {
    return { enqueued: false, reason: "duplicate_delivery" };
  }

  const install = await store.ensureInstallation({
    githubInstallationId: event.installation.id,
    accountLogin: event.installation.account?.login,
    accountType: event.installation.account?.type,
  });

  const repo = await store.ensureRepository({
    installationId: install.installationId,
    githubRepoId: event.repository.id,
    ownerLogin: event.repository.owner.login,
    repoName: event.repository.name,
  });

  const pr = await store.ensurePullRequest({
    repositoryId: repo.repositoryId,
    githubPrNumber: event.pull_request.number,
    headSha: event.pull_request.head.sha,
    baseSha: event.pull_request.base.sha,
    isDraft: event.pull_request.draft ?? false,
  });

  if (
    action === "closed" &&
    event.pull_request.merged &&
    event.pull_request.merge_commit_sha
  ) {
    const jobId = await store.enqueueJob({
      type: "attribute_outcomes",
      repositoryId: repo.repositoryId,
      pullRequestId: pr.pullRequestId,
      mergeCommitSha: event.pull_request.merge_commit_sha,
      mergedAt: new Date().toISOString(),
    });
    return { enqueued: true, jobId };
  }

  if (action !== "opened" && action !== "synchronize" && action !== "reopened") {
    return { enqueued: false, reason: `ignored_action:${action}` };
  }

  const commitSha = event.pull_request.head.sha;
  const already = await store.hasOpenAnalysisJob(pr.pullRequestId, commitSha);
  if (already) {
    return { enqueued: false, reason: "duplicate_head_job" };
  }

  const payload: AnalysisJobPayload = {
    type: "analyze_pull_request",
    repositoryId: repo.repositoryId,
    pullRequestId: pr.pullRequestId,
    commitSha,
    baseSha: event.pull_request.base.sha,
    githubPrNumber: pr.githubPrNumber,
    installationId: install.installationId,
    githubInstallationId: install.githubInstallationId,
    ownerLogin: repo.ownerLogin,
    repoName: repo.repoName,
  };

  const jobId = await store.enqueueJob(payload);
  return { enqueued: true, jobId };
}

export interface CheckRunActionPayload {
  action: string;
  check_run: {
    id: number;
    head_sha: string;
    pull_requests?: Array<{
      number: number;
      head: { ref: string; sha: string };
      base: { ref: string };
    }>;
  };
  requested_action?: { identifier: string };
  repository: {
    id: number;
    name: string;
    owner: { login: string };
  };
  installation?: { id: number };
  sender?: { login?: string };
}

/**
 * Check Run requested_action → Accept / Dismiss (no Web required).
 */
export async function ingestCheckRunAction(
  store: AnalysisStore,
  event: CheckRunActionPayload,
  deliveryId: string,
): Promise<{ enqueued: boolean; jobId?: string; reason?: string }> {
  if (event.action !== "requested_action" || !event.requested_action) {
    return { enqueued: false, reason: "ignored_check_action" };
  }

  const fresh = await store.tryRecordDelivery(deliveryId, "check_run");
  if (!fresh) return { enqueued: false, reason: "duplicate_delivery" };

  if (!event.installation?.id) {
    return { enqueued: false, reason: "missing_installation" };
  }

  const prMeta = event.check_run.pull_requests?.[0];
  if (!prMeta) return { enqueued: false, reason: "no_pull_request" };

  const install = await store.ensureInstallation({
    githubInstallationId: event.installation.id,
  });
  const repo = await store.ensureRepository({
    installationId: install.installationId,
    githubRepoId: event.repository.id,
    ownerLogin: event.repository.owner.login,
    repoName: event.repository.name,
  });
  const pr = await store.ensurePullRequest({
    repositoryId: repo.repositoryId,
    githubPrNumber: prMeta.number,
    headSha: event.check_run.head_sha,
  });

  const identifier = event.requested_action.identifier;

  if (identifier === "dismiss") {
    const open = await store.listOpenInstances(pr.pullRequestId);
    for (const inst of open) {
      await store.updateInstanceStatus(inst.id, "dismissed");
      await store.recordDecision({
        pullRequestId: pr.pullRequestId,
        type: "dismiss",
        instanceId: inst.id,
        commitSha: event.check_run.head_sha,
        result: "succeeded",
        actor: event.sender?.login,
      });
    }
    const jobId = await store.enqueueJob({
      type: "revalidate_pull_request",
      repositoryId: repo.repositoryId,
      pullRequestId: pr.pullRequestId,
      commitSha: event.check_run.head_sha,
      githubPrNumber: pr.githubPrNumber,
      installationId: install.installationId,
      githubInstallationId: install.githubInstallationId,
      ownerLogin: repo.ownerLogin,
      repoName: repo.repoName,
    });
    return { enqueued: true, jobId };
  }

  if (identifier === "accept_correction" || identifier === "accept_restructure") {
    const correction = await store.getReadyCorrectionForPr(
      pr.pullRequestId,
      event.check_run.head_sha,
    );
    if (!correction) {
      await store.recordDecision({
        pullRequestId: pr.pullRequestId,
        type: "accept",
        commitSha: event.check_run.head_sha,
        result: "failed",
        actor: event.sender?.login,
        errorNote: "No ready Correction (Advise has no Accept path)",
      });
      return { enqueued: false, reason: "no_ready_correction" };
    }

    // Prefer prepared Correction from plan-step prepare when still ready
    const preparedId = await store.getPreparedCorrectionId(pr.pullRequestId);
    let chosen = correction;
    if (preparedId) {
      const prepared = await store.getCorrection(preparedId);
      if (
        prepared &&
        prepared.ready &&
        prepared.lifecycle === "available" &&
        prepared.pullRequestId === pr.pullRequestId &&
        prepared.commitSha === event.check_run.head_sha
      ) {
        chosen = prepared;
      }
    }

    await store.writeHistoryEvent({
      repositoryId: repo.repositoryId,
      pullRequestId: pr.pullRequestId,
      type: "change_approved",
      payload: {
        correctionId: chosen.id,
        prepared: preparedId === chosen.id,
        actor: event.sender?.login ?? null,
      },
    });

    const jobId = await store.enqueueJob({
      type: "apply_correction",
      repositoryId: repo.repositoryId,
      pullRequestId: pr.pullRequestId,
      commitSha: event.check_run.head_sha,
      githubPrNumber: pr.githubPrNumber,
      installationId: install.installationId,
      githubInstallationId: install.githubInstallationId,
      ownerLogin: repo.ownerLogin,
      repoName: repo.repoName,
      correctionId: chosen.id,
      instanceId: chosen.instanceId,
      headRef: prMeta.head.ref,
    });
    await store.clearPreparedCorrection(pr.pullRequestId);
    return { enqueued: true, jobId };
  }

  return { enqueued: false, reason: `unknown_identifier:${identifier}` };
}
