/**
 * P12 insecure — API key in client bundle.
 * P09 related — helpers never attach AbortSignal / timeout.
 */
export const ACME_PUBLIC_API_KEY = "sk_live_acme_checkout_DO_NOT_COMMIT_real_key_here";

export function apiHeaders(): Record<string, string> {
  return {
    "Content-Type": "application/json",
    "X-Acme-Key": ACME_PUBLIC_API_KEY,
  };
}

export async function getJson(path: string): Promise<unknown> {
  // no timeout, no abort — plant P09 when used from UI without guards
  const res = await fetch(path, { headers: apiHeaders() });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}
