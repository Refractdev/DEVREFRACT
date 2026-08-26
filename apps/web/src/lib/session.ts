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
  /** Real GitHub App installation id (not a demo placeholder) */
  githubInstallationId?: number;
  githubAccountLogin?: string;
  /** Owner vs Member on the active installation. */
  workspaceRole?: "owner" | "member";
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

/** First-run complete: Owner picked repos, or Member joined the installation. */
export function isOnboardingComplete(session: Session | null): boolean {
  if (!session?.githubAppInstalled || !session.githubInstallationId) {
    return false;
  }
  if (session.workspaceRole === "member") return true;
  return session.selectedRepos.length > 0;
}

export function safeNextPath(raw: string | null | undefined): string | null {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return null;
  if (raw.startsWith("/login") || raw.startsWith("/signup")) return null;
  return raw;
}

export function isInvitePath(pathname: string): boolean {
  return /^\/invite\/[^/]+$/.test(pathname);
}

/** Post-auth landing: honor invite links, then product, then install. */
export function postAuthPath(
  session: Session | null,
  next?: string | null,
): string {
  const safe = safeNextPath(next);
  if (safe && isInvitePath(safe.split("?")[0] ?? safe)) return safe;
  return isOnboardingComplete(session) ? "/" : "/install";
}

export type WorkspaceBootstrap = {
  githubInstallationId: number;
  accountLogin?: string;
  role: "owner" | "member";
  repositories: Array<{
    repositoryId: string;
    ownerLogin: string;
    repoName: string;
    fullName: string;
  }>;
};

export function applyWorkspaceBootstrap(
  session: Session,
  workspace: WorkspaceBootstrap,
): Session {
  return {
    ...session,
    githubAppInstalled: true,
    githubInstallationId: workspace.githubInstallationId,
    githubAccountLogin: workspace.accountLogin,
    workspaceRole: workspace.role,
    selectedRepos: workspace.repositories.map((r) => r.fullName),
    connectedRepositoryIds: workspace.repositories.map((r) => r.repositoryId),
  };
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

/** GitHub redirects here after App install when Setup URL is this path. */
export const GITHUB_APP_SETUP_PATH = "/install/callback";
