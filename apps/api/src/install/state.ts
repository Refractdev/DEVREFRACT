import { createHmac, timingSafeEqual } from "node:crypto";

const DEFAULT_TTL_MS = 30 * 60 * 1000;

function installStateSecret(): string {
  const s =
    process.env.INSTALL_STATE_SECRET ||
    process.env.GITHUB_WEBHOOK_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "";
  if (s) return s;
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "INSTALL_STATE_SECRET or GITHUB_WEBHOOK_SECRET is required in production",
    );
  }
  return "dev-install-state";
}

export function signInstallState(
  userId: string,
  ttlMs = DEFAULT_TTL_MS,
): string {
  const payload = Buffer.from(
    JSON.stringify({ u: userId, e: Date.now() + ttlMs }),
  ).toString("base64url");
  const sig = createHmac("sha256", installStateSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyInstallState(state: string, userId: string): boolean {
  const dot = state.lastIndexOf(".");
  if (dot <= 0) return false;
  const payload = state.slice(0, dot);
  const sig = state.slice(dot + 1);
  const expected = createHmac("sha256", installStateSecret())
    .update(payload)
    .digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  try {
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as { u?: string; e?: number };
    if (parsed.u !== userId) return false;
    if (typeof parsed.e !== "number" || parsed.e < Date.now()) return false;
    return true;
  } catch {
    return false;
  }
}

export function githubAppInstallUrl(state?: string): string {
  const slug = process.env.GITHUB_APP_SLUG || "devrefract";
  const base = `https://github.com/apps/${slug}/installations/new`;
  if (!state) return base;
  return `${base}?state=${encodeURIComponent(state)}`;
}
