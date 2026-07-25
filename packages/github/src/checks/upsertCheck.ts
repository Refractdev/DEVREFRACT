import type { Octokit } from "@octokit/rest";
import type { GitHubCheckCopy } from "../types.js";

export interface UpsertCheckInput {
  owner: string;
  repo: string;
  headSha: string;
  copy: GitHubCheckCopy;
  checkRunId?: number;
}

export interface UpsertCheckResult {
  checkRunId: number;
}

export async function upsertCheckRun(
  octokit: Octokit,
  input: UpsertCheckInput,
): Promise<UpsertCheckResult> {
  const name = "DevRefract";
  const output = {
    title: input.copy.title,
    summary: input.copy.summary,
  };
  const actions = input.copy.actions?.slice(0, 3).map((a) => ({
    label: a.label.slice(0, 20),
    identifier: a.identifier.slice(0, 20),
    description: (a.description ?? a.label).slice(0, 40),
  }));

  if (input.checkRunId) {
    const res = await octokit.checks.update({
      owner: input.owner,
      repo: input.repo,
      check_run_id: input.checkRunId,
      status: input.copy.status,
      conclusion: input.copy.conclusion ?? undefined,
      output,
      actions,
    });
    return { checkRunId: res.data.id };
  }

  const res = await octokit.checks.create({
    owner: input.owner,
    repo: input.repo,
    name,
    head_sha: input.headSha,
    status: input.copy.status,
    conclusion: input.copy.conclusion ?? undefined,
    output,
    actions,
  });
  return { checkRunId: res.data.id };
}
