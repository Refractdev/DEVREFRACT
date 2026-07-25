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
  type StoredCorrection,
  type StoredImprovementPlan,
  type StoredRepository,
  type RepoAttention,
} from "./analysisStore.js";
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
