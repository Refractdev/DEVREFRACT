import type { Octokit } from "@octokit/rest";

export interface ReplyToCommentInput {
  owner: string;
  repo: string;
  issueNumber: number;
  body: string;
  /** Optional: id of the comment being replied to (included in body header) */
  inReplyToCommentId?: number;
}

export interface ReplyToCommentResult {
  commentId: number;
}

/**
 * Post a new PR/issue comment (used for Reviewer Summons replies).
 * Does not upsert the summary comment — that stays one-per-PR.
 */
export async function replyToIssueComment(
  octokit: Octokit,
  input: ReplyToCommentInput,
): Promise<ReplyToCommentResult> {
  const prefix =
    input.inReplyToCommentId !== undefined
      ? `<!-- devrefract:summon-reply in_reply_to=${input.inReplyToCommentId} -->\n`
      : "<!-- devrefract:summon-reply -->\n";

  const res = await octokit.issues.createComment({
    owner: input.owner,
    repo: input.repo,
    issue_number: input.issueNumber,
    body: `${prefix}${input.body}`,
  });

  return { commentId: res.data.id };
}
