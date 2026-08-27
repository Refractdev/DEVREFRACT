import { isInvitePath } from "./session";

/**
 * Invite links must survive the auth round-trip: /invite/:token → /login →
 * (email confirm → /auth/callback) → back to the invite. The query `next`
 * survives the direct login hop, but email confirmation loses it, so we also
 * stash the path in sessionStorage as a fallback.
 */

const KEY = "devrefract.pendingInvite.v1";

export function rememberInvitePath(pathname: string): void {
  if (typeof window === "undefined") return;
  if (!isInvitePath(pathname.split("?")[0] ?? pathname)) return;
  window.sessionStorage.setItem(KEY, pathname);
}

export function peekPendingInvite(): string | null {
  if (typeof window === "undefined") return null;
  const value = window.sessionStorage.getItem(KEY);
  if (!value) return null;
  if (!isInvitePath(value.split("?")[0] ?? value)) return null;
  return value;
}

export function takePendingInvite(): string | null {
  const value = peekPendingInvite();
  if (typeof window !== "undefined") {
    window.sessionStorage.removeItem(KEY);
  }
  return value;
}