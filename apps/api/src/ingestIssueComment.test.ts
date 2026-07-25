import { describe, expect, it } from "vitest";
import { createMemoryAnalysisStore } from "@devrefract/database";
import {
  ingestIssueCommentWebhook,
  parseRefractSummon,
} from "./ingestIssueComment.js";

describe("parseRefractSummon", () => {
  it("matches /refract and optional subcommands", () => {
    expect(parseRefractSummon("/refract")).toEqual({ matched: true });
    expect(parseRefractSummon("  /refract architecture  ")).toEqual({
      matched: true,
      subcommand: "architecture",
    });
    expect(parseRefractSummon("please /refract")).toEqual({ matched: false });
    expect(parseRefractSummon("/other")).toEqual({ matched: false });
  });
});

describe("ingestIssueCommentWebhook", () => {
  it("enqueues summon analysis with replyToCommentId", async () => {
    const store = createMemoryAnalysisStore();
    const install = await store.ensureInstallation({
      githubInstallationId: 9,
    });
    const repo = await store.ensureRepository({
      installationId: install.installationId,
      githubRepoId: 1,
      ownerLogin: "acme",
      repoName: "demo",
    });
    await store.ensurePullRequest({
      repositoryId: repo.repositoryId,
      githubPrNumber: 12,
      headSha: "sha_head",
    });

    const result = await ingestIssueCommentWebhook(
      store,
      {
        action: "created",
        comment: { id: 555, body: "/refract", user: { login: "alice", type: "User" } },
        issue: { number: 12, pull_request: { url: "https://api.github.com/…" } },
        repository: {
          id: 1,
          name: "demo",
          owner: { login: "acme" },
        },
        installation: { id: 9 },
      },
      "delivery_summon_1",
    );

    expect(result.enqueued).toBe(true);
    expect(result.replyToCommentId).toBe(555);
  });

  it("ignores bot comments and non-PR issues", async () => {
    const store = createMemoryAnalysisStore();
    const bot = await ingestIssueCommentWebhook(
      store,
      {
        action: "created",
        comment: {
          id: 1,
          body: "/refract",
          user: { login: "refract[bot]", type: "Bot" },
        },
        issue: { number: 1, pull_request: { url: "x" } },
        repository: { id: 1, name: "d", owner: { login: "a" } },
        installation: { id: 1 },
      },
      "d1",
    );
    expect(bot.reason).toBe("ignore_bot_comment");

    const notPr = await ingestIssueCommentWebhook(
      store,
      {
        action: "created",
        comment: { id: 2, body: "/refract", user: { type: "User" } },
        issue: { number: 2 },
        repository: { id: 1, name: "d", owner: { login: "a" } },
        installation: { id: 1 },
      },
      "d2",
    );
    expect(notPr.reason).toBe("not_a_pull_request");
  });
});
