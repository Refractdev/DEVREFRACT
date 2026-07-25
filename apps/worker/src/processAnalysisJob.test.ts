import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { createMemoryAnalysisStore } from "@devrefract/database";
import { loadFileMapFromDirectory } from "@devrefract/github";
import type { AnalysisJobPayload } from "@devrefract/shared";
import { processAnalysisJob } from "./processAnalysisJob.js";
import { processApplyCorrectionJob } from "./processApplyCorrection.js";
import { processAttributeOutcomes } from "./processAttributeOutcomes.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const positiveFixture = join(
  __dirname,
  "../../../packages/engine/fixtures/positive",
);
const cleanFixture = join(
  __dirname,
  "../../../packages/engine/fixtures/clean",
);

async function seedJob(
  store: ReturnType<typeof createMemoryAnalysisStore>,
  commitSha: string,
): Promise<AnalysisJobPayload> {
  const install = await store.ensureInstallation({ githubInstallationId: 42 });
  const repo = await store.ensureRepository({
    installationId: install.installationId,
    githubRepoId: 99,
    ownerLogin: "acme",
    repoName: "demo",
  });
  const pr = await store.ensurePullRequest({
    repositoryId: repo.repositoryId,
    githubPrNumber: 1,
    headSha: commitSha,
  });
  const payload: AnalysisJobPayload = {
    type: "analyze_pull_request",
    repositoryId: repo.repositoryId,
    pullRequestId: pr.pullRequestId,
    commitSha,
    githubPrNumber: 1,
    installationId: install.installationId,
    githubInstallationId: 42,
    ownerLogin: "acme",
    repoName: "demo",
  };
  await store.enqueueJob(payload);
  return payload;
}

