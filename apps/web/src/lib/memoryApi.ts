/**
 * Thin client for memory read APIs + Phase G.2 product actions.
 * Domain judgment stays on the server / Engine. Accept stays on GitHub.
 */

const API_BASE = import.meta.env.VITE_API_BASE ?? "";

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`);
  if (!res.ok) {
    throw new Error(`Request failed (${res.status}). Try again.`);
  }
  return res.json() as Promise<T>;
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(text || `Request failed (${res.status}). Try again.`);
  }
  return res.json() as Promise<T>;
}

async function patchJson<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(text || `Request failed (${res.status}). Try again.`);
  }
  return res.json() as Promise<T>;
}

export const memoryApi = {
  overview: () => getJson<import("@devrefract/shared").MemoryOverview>("/v1/memory/overview"),
  repositories: () =>
    getJson<{ repositories: import("@devrefract/shared").MemoryRepository[] }>(
      "/v1/memory/repositories",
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
  connectRepositories: (input: {
    githubInstallationId?: number;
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
      repositories: Array<{
        repositoryId: string;
        ownerLogin: string;
        repoName: string;
        fullName: string;
      }>;
      note: string;
    }>("/v1/repositories/connect", input),
  account: () => getJson<import("@devrefract/shared").MemoryAccount>("/v1/memory/account"),
};
