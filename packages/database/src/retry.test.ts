import { describe, expect, it } from "vitest";
import { createMemoryAnalysisStore } from "@devrefract/database";
import { MAX_JOB_ATTEMPTS } from "@devrefract/shared";

describe("job retry (Phase 5)", () => {
  it("retries then permanently fails", async () => {
    const store = createMemoryAnalysisStore();
    const id = await store.enqueueJob({
      type: "analyze_pull_request",
      repositoryId: "r",
      pullRequestId: "p",
      commitSha: "sha",
      githubPrNumber: 1,
      installationId: "i",
      githubInstallationId: 1,
      ownerLogin: "o",
      repoName: "n",
    });

    const job = await store.claimJob("w");
    expect(job?.id).toBe(id);
    expect(job?.attempts).toBe(1);

    const r1 = await store.failOrRetryJob(id, 1, "boom");
    expect(r1).toBe("retried");

    // Permanent fail when attempts already at max
    const final = await store.failOrRetryJob(
      id,
      MAX_JOB_ATTEMPTS,
      "boom",
      MAX_JOB_ATTEMPTS,
    );
    expect(final).toBe("failed");
  });

  it("dedupes open analysis jobs for same PR HEAD", async () => {
    const store = createMemoryAnalysisStore();
    await store.enqueueJob({
      type: "analyze_pull_request",
      repositoryId: "r",
      pullRequestId: "p",
      commitSha: "sha1",
      githubPrNumber: 1,
      installationId: "i",
      githubInstallationId: 1,
      ownerLogin: "o",
      repoName: "n",
    });
    expect(await store.hasOpenAnalysisJob("p", "sha1")).toBe(true);
    expect(await store.hasOpenAnalysisJob("p", "other")).toBe(false);
  });
});
