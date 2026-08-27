import { createServiceClient } from "./client.js";
import { createSupabaseAnalysisStore, type AnalysisStore } from "./analysisStore.js";
import { createLocalAnalysisStore } from "./fileStore.js";
import { assertProductionStoreEnv, isProductionRuntime } from "./productionRuntime.js";

/** API + worker store. Production always uses Supabase. */
export function createConfiguredAnalysisStore(): AnalysisStore {
  assertProductionStoreEnv();
  if (isProductionRuntime()) {
    return createSupabaseAnalysisStore(createServiceClient());
  }
  const useMemory =
    process.env.DEVREFRACT_STORE === "memory" ||
    !process.env.SUPABASE_URL ||
    !process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (useMemory) {
    return createLocalAnalysisStore();
  }
  return createSupabaseAnalysisStore(createServiceClient());
}
