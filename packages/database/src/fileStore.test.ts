import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createFileAnalysisStore } from "./fileStore.js";
import { CONFIDENCE_COLD_START_N } from "@devrefract/shared";

describe("file analysis store", () => {
  const dirs: string[] = [];

  afterEach(() => {
    for (const d of dirs) {
      try {
        rmSync(d, { recursive: true, force: true });
      } catch {
        /* ignore */
      }
    }
    dirs.length = 0;
  });

  it("shares jobs and outcomes across store instances on the same path", async () => {
    const dir = mkdtempSync(join(tmpdir(), "devrefract-store-"));
    dirs.push(dir);
    const path = join(dir, "local-store.json");

    const api = createFileAnalysisStore(path);
    const worker = createFileAnalysisStore(path);

    const inst = await api.ensureInstallation({ githubInstallationId: 42 });
    const repo = await api.ensureRepository({
      installationId: inst.installationId,
      githubRepoId: 7,
      ownerLogin: "acme",
      repoName: "app",
    });
    await api.enqueueJob({
      type: "analyze_pull_request",
      repositoryId: repo.repositoryId,
      pullRequestId: "pr_1",
      commitSha: "sha1",
      githubPrNumber: 1,
      installationId: inst.installationId,
      githubInstallationId: 42,
      ownerLogin: "acme",
      repoName: "app",
    });

    const job = await worker.claimJob("worker_test");
    expect(job).not.toBeNull();
    expect(job!.type).toBe("analyze_pull_request");
    await worker.completeJob(job!.id, "succeeded");

    const outcomes = [];
    for (let i = 0; i < CONFIDENCE_COLD_START_N; i++) {
      outcomes.push({
        id: `out_${i}`,
        repositoryId: repo.repositoryId,
        pullRequestId: `pr_${i}`,
        instanceId: `inst_${i}`,
        signatureId: "effect_deps_gap",
        polarity: "avoided" as const,
        mergedAt: new Date(2026, 6, 10 + i).toISOString(),
      });
    }
    await worker.writeOutcomes(outcomes);

    const listed = await api.listOutcomes();
    expect(listed.length).toBe(CONFIDENCE_COLD_START_N);
    const repos = await api.listRepositories();
    expect(repos).toHaveLength(1);
    expect(repos[0]!.repoName).toBe("app");
  });

  it("Phase G.1 — persists ImprovementPlan across file store instances", async () => {
    const dir = mkdtempSync(join(tmpdir(), "devrefract-plan-"));
    dirs.push(dir);
    const path = join(dir, "local-store.json");

    const writer = createFileAnalysisStore(path);
    const inst = await writer.ensureInstallation({ githubInstallationId: 1 });
    const repo = await writer.ensureRepository({
      installationId: inst.installationId,
      githubRepoId: 2,
      ownerLogin: "acme",
      repoName: "app",
    });
    const runId = await writer.createAnalysisRun({
      pullRequestId: "pr_plan",
      repositoryId: repo.repositoryId,
      commitSha: "sha",
    });
    await writer.replaceImprovementPlan(runId, {
      id: "plan_file",
      repositoryId: repo.repositoryId,
      createdAt: "2026-07-22T10:00:00.000Z",
      status: "ready_for_review",
      scope: "head",
      summary: "File-backed plan",
      instanceIds: [],
      domains: [],
      planSteps: [],
      overallRisk: "low",
      overallConfidence: 60,
      evidence: {
        supportingInstances: [],
        supportingEvidence: [],
        confidenceFactors: [],
        uncertainties: ["No findings"],
      },
    });

    const reader = createFileAnalysisStore(path);
    const plan = await reader.getLatestPlan(repo.repositoryId);
    expect(plan).not.toBeNull();
    expect(plan!.plan.id).toBe("plan_file");
    expect(plan!.plan.evidence.uncertainties).toContain("No findings");
  });

  it("Phase G.2 — persists ChangeSets and prepared Correction across file store", async () => {
    const dir = mkdtempSync(join(tmpdir(), "devrefract-cs-"));
    dirs.push(dir);
    const path = join(dir, "local-store.json");

    const writer = createFileAnalysisStore(path);
    const inst = await writer.ensureInstallation({ githubInstallationId: 1 });
    const repo = await writer.ensureRepository({
      installationId: inst.installationId,
      githubRepoId: 2,
      ownerLogin: "acme",
      repoName: "app",
    });
    const pr = await writer.ensurePullRequest({
      repositoryId: repo.repositoryId,
      githubPrNumber: 1,
      headSha: "sha",
    });
    const runId = await writer.createAnalysisRun({
      pullRequestId: pr.pullRequestId,
      repositoryId: repo.repositoryId,
      commitSha: "sha",
    });
    await writer.replaceCorrections(
      runId,
      [
        {
          id: "corr_cs",
          instanceId: "i1",
          analysisRunId: runId,
          pullRequestId: pr.pullRequestId,
          ready: true,
          lifecycle: "available",
          patchUnified: "d",
          newFileContent: "n",
          filePath: "a.ts",
          commitSha: "sha",
          changeSetId: "cs_file",
          files: [
            { path: "a.ts", newContent: "n", kind: "modify" },
            { path: "b.ts", newContent: "nb", kind: "create" },
          ],
        },
      ],
      [],
    );
    await writer.replaceChangeSets(runId, [
      {
        id: "cs_file",
        affectedFiles: ["a.ts", "b.ts"],
        operations: [
          { path: "a.ts", kind: "modify" },
          { path: "b.ts", kind: "create" },
        ],
        blastRadius: { files: ["a.ts", "b.ts"], modules: [], dependents: [] },
        confidence: 70,
        evidence: {
          supportingInstances: [],
          supportingEvidence: ["file store"],
          confidenceFactors: [],
          uncertainties: [],
        },
        validationRequirements: ["typecheck"],
        status: "draft",
        correctionId: "corr_cs",
        kind: "multi_file_correct",
        summary: "Multi-file Correct",
      },
    ]);
    await writer.setPreparedCorrection(pr.pullRequestId, "corr_cs");
    await writer.writeHistoryEvent({
      repositoryId: repo.repositoryId,
      pullRequestId: pr.pullRequestId,
      type: "plan_step_prepared",
      payload: { correctionId: "corr_cs" },
    });

    const reader = createFileAnalysisStore(path);
    const cs = await reader.getStoredChangeSet("cs_file");
    expect(cs?.operations).toHaveLength(2);
    expect(await reader.getPreparedCorrectionId(pr.pullRequestId)).toBe("corr_cs");
    const events = await reader.listHistoryEvents(repo.repositoryId);
    expect(events.some((e) => e.type === "plan_step_prepared")).toBe(true);
  });
});
