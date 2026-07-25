import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { CONFIDENCE_COLD_START_N } from "@devrefract/shared";
import { createFileAnalysisStore } from "./fileStore.js";

/**
 * Seeds `.devrefract/local-store.json` for local Overview warm path.
 * Run: pnpm seed:local
 */
describe("seed local store", () => {
  it("writes installation, repo, and Outcomes past cold-start N", async () => {
    const storePath = resolve(
      process.env.DEVREFRACT_STORE_PATH ??
        join(process.cwd(), "..", "..", ".devrefract", "local-store.json"),
    );
    mkdirSync(dirname(storePath), { recursive: true });
    const store = createFileAnalysisStore(storePath);

    const inst = await store.ensureInstallation({
      githubInstallationId: 9001,
      accountLogin: "local-dev",
    });
    const repo = await store.ensureRepository({
      installationId: inst.installationId,
      githubRepoId: 9001,
      ownerLogin: "local-dev",
      repoName: "demo-app",
    });

    const outcomes = [];
    for (let i = 0; i < CONFIDENCE_COLD_START_N; i++) {
      const pr = await store.ensurePullRequest({
        repositoryId: repo.repositoryId,
        githubPrNumber: i + 1,
        headSha: `seed_sha_${i}`,
      });
      outcomes.push({
        id: `seed_out_${i}`,
        repositoryId: repo.repositoryId,
        pullRequestId: pr.pullRequestId,
        instanceId: `seed_inst_${i}`,
        signatureId: i % 2 === 0 ? "effect_deps_gap" : "fetch_in_component",
        polarity: (i % 3 === 0 ? "shipped" : "avoided") as
          | "avoided"
          | "shipped",
        mergedAt: new Date(Date.UTC(2026, 6, 1 + i)).toISOString(),
      });
    }
    await store.writeOutcomes(outcomes);

    const listed = await store.listOutcomes();
    const repos = await store.listRepositories();
    expect(repos.length).toBeGreaterThanOrEqual(1);
    expect(listed.length).toBeGreaterThanOrEqual(CONFIDENCE_COLD_START_N);
  });
});
