import type { Octokit } from "@octokit/rest";
import { PR_SUMMARY_MARKER } from "../types.js";

export interface UpsertCommentInput {
  owner: string;
  repo: string;
  issueNumber: number;
  body: string;
  commentId?: number;
}

export interface UpsertCommentResult {
  commentId: number;
}

export async function upsertPrSummaryComment(
  octokit: Octokit,
  input: UpsertCommentInput,
): Promise<UpsertCommentResult> {
  if (input.commentId) {
    const res = await octokit.issues.updateComment({
      owner: input.owner,
      repo: input.repo,
      comment_id: input.commentId,
      body: input.body,
    });
    return { commentId: res.data.id };
  }

  const comments = await octokit.paginate(octokit.issues.listComments, {
    owner: input.owner,
    repo: input.repo,
    issue_number: input.issueNumber,
    per_page: 100,
  });

  const existing = comments.find((c) => c.body?.includes(PR_SUMMARY_MARKER));
  if (existing) {
    const res = await octokit.issues.updateComment({
      owner: input.owner,
      repo: input.repo,
      comment_id: existing.id,
      body: input.body,
    });
    return { commentId: res.data.id };
  }

  const res = await octokit.issues.createComment({
    owner: input.owner,
    repo: input.repo,
    issue_number: input.issueNumber,
    body: input.body,
  });
  return { commentId: res.data.id };
}
