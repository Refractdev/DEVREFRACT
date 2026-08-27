import type { GitHubAppCredentials } from "../auth/appAuth.js";
import { createAppOctokit, createInstallationOctokit } from "../auth/appAuth.js";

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

function accountFields(account: unknown): {
  accountLogin: string;
  accountType: string;
} {
  if (account && typeof account === "object" && "login" in account) {
    const row = account as { login?: string; type?: string };
    return {
      accountLogin: row.login ?? "unknown",
      accountType: row.type ?? "User",
    };
  }
  return { accountLogin: "unknown", accountType: "User" };
}

function httpStatus(err: unknown): number | undefined {
  if (err && typeof err === "object" && "status" in err) {
    return (err as { status: number }).status;
  }
  return undefined;
}

export async function listAppInstallations(
  creds: GitHubAppCredentials,
): Promise<GithubInstallationSummary[]> {
  const octokit = createAppOctokit(creds);
  const rows = await octokit.paginate(octokit.apps.listInstallations);
  return rows.map((row) => ({
    githubInstallationId: row.id,
    ...accountFields(row.account),
    suspended: Boolean(row.suspended_at),
  }));
}

export async function getAppInstallation(
  creds: GitHubAppCredentials,
  githubInstallationId: number,
): Promise<GithubInstallationSummary | null> {
  const octokit = createAppOctokit(creds);
  try {
    const { data } = await octokit.apps.getInstallation({
      installation_id: githubInstallationId,
    });
    return {
      githubInstallationId: data.id,
      ...accountFields(data.account),
      suspended: Boolean(data.suspended_at),
    };
  } catch (err) {
    if (httpStatus(err) === 404) return null;
    throw err;
  }
}

export async function listInstallationRepositories(
  creds: GitHubAppCredentials,
  githubInstallationId: number,
): Promise<GithubInstallationRepo[]> {
  const octokit = createInstallationOctokit(creds, githubInstallationId);
  const rows = await octokit.paginate(
    octokit.apps.listReposAccessibleToInstallation,
  );
  return rows.map((row) => ({
    githubRepoId: row.id,
    ownerLogin: row.owner.login,
    repoName: row.name,
    fullName: row.full_name,
    private: Boolean(row.private),
  }));
}
