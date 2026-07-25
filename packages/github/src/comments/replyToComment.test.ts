import { describe, expect, it, vi } from "vitest";
import { replyToIssueComment } from "./replyToComment.js";

describe("replyToIssueComment", () => {
  it("creates a comment with summon marker", async () => {
    const createComment = vi.fn().mockResolvedValue({ data: { id: 99 } });
    const octokit = { issues: { createComment } } as never;

    const result = await replyToIssueComment(octokit, {
      owner: "acme",
      repo: "demo",
      issueNumber: 7,
      body: "Gate PASS",
      inReplyToCommentId: 42,
    });

    expect(result.commentId).toBe(99);
    expect(createComment).toHaveBeenCalledWith(
      expect.objectContaining({
        owner: "acme",
        repo: "demo",
        issue_number: 7,
        body: expect.stringContaining("in_reply_to=42"),
      }),
    );
  });
});
