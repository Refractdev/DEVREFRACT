/**
 * Thin client for memory read APIs + product actions.
 * Domain judgment stays on the server / Engine. Accept stays on GitHub.
 */

import { isSupabaseConfigured, getSupabase } from "./supabase";

const API_BASE = import.meta.env.VITE_API_BASE ?? "";

export type GithubInstallationSummary = {
  githubInstallationId: number;
  accountLogin: string;
  accountType: string;
  suspended: boolean;
};

export type GithubInstallationRepo = {
  githubRepoId: number;
  ownerLogin: string;
  repoName: string;
  fullName: string;
  private: boolean;
};

async function authHeaders(): Promise<Record<string, string>> {
  if (!isSupabaseConfigured) return {};
  const { data } = await getSupabase().auth.getSession();
  const token = data.session?.access_token;
  if (!token) return {};
  return { Authorization: `Bearer ${token}` };
}

async function parseError(res: Response): Promise<string> {
  const text = await res.text().catch(() => "");
  if (res.status === 401) return "Sign in again to continue.";
  if (!text) return `Request failed (${res.status}). Try again.`;
  try {
    const json = JSON.parse(text) as { error?: string };
    if (json.error === "installation_not_found") {
      return "GitHub App is not installed, or this installation is not visible.";
    }
    if (json.error === "github_unconfigured") {
      return "GitHub App credentials are missing on the API.";
    }
    if (json.error === "no_matching_repos") {
      return "Those repositories are not on this GitHub App installation.";
    }
    if (json.error === "installation_not_available") {
      return "This GitHub App installation is already connected to another DevRefract account.";
    }
    if (json.error === "owner_required") {
      return "Only an Owner can change Protection, Scope, or people.";
    }
    if (json.error === "member_claim_blocked") {
      return "You're already in a workspace as a Member. Only an Owner can connect another GitHub org.";
    }
    if (json.error === "email_mismatch") {
      return "Sign in with the email this invite was sent to.";
    }
    if (json.error === "invite_expired" || json.error === "invite_revoked") {
      return "This invite is no longer valid. Ask an Owner for a new link.";
    }
    if (json.error === "invite_not_found") {
      return "This invite link is invalid.";
    }
    if (json.error === "last_owner") {
      return "Promote another Owner before leaving or changing this role.";
    }
    if (json.error === "already_member") {
      return "That person is already in this workspace.";
    }
    if (json.error === "invalid_install_state") {
      return "Install session expired. Click Install GitHub App again.";
    }
    if (json.error) return json.error.replace(/_/g, " ");
  } catch {
    /* use text */
  }
  return text;
}

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: await authHeaders(),
  });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json() as Promise<T>;
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(await authHeaders()),
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json() as Promise<T>;
}

async function patchJson<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "PATCH",
    headers: {
      "content-type": "application/json",
      ...(await authHeaders()),
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json() as Promise<T>;
}

async function deleteJson<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "DELETE",
    headers: await authHeaders(),
  });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json() as Promise<T>;
}

function installationQuery(githubInstallationId?: number): string {
  if (!githubInstallationId) return "";
  return `?githubInstallationId=${githubInstallationId}`;
}

export type WorkspaceRole = "owner" | "member";

export type WorkspaceInstallation = {
  installationId: string;
  githubInstallationId: number;
  accountLogin: string;
  accountType: string;
  role: WorkspaceRole;
};

export type WorkspaceMember = {
  userId: string;
  role: WorkspaceRole;
  email?: string;
  displayName?: string;
  createdAt: string;
  you: boolean;
};

export type WorkspaceInvite = {
  id: string;
  email: string;
  status: "pending";
  expiresAt: string;
  createdAt: string;
  invitedBy: string;
};

export type WorkspaceSnapshot = {
  installations: WorkspaceInstallation[];
  githubInstallationId: number | null;
  accountLogin: string | null;
  accountType: string | null;
  role: WorkspaceRole | null;
  members: WorkspaceMember[];
  invites: WorkspaceInvite[];
  repositories: Array<{
    repositoryId: string;
    ownerLogin: string;
    repoName: string;
    fullName: string;
  }>;
};

export type AcceptInviteResult = {
  ok: true;
  status: "accepted" | "already_member";
  githubInstallationId: number;
  accountLogin: string;
  role: WorkspaceRole;
  repositories: WorkspaceSnapshot["repositories"];
};

