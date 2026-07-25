/**
 * Product session overlay (install prefs, theme, profile edits).
 * Identity comes from Supabase Auth; GitHub App install is separate.
 */

const KEY = "devrefract.session.v1";

export type ThemePreference = "system" | "dark" | "light";

export type SessionUser = {
  login: string;
  displayName: string;
  email: string;
  firstName?: string;
  lastName?: string;
  /** Local avatar preview (data URL). No remote upload yet. */
  avatarDataUrl?: string;
  links?: string[];
  theme?: ThemePreference;
};

export type Session = {
  user: SessionUser;
  /** How the user signed in locally */
  authMethod: "password" | "github_local";
  /** GitHub App install completed in this local journey */
  githubAppInstalled: boolean;
  /** Repo full names selected during install pick */
  selectedRepos: string[];
  /** Store-backed repository ids from POST /v1/repositories/connect */
  connectedRepositoryIds?: string[];
  /** Last connect honesty note from API */
  connectNote?: string;
  createdAt: string;
};

function normalizeUser(user: SessionUser): SessionUser {
  const next = { ...user };
  if (!next.email && next.login) {
    next.email = `${next.login}@local.dev`;
  }
  if (!next.firstName && !next.lastName && next.displayName) {
    const parts = next.displayName.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      next.firstName = parts[0];
      next.lastName = parts.slice(1).join(" ");
    } else if (parts.length === 1) {
      next.firstName = parts[0];
    }
  }
  if (!next.theme) next.theme = "system";
  if (!next.links) next.links = [];
  return next;
}

export function readSession(): Session | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Session;
    if (!parsed.user) return null;
    parsed.user = normalizeUser(parsed.user);
    if (!parsed.authMethod) parsed.authMethod = "github_local";
    return parsed;
  } catch {
    return null;
  }
}

export function writeSession(session: Session): void {
  localStorage.setItem(KEY, JSON.stringify(session));
}

export function clearSession(): void {
  localStorage.removeItem(KEY);
}

export function createSessionFromAccount(input: {
  email: string;
  displayName: string;
  login: string;
  authMethod: "password" | "github_local";
}): Session {
  const parts = input.displayName.trim().split(/\s+/).filter(Boolean);
  return {
    user: normalizeUser({
      email: input.email,
      displayName: input.displayName,
      login: input.login,
      firstName: parts[0] ?? "",
      lastName: parts.length > 1 ? parts.slice(1).join(" ") : "",
      links: [],
      theme: "system",
    }),
    authMethod: input.authMethod,
    githubAppInstalled: false,
    selectedRepos: [],
    createdAt: new Date().toISOString(),
  };
}

/** First-run complete when GitHub App is marked installed and ≥1 repo selected. */
export function isOnboardingComplete(session: Session | null): boolean {
  if (!session) return false;
  return (
    session.githubAppInstalled && session.selectedRepos.length > 0
  );
}

/** Post-auth landing: install flow until onboarding is done. */
export function postAuthPath(session: Session | null): string {
  return isOnboardingComplete(session) ? "/" : "/install";
}

/** Public install URL for the DevRefract GitHub App (not OAuth). */
export const GITHUB_APP_INSTALL_URL =
  "https://github.com/apps/devrefract/installations/new";

export function composeDisplayName(
  firstName: string,
  lastName: string,
  fallback: string,
): string {
  const composed = [firstName.trim(), lastName.trim()].filter(Boolean).join(" ");
  return composed || fallback;
}

export function resolveTheme(pref: ThemePreference | undefined): "dark" | "light" {
  const p = pref ?? "system";
  if (p === "dark" || p === "light") return p;
  if (typeof window !== "undefined" && window.matchMedia) {
    return window.matchMedia("(prefers-color-scheme: light)").matches
      ? "light"
      : "dark";
  }
  return "dark";
}

/** Apply theme to <html data-theme>. */
export function applyTheme(pref: ThemePreference | undefined): void {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.theme = resolveTheme(pref);
}

/** Demo repos offered on connect/pick (local) */
export const INSTALL_CANDIDATE_REPOS = [
  { id: "repo_demo_1", fullName: "acme/checkout-web" },
  { id: "repo_demo_2", fullName: "acme/billing-api" },
  { id: "repo_demo_3", fullName: "acme/design-system" },
] as const;
