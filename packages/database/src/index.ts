/**
 * Supabase access — Phase 2.
 * Must not import @devrefract/engine or @devrefract/github.
 */

export const DATABASE_PACKAGE_VERSION = "0.1.0";

export {
  createServiceClient,
  type DevRefractSupabase,
} from "./client.js";
export {
  createSupabaseAnalysisStore,
  type AnalysisStore,
  type ClaimInstallationResult,
  type OwnedInstallation,
  type StoredCorrection,
  type StoredImprovementPlan,
  type StoredRepository,
  type RepoAttention,
} from "./analysisStore.js";
export {
  createInviteToken,
  hashInviteToken,
  INVITE_TTL_MS,
  isInviteEmail,
  normalizeInviteEmail,
  type AcceptInviteResult,
  type InstallationRole,
  type InviteMemberResult,
  type InviteStatus,
  type RemoveMemberResult,
  type SetMemberRoleResult,
  type WorkspaceInvite,
  type WorkspaceMember,
} from "./workspaceMembership.js";
export { createConfiguredAnalysisStore } from "./createStore.js";
export {
  assertProductionStoreEnv,
  isProductionRuntime,
} from "./productionRuntime.js";
export { DEFAULT_JOB_LEASE_MS, jobLeaseMs } from "./jobLease.js";
export {
  createMemoryAnalysisStore,
  emptySnapshot,
  type MemoryStoreSnapshot,
  type MemoryAnalysisStore,
} from "./memoryStore.js";
export {
  createFileAnalysisStore,
  createLocalAnalysisStore,
} from "./fileStore.js";
