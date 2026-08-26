import type { GitHubAppCredentials } from "@devrefract/github";

export function loadGithubAppCreds(): GitHubAppCredentials | null {
  const appId = process.env.GITHUB_APP_ID ?? "";
  const privateKey = process.env.GITHUB_APP_PRIVATE_KEY ?? "";
  if (!appId || !privateKey) return null;
  return {
    appId,
    privateKey,
    clientId: process.env.GITHUB_CLIENT_ID || undefined,
    clientSecret: process.env.GITHUB_CLIENT_SECRET || undefined,
  };
}
