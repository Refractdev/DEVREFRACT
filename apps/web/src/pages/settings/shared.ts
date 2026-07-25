import type { Posture } from "@devrefract/shared";
import type { Session } from "../../lib/session";

/** Settings IA: levers first (Protection · Scope), Account demoted. */
export const SETTINGS_NAV = [
  { id: "protection", label: "Protection", path: "/settings/protection" },
  { id: "scope", label: "Scope", path: "/settings/scope" },
  { id: "account", label: "Account", path: "/settings/account" },
] as const;

export function postureLabel(posture: Posture): string {
  if (posture === "relaxed") return "Relaxed";
  if (posture === "strict") return "Strict";
  return "Balanced";
}

export function authLabel(method: Session["authMethod"]): string {
  if (method === "github_local") return "Legacy local";
  return "Email & password";
}

export function isStubEmail(email: string): boolean {
  return (
    !email ||
    /\.(local|dev)$/i.test(email) ||
    /github\.local/i.test(email) ||
    /@local\./i.test(email)
  );
}

export function isStubDisplayName(name: string): boolean {
  return /^local(\s|-)?developer$/i.test(name.trim());
}
