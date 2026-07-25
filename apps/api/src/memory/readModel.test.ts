import { describe, expect, it } from "vitest";
import { createMemoryAnalysisStore } from "@devrefract/database";
import { CONFIDENCE_COLD_START_N } from "@devrefract/shared";
import {
  createFixtureMemoryReadModel,
  createStoreMemoryReadModel,
} from "./readModel.js";

describe("memory read model", () => {
  it("stays cold-start honest when Outcomes < N", async () => {
    const prev = process.env.DEVREFRACT_MEMORY_DEMO;
    delete process.env.DEVREFRACT_MEMORY_DEMO;
    const memory = createFixtureMemoryReadModel();
    const overview = await memory.getOverview();
    expect(overview.coldStart).toBe(true);
    expect(overview.outcomeCount).toBeLessThan(CONFIDENCE_COLD_START_N);
    expect(overview.avoided).toBe(0);
    expect(overview.shipped).toBe(0);
    expect(overview.topSignatures).toEqual([]);
    expect(overview.leadSentence.toLowerCase()).toContain("not enough merge history");
    if (prev !== undefined) process.env.DEVREFRACT_MEMORY_DEMO = prev;
  });

  it("exposes Avoided vs Shipped only after cold start", async () => {
    process.env.DEVREFRACT_MEMORY_DEMO = "warm";
    const memory = createFixtureMemoryReadModel();
    const overview = await memory.getOverview();
    expect(overview.coldStart).toBe(false);
    expect(overview.outcomeCount).toBeGreaterThanOrEqual(CONFIDENCE_COLD_START_N);
    expect(overview.avoided + overview.shipped + overview.neutral).toBe(
      overview.outcomeCount,
    );
    delete process.env.DEVREFRACT_MEMORY_DEMO;
  });

  it("never presents Accept as a Web action surface", async () => {
    const memory = createFixtureMemoryReadModel();
    const account = await memory.getAccount();
    expect(account.note.toLowerCase()).toContain("github");
    expect(account.note.toLowerCase()).toContain("accept");
  });

  it("store-backed overview is cold-honest with zero Outcomes", async () => {
    const prev = process.env.DEVREFRACT_MEMORY_DEMO;
    delete process.env.DEVREFRACT_MEMORY_DEMO;
    const store = createMemoryAnalysisStore();
    const memory = createStoreMemoryReadModel(store);
    const overview = await memory.getOverview();
    expect(overview.coldStart).toBe(true);
    expect(overview.outcomeCount).toBe(0);
    expect(overview.avoided).toBe(0);
    expect(overview.shipped).toBe(0);
    if (prev !== undefined) process.env.DEVREFRACT_MEMORY_DEMO = prev;
  });

  it("store-backed listRepositories is empty without fixtures when DEMO unset", async () => {
    const prev = process.env.DEVREFRACT_MEMORY_DEMO;
    delete process.env.DEVREFRACT_MEMORY_DEMO;
    const store = createMemoryAnalysisStore();
    const memory = createStoreMemoryReadModel(store);
    const repos = await memory.listRepositories();
    expect(repos).toEqual([]);
    const account = await memory.getAccount();
    expect(account.githubConnected).toBe(false);
    if (prev !== undefined) process.env.DEVREFRACT_MEMORY_DEMO = prev;
  });

  it("store-backed repositories reflect ensureRepository", async () => {
    const prev = process.env.DEVREFRACT_MEMORY_DEMO;
    delete process.env.DEVREFRACT_MEMORY_DEMO;
    const store = createMemoryAnalysisStore();
    const inst = await store.ensureInstallation({ githubInstallationId: 1 });
    const repo = await store.ensureRepository({
      installationId: inst.installationId,
      githubRepoId: 99,
      ownerLogin: "acme",
      repoName: "app",
    });
    const memory = createStoreMemoryReadModel(store);
    const repos = await memory.listRepositories();
    expect(repos).toHaveLength(1);
    expect(repos[0]!.id).toBe(repo.repositoryId);
    expect(repos[0]!.name).toBe("app");
    expect(repos[0]!.posture).toBe("balanced");
    const checks = await memory.getMergeChecks(repo.repositoryId);
    expect(checks?.installState).toBe("installed");
    expect(checks?.requireCheckHint.toLowerCase()).toContain("installed");
    if (prev !== undefined) process.env.DEVREFRACT_MEMORY_DEMO = prev;
  });

  it("Phase G.1 — persists plan and returns integrity via API read model", async () => {
    const prev = process.env.DEVREFRACT_MEMORY_DEMO;
    delete process.env.DEVREFRACT_MEMORY_DEMO;
    const store = createMemoryAnalysisStore();
    const inst = await store.ensureInstallation({ githubInstallationId: 7 });
    const repo = await store.ensureRepository({
      installationId: inst.installationId,
      githubRepoId: 3,
      ownerLogin: "acme",
      repoName: "checkout",
    });
    const pr = await store.ensurePullRequest({
      repositoryId: repo.repositoryId,
      githubPrNumber: 9,
      headSha: "sha_g1",
    });
    const runId = await store.createAnalysisRun({
      pullRequestId: pr.pullRequestId,
      repositoryId: repo.repositoryId,
      commitSha: "sha_g1",
    });
    await store.replaceInstances(runId, [
      {
        id: "inst_sec",
        signatureId: "secret_in_source",
        analysisRunId: runId,
        repositoryId: repo.repositoryId,
        pullRequestId: pr.pullRequestId,
        act: "advise",
        filePath: "src/config/api.ts",
        startLine: 1,
        endLine: 2,
        status: "open",
        fingerprint: "fp_sec",
        title: "Hardcoded secret detected in source",
        confidence: 91,
      },
    ]);
    await store.replaceImprovementPlan(runId, {
      id: "plan_g1",
      repositoryId: repo.repositoryId,
      createdAt: "2026-07-22T18:00:00.000Z",
      status: "ready_for_review",
      scope: "head",
      summary: "Remediate security integrity in Checkout.",
      instanceIds: ["inst_sec"],
      domains: ["Checkout"],
      planSteps: [
        {
          id: "step_1",
          order: 1,
          title: "Remediate security integrity issues in Checkout",
          description: "Move secret to environment configuration.",
          instanceIds: ["inst_sec"],
          act: "advise",
          affectedFiles: ["src/config/api.ts"],
          affectedDomains: ["Checkout"],
          risk: "high",
          confidence: 88,
          evidence: {
            supportingInstances: ["inst_sec"],
            supportingEvidence: ["secret pattern"],
            confidenceFactors: ["security_domain"],
            uncertainties: ["Deployment context unknown"],
          },
          dependencies: [],
          validationRequirements: ["manual_review"],
        },
      ],
      overallRisk: "high",
      overallConfidence: 85,
      evidence: {
        supportingInstances: ["inst_sec"],
        supportingEvidence: [],
        confidenceFactors: [],
        uncertainties: ["Deployment context unknown"],
      },
    }, pr.pullRequestId);

    const memory = createStoreMemoryReadModel(store);
    const plan = await memory.getLatestPlan(repo.repositoryId);
    expect(plan).not.toBeNull();
    expect(plan!.summary).toContain("security");
    expect(plan!.steps[0]!.evidence.uncertainties[0]).toContain("Deployment");
    expect(plan!.steps[0]!.recommendedAction.toLowerCase()).toContain(
      "cannot safely apply",
    );
    expect(plan!.steps[0]!.canPrepare).toBe(false);

    const integrity = await memory.getRepositoryIntegrity(repo.repositoryId);
    expect(integrity).not.toBeNull();
    expect(integrity!.securityFindingCount).toBe(1);
    expect(integrity!.latestPlan?.id).toBe("plan_g1");
    expect(integrity!.attentionAreas.some((a) => a.kind === "security")).toBe(
      true,
    );

    const missing = await memory.getRepositoryIntegrity("repo_missing");
    expect(missing).toBeNull();

    if (prev !== undefined) process.env.DEVREFRACT_MEMORY_DEMO = prev;
  });
});
