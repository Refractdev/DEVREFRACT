import { describe, expect, it } from "vitest";
import { createMemoryAnalysisStore } from "@devrefract/database";
import { ingestPullRequestWebhook } from "./ingestPullRequest.js";

describe("ingestPullRequestWebhook", () => {
  it("enqueues on opened and rejects duplicate delivery", async () => {
    const store = createMemoryAnalysisStore();
    const event = {
      action: "opened",
      number: 1,
      pull_request: {
        number: 1,
        head: { sha: "abc", ref: "feat" },
        base: { sha: "def", ref: "main" },
      },
      repository: { id: 1, name: "r", owner: { login: "o" } },
      installation: { id: 9 },
    };

    const a = await ingestPullRequestWebhook(store, event, "d1");
    const b = await ingestPullRequestWebhook(store, event, "d1");
    expect(a.enqueued).toBe(true);
    expect(b.enqueued).toBe(false);

    const job = await store.claimJob("t");
    expect(job?.payload.type).toBe("analyze_pull_request");
  });
});
