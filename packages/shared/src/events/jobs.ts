/** Durable job queue payloads */

export type JobType =
  | "analyze_pull_request"
  | "revalidate_pull_request"
  | "attribute_outcomes"
  | "apply_correction"
  | "rollback_correction";

export type JobStatus =
  | "pending"
  | "leased"
  | "succeeded"
  | "failed"
  | "cancelled";

/** Why this analysis job was enqueued */
export type AnalysisJobTrigger = "pull_request" | "revalidate" | "summon";

export interface AnalysisJobPayload {
  type: "analyze_pull_request" | "revalidate_pull_request";
  repositoryId: string;
  pullRequestId: string;
  commitSha: string;
  /** Optional base SHA for scoped (PR-diff) file loading */
  baseSha?: string;
  githubPrNumber: number;
  installationId: string;
  githubInstallationId: number;
  ownerLogin: string;
  repoName: string;
  /** Origin of the job (default: pull_request) */
  trigger?: AnalysisJobTrigger;
  /**
   * GitHub issue comment id to reply to after analysis
   * (Reviewer Summons `/refract`).
   */
  replyToCommentId?: number;
  /** Parsed summon verb; only `refract` in v1 */
  summonCommand?: "refract";
}

/** Max attempts before a job is permanently failed */
export const MAX_JOB_ATTEMPTS = 3;

export interface ApplyCorrectionJobPayload {
  type: "apply_correction";
  repositoryId: string;
  pullRequestId: string;
  commitSha: string;
  githubPrNumber: number;
  installationId: string;
  githubInstallationId: number;
  ownerLogin: string;
  repoName: string;
  correctionId: string;
  instanceId: string;
  headRef: string;
}

/** Restore previousFileContent after failed post-apply validation */
export interface RollbackCorrectionJobPayload {
  type: "rollback_correction";
  repositoryId: string;
  pullRequestId: string;
  commitSha: string;
  githubPrNumber: number;
  installationId: string;
  githubInstallationId: number;
  ownerLogin: string;
  repoName: string;
  correctionId: string;
  instanceId: string;
  headRef: string;
  /** SHA after the failed apply (branch tip to base rollback commit on) */
  applyCommitSha: string;
  reason: string;
}

export interface OutcomeAttributionJobPayload {
  type: "attribute_outcomes";
  repositoryId: string;
  pullRequestId: string;
  mergeCommitSha: string;
  mergedAt: string;
}

export type JobPayload =
  | AnalysisJobPayload
  | ApplyCorrectionJobPayload
  | RollbackCorrectionJobPayload
  | OutcomeAttributionJobPayload;

export interface WebhookIngestMeta {
  deliveryId: string;
  eventName: string;
  installationId?: string;
  receivedAt: string;
}

export interface JobRecord {
  id: string;
  type: JobType;
  status: JobStatus;
  payload: JobPayload;
  attempts: number;
  leaseOwner?: string;
}