export const memoryApi = {
  overview: (githubInstallationId?: number) =>
    getJson<import("@devrefract/shared").MemoryOverview>(
      `/v1/memory/overview${installationQuery(githubInstallationId)}`,
    ),
  repositories: (githubInstallationId?: number) =>
    getJson<{ repositories: import("@devrefract/shared").MemoryRepository[] }>(
      `/v1/memory/repositories${installationQuery(githubInstallationId)}`,
    ),
  history: (id: string) =>
    getJson<import("@devrefract/shared").MemoryHistory>(
      `/v1/memory/repositories/${id}/history`,
    ),
  mergeChecks: (id: string) =>
    getJson<import("@devrefract/shared").MemoryMergeChecks>(
      `/v1/memory/repositories/${id}/merge-checks`,
    ),
  plan: (id: string) =>
    getJson<import("@devrefract/shared").MemoryImprovementPlan>(
      `/v1/memory/repositories/${id}/plan`,
    ),
  integrity: (id: string) =>
    getJson<import("@devrefract/shared").MemoryRepositoryIntegrity>(
      `/v1/memory/repositories/${id}/integrity`,
    ),
  updateRepositorySettings: (
    id: string,
    patch: {
      posture?: import("@devrefract/shared").Posture;
      installState?: import("@devrefract/shared").InstallState;
    },
  ) =>
    patchJson<{
      ok: boolean;
      repository: import("@devrefract/shared").MemoryRepository;
    }>(`/v1/memory/repositories/${id}/settings`, patch),
  events: (id: string) =>
    getJson<{
      repositoryId: string;
      events: import("@devrefract/shared").MemoryRepositoryEvent[];
    }>(`/v1/memory/repositories/${id}/events`),
  preparePlanStep: (repoId: string, stepId: string) =>
    postJson<import("@devrefract/shared").MemoryPrepareResult>(
      `/v1/memory/repositories/${repoId}/plan/steps/${stepId}/prepare`,
      {},
    ),
  changeSet: (repoId: string, changeSetId: string) =>
    getJson<import("@devrefract/shared").MemoryChangeSetPreview>(
      `/v1/memory/repositories/${repoId}/change-sets/${changeSetId}`,
    ),
  listInstallations: () =>
    getJson<{ installations: GithubInstallationSummary[] }>(
      "/v1/github/installations",
    ),
  getInstallation: (githubInstallationId: number) =>
    getJson<{
      installation: GithubInstallationSummary;
      repositories: GithubInstallationRepo[];
    }>(`/v1/github/installations/${githubInstallationId}`),
  connectRepositories: (input: {
    githubInstallationId: number;
    accountLogin?: string;
    repositories: Array<{
      githubRepoId?: number;
      ownerLogin: string;
      repoName: string;
    }>;
  }) =>
    postJson<{
      ok: boolean;
      installationId: string;
      githubInstallationId: number;
      repositories: Array<{
        repositoryId: string;
        ownerLogin: string;
        repoName: string;
        fullName: string;
      }>;
      note: string;
    }>("/v1/repositories/connect", input),
  installUrl: () => getJson<{ url: string }>("/v1/github/install-url"),
  claimInstallation: (input: { githubInstallationId: number; state: string }) =>
    postJson<{
      ok: boolean;
      githubInstallationId: number;
      installationId: string;
      status: "claimed" | "already_owned";
    }>("/v1/github/installations/claim", input),
  account: (githubInstallationId?: number) =>
    getJson<import("@devrefract/shared").MemoryAccount>(
      `/v1/memory/account${installationQuery(githubInstallationId)}`,
    ),
  getWorkspace: (githubInstallationId?: number) =>
    getJson<WorkspaceSnapshot>(
      `/v1/workspace${installationQuery(githubInstallationId)}`,
    ),
  inviteMember: (input: { githubInstallationId: number; email: string }) =>
    postJson<{
      ok: boolean;
      inviteId: string;
      email: string;
      expiresAt: string;
      inviteUrl: string;
    }>("/v1/workspace/invites", input),
  revokeInvite: (inviteId: string) =>
    deleteJson<{ ok: boolean }>(`/v1/workspace/invites/${inviteId}`),
  acceptInvite: (token: string) =>
    postJson<AcceptInviteResult>("/v1/workspace/invites/accept", { token }),
  setMemberRole: (input: {
    userId: string;
    githubInstallationId: number;
    role: WorkspaceRole;
  }) =>
    patchJson<{ ok: boolean }>(`/v1/workspace/members/${input.userId}`, {
      githubInstallationId: input.githubInstallationId,
      role: input.role,
    }),
  removeMember: (input: { userId: string; githubInstallationId: number }) =>
    deleteJson<{ ok: boolean }>(
      `/v1/workspace/members/${input.userId}${installationQuery(input.githubInstallationId)}`,
    ),
};
