import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type DevRefractSupabase = SupabaseClient;

export function createServiceClient(
  url = process.env.SUPABASE_URL,
  serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY,
): DevRefractSupabase {
  if (!url || !serviceRoleKey) {
    throw new Error(
      "SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required for createServiceClient",
    );
  }
  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
