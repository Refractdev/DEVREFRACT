import type { AnalysisStore } from "@devrefract/database";
import type { AnalysisJobPayload } from "@devrefract/shared";

export interface IssueCommentWebhookPayload {
  action: string;
  comment: {
    id: number;
    body?: string | null;
    user?: { login?: string; type?: string } | null;
  };
  issue: {
    number: number;
    pull_request?: { url?: string } | null;
  };
  repository: {
    id: number;
    name: string;
    owner: { login: string };
  };
  installation?: { id: number; account?: { login?: string; type?: string } };
}

/** Match `/refract` optionally followed by a future subcommand token */
export const REFRACT_SUMMON_RE = /^\/refract(?:\s+(\S+))?\s*$/i;

export function parseRefractSummon(
  body: string | null | undefined,
): { matched: boolean; subcommand?: string } {
  if (!body) return { matched: false };
  const trimmed = body.trim();
  const m = REFRACT_SUMMON_RE.exec(trimmed);
  if (!m) return { matched: false };
  return { matched: true, subcommand: m[1]?.toLowerCase() };
}

/**
 * Reviewer Summons: `/refract` on a PR comment → enqueue analysis + reply.
 * Subcommands (architecture|debt|explain|boundaries) are accepted but ignored in v1.
 */
export async function ingestIssueCommentWebhook(
  store: AnalysisStore,
  event: IssueCommentWebhookPayload,
  deliveryId: string,
): Promise<{
  enqueued: boolean;
  jobId?: string;
  reason?: string;
  replyToCommentId?: number;
}> {
  if (event.action !== "created") {
    return { enqueued: false, reason: `ignored_action:${event.action}` };
  }

  if (!event.issue.pull_request) {
    return { enqueued: false, reason: "not_a_pull_request" };
  }

  const userType = event.comment.user?.type?.toLowerCase();
  if (userType === "bot") {
    return { enqueued: false, reason: "ignore_bot_comment" };
  }

  const summon = parseRefractSummon(event.comment.body);
  if (!summon.matched) {
    return { enqueued: false, reason: "not_refract_summon" };
  }

  if (!event.installation?.id) {
    return { enqueued: false, reason: "missing_installation" };
  }

  const fresh = await store.tryRecordDelivery(deliveryId, "issue_comment");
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

  const pr = await store.findPullRequestByNumber(
    repo.repositoryId,
    event.issue.number,
  );
  if (!pr || !pr.headSha) {
    return {
      enqueued: false,
      reason: "pull_request_unknown",
      replyToCommentId: event.comment.id,
    };
  }

  const already = await store.hasOpenAnalysisJob(pr.pullRequestId, pr.headSha);
  if (already) {
    return {
      enqueued: false,
      reason: "duplicate_head_job",
      replyToCommentId: event.comment.id,
    };
  }

  const payload: AnalysisJobPayload = {
    type: "analyze_pull_request",
    repositoryId: repo.repositoryId,
    pullRequestId: pr.pullRequestId,
    commitSha: pr.headSha,
    githubPrNumber: pr.githubPrNumber,
    installationId: install.installationId,
    githubInstallationId: install.githubInstallationId,
    ownerLogin: repo.ownerLogin,
    repoName: repo.repoName,
    trigger: "summon",
    replyToCommentId: event.comment.id,
    summonCommand: "refract",
  };

  const jobId = await store.enqueueJob(payload);
  return {
    enqueued: true,
    jobId,
    replyToCommentId: event.comment.id,
  };
}