describe("processAnalysisJob", () => {
  it("emits corrections_ready + Accept actions for positive fixture", async () => {
    const store = createMemoryAnalysisStore();
    const payload = await seedJob(store, "sha_pos");

    const titles: string[] = [];
    let sawAccept = false;
    const result = await processAnalysisJob(payload, {
      store,
      loadFiles: async () => loadFileMapFromDirectory(positiveFixture),
      github: {
        async upsertCheck(input) {
          titles.push(input.copy.title);
          if (input.copy.actions?.some((a) => a.identifier === "accept_correction")) {
            sawAccept = true;
          }
          return { checkRunId: input.checkRunId ?? 100 };
        },
        async upsertComment(input) {
          expect(input.body).toContain("devrefract:pr-summary");
          expect(input.body.toLowerCase()).not.toMatch(/score/);
          return { commentId: 200 };
        },
      },
    });

    expect(result.verdictState).toBe("corrections_ready");
    expect(result.readyCorrectionCount).toBeGreaterThan(0);
    expect(titles.at(-1)).toMatch(/FAIL|WARNING|Corrections ready/);
    expect(sawAccept).toBe(true);

    const plan = await store.getLatestPlan(payload.repositoryId);
    expect(plan).not.toBeNull();
    expect(plan!.plan.planSteps.length).toBeGreaterThan(0);
  });

  it("Phase G.1 — persists plan and publishes plan section on PR comment", async () => {
    const store = createMemoryAnalysisStore();
    const payload = await seedJob(store, "sha_plan");
    let commentBody = "";

    await processAnalysisJob(payload, {
      store,
      loadFiles: async () => loadFileMapFromDirectory(positiveFixture),
      github: {
        async upsertCheck(input) {
          return { checkRunId: input.checkRunId ?? 11 };
        },
        async upsertComment(input) {
          commentBody = input.body;
          return { commentId: 22 };
        },
      },
    });

    const stored = await store.getLatestPlan(payload.repositoryId);
    expect(stored).not.toBeNull();
    expect(commentBody).toContain("### Improvement plan");
    expect(commentBody).toMatch(/### Security/);
  });

  it("emits healthy for clean fixture", async () => {
    const store = createMemoryAnalysisStore();
    const payload = await seedJob(store, "sha_clean");

    const result = await processAnalysisJob(payload, {
      store,
      loadFiles: async () => loadFileMapFromDirectory(cleanFixture),
      github: {
        async upsertCheck(input) {
          expect(input.copy.actions).toBeUndefined();
          return { checkRunId: input.checkRunId ?? 1 };
        },
        async upsertComment() {
          return { commentId: 2 };
        },
      },
    });

    expect(result.verdictState).toBe("healthy");
    expect(result.instanceCount).toBe(0);
  });
});

describe("Accept → bot commit → Outcomes", () => {
  it("applies ready Correction and attributes Avoided on merge", async () => {
    const store = createMemoryAnalysisStore();
    const payload = await seedJob(store, "sha_accept");

    await processAnalysisJob(payload, {
      store,
      loadFiles: async () => loadFileMapFromDirectory(positiveFixture),
      github: {
        async upsertCheck(input) {
          return { checkRunId: input.checkRunId ?? 1 };
        },
        async upsertComment() {
          return { commentId: 2 };
        },
      },
    });

    const correction = await store.getReadyCorrectionForPr(
      payload.pullRequestId,
      payload.commitSha,
    );
    expect(correction).not.toBeNull();

    const files = await loadFileMapFromDirectory(positiveFixture);
    const apply = await processApplyCorrectionJob(
      {
        type: "apply_correction",
        repositoryId: payload.repositoryId,
        pullRequestId: payload.pullRequestId,
        commitSha: payload.commitSha,
        githubPrNumber: 1,
        installationId: payload.installationId,
        githubInstallationId: 42,
        ownerLogin: "acme",
        repoName: "demo",
        correctionId: correction!.id,
        instanceId: correction!.instanceId,
        headRef: "feat",
      },
      {
        store,
        files,
        skipScripts: true,
        github: {
          async upsertCheck() {
            return { checkRunId: 1 };
          },
          async upsertComment() {
            return { commentId: 1 };
          },
          async createBotCommit() {
            return { commitSha: "bot_new_sha", applied: true };
          },
        },
      },
    );

    expect(apply.applied).toBe(true);
    expect(apply.commitSha).toBe("bot_new_sha");
    expect(apply.validation).toBeDefined();
    expect(typeof apply.deliveryConfidence).toBe("number");

    // Failed apply path never claims applied
    const fail = await processApplyCorrectionJob(
      {
        type: "apply_correction",
        repositoryId: payload.repositoryId,
        pullRequestId: payload.pullRequestId,
        commitSha: payload.commitSha,
        githubPrNumber: 1,
        installationId: payload.installationId,
        githubInstallationId: 42,
        ownerLogin: "acme",
        repoName: "demo",
        correctionId: "missing",
        instanceId: "missing",
        headRef: "feat",
      },
      {
        store,
        files: {},
        github: {
          async upsertCheck() {
            return { checkRunId: 1 };
          },
          async upsertComment() {
            return { commentId: 1 };
          },
        },
      },
    );
    expect(fail.applied).toBe(false);

    const { written } = await processAttributeOutcomes(
      {
        type: "attribute_outcomes",
        repositoryId: payload.repositoryId,
        pullRequestId: payload.pullRequestId,
        mergeCommitSha: "merge_sha",
        mergedAt: new Date().toISOString(),
      },
      store,
    );
    expect(written).toBeGreaterThan(0);
    const avoided = store.outcomes.filter((o) => o.polarity === "avoided");
    expect(avoided.length).toBeGreaterThan(0);
    expect(avoided.every((o) => o.signatureId !== "unknown")).toBe(true);
    const known = new Set([
      "effect_deps_gap",
      "fetch_in_component",
      "state_explosion",
      "effect_leak",
    ]);
    expect(avoided.every((o) => known.has(o.signatureId))).toBe(true);
  }, 90_000);

  it(
    "validation fail after apply enqueues rollback_correction",
    async () => {
      const store = createMemoryAnalysisStore();
      const payload = await seedJob(store, "sha_rb");
      const validateFailRoot = join(
        __dirname,
        "../../../packages/engine/fixtures/validate-fail",
      );
      const files = await loadFileMapFromDirectory(validateFailRoot);

      // Seed a ready correction that breaks project typecheck
      await store.replaceCorrections(
        "run_rb",
        [
          {
            id: "corr_break",
            instanceId: "inst_break",
            analysisRunId: "run_rb",
            pullRequestId: payload.pullRequestId,
            ready: true,
            lifecycle: "available",
            patchUnified: "diff",
            newFileContent:
              'export function greet(name: string): string {\n  const n: number = "not-a-number";\n  return `hello ${name}${n}`;\n}\n',
            previousFileContent: files["src/greet.ts"] ?? "",
            filePath: "src/greet.ts",
            commitSha: payload.commitSha,
          },
        ],
        [],
      );

      const commits: string[] = [];
      const apply = await processApplyCorrectionJob(
        {
          type: "apply_correction",
          repositoryId: payload.repositoryId,
          pullRequestId: payload.pullRequestId,
          commitSha: payload.commitSha,
          githubPrNumber: 1,
          installationId: payload.installationId,
          githubInstallationId: 42,
          ownerLogin: "acme",
          repoName: "demo",
          correctionId: "corr_break",
          instanceId: "inst_break",
          headRef: "feat",
        },
        {
          store,
          files,
          skipScripts: true,
          github: {
            async upsertCheck() {
              return { checkRunId: 1 };
            },
            async upsertComment() {
              return { commentId: 1 };
            },
            async createBotCommit(input) {
              const sha = `sha_${commits.length + 1}`;
              commits.push(input.filePath + ":" + input.message.slice(0, 40));
              return { commitSha: sha, applied: true };
            },
          },
        },
      );

      expect(apply.applied).toBe(true);
      expect(apply.rollbackQueued).toBe(true);
      expect(apply.validation?.verdict).toBe("fail");

      const rollbackJob = store.jobs.find(
        (j) => j.payload.type === "rollback_correction",
      );
      expect(rollbackJob).toBeDefined();
      if (rollbackJob?.payload.type === "rollback_correction") {
        expect(rollbackJob.payload.applyCommitSha).toBe(apply.commitSha);
        expect(rollbackJob.payload.reason).toBeTruthy();

        const { processRollbackCorrectionJob } = await import(
          "./processRollbackCorrection.js"
        );
        const rb = await processRollbackCorrectionJob(rollbackJob.payload, {
          store,
          github: {
            async upsertCheck() {
              return { checkRunId: 1 };
            },
            async upsertComment() {
              return { commentId: 1 };
            },
            async createBotCommit(input) {
              expect(input.newContent).toBe(files["src/greet.ts"]);
              return { commitSha: "sha_rollback", applied: true };
            },
          },
        });
        expect(rb.rolledBack).toBe(true);
        expect(rb.commitSha).toBe("sha_rollback");
      }
    },
    90_000,
  );

  it("fail-closed: empty FileMap never Healthy", async () => {
    const store = createMemoryAnalysisStore();
    const payload = await seedJob(store, "sha_empty");
    const result = await processAnalysisJob(payload, {
      store,
      loadFiles: async () => ({}),
      github: {
        async upsertCheck(input) {
          return { checkRunId: input.checkRunId ?? 1 };
        },
        async upsertComment() {
          return { commentId: 2 };
        },
      },
    });
    expect(result.verdictState).not.toBe("healthy");
    expect(["error", "needs_judgment"].includes(result.verdictState)).toBe(
      true,
    );
    expect(result.verdictState).toBe("error");
  });
});
