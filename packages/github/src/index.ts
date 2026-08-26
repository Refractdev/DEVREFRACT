/**
 * GitHub App integration — Phase 2.
 * Must not import @devrefract/engine or @devrefract/database.
 */

export const GITHUB_PACKAGE_VERSION = "0.1.0";

export { verifyWebhookSignature } from "./webhooks/verify.js";
export {
  createAppOctokit,
  createInstallationOctokit,
  type GitHubAppCredentials,
} from "./auth/appAuth.js";
export { upsertCheckRun } from "./checks/upsertCheck.js";
export { upsertPrSummaryComment } from "./comments/upsertComment.js";
export { replyToIssueComment } from "./comments/replyToComment.js";
export { createBotCommit, buildBotCommitTreeEntries, type BotCommitInput, type BotCommitFile } from "./commits/botCommit.js";
export {
  loadFileMapFromDirectory,
  loadFileMapFromGitHub,
  type RepoFileMap,
} from "./files/loadFileMap.js";
export {
  listAppInstallations,
  getAppInstallation,
  listInstallationRepositories,
  type GithubInstallationSummary,
  type GithubInstallationRepo,
} from "./install/listInstallations.js";
export { PR_SUMMARY_MARKER, type GitHubCheckCopy } from "./types.js";
