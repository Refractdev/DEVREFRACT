import { createAppAuth } from "@octokit/auth-app";
import { Octokit } from "@octokit/rest";

export interface GitHubAppCredentials {
  appId: string;
  privateKey: string;
  /** Optional; installation auth uses installation id per call */
  clientId?: string;
  clientSecret?: string;
}

export function createAppOctokit(creds: GitHubAppCredentials): Octokit {
  return new Octokit({
    authStrategy: createAppAuth,
    auth: {
      appId: creds.appId,
      privateKey: normalizePrivateKey(creds.privateKey),
      clientId: creds.clientId,
      clientSecret: creds.clientSecret,
    },
  });
}

export function createInstallationOctokit(
  creds: GitHubAppCredentials,
  installationId: number,
): Octokit {
  return new Octokit({
    authStrategy: createAppAuth,
    auth: {
      appId: creds.appId,
      privateKey: normalizePrivateKey(creds.privateKey),
      installationId,
      clientId: creds.clientId,
      clientSecret: creds.clientSecret,
    },
  });
}

function normalizePrivateKey(key: string): string {
  return key.includes("\\n") ? key.replace(/\\n/g, "\n") : key;
}
