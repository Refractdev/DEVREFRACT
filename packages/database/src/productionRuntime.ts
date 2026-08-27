/**
 * Production must not silently fall back to memory store / demo fixtures.
 */

export function isProductionRuntime(): boolean {
  return process.env.NODE_ENV === "production";
}

export function assertProductionStoreEnv(): void {
  if (!isProductionRuntime()) return;

  if (process.env.DEVREFRACT_STORE === "memory") {
    throw new Error(
      "DEVREFRACT_STORE=memory is forbidden when NODE_ENV=production",
    );
  }
  if (process.env.DEVREFRACT_MEMORY_DEMO) {
    throw new Error(
      "DEVREFRACT_MEMORY_DEMO is forbidden when NODE_ENV=production",
    );
  }
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error(
      "SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required when NODE_ENV=production",
    );
  }
}
