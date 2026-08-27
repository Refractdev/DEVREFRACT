/**
 * Phase G.2 — product loop: connect → plan → prepare → Accept preference → history honesty.
 */
import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { createMemoryAnalysisStore } from "@devrefract/database";
import type { ChangeSet, ImprovementPlan, Instance } from "@devrefract/shared";
import { assessPrepareCapability } from "@devrefract/shared";
import { ingestCheckRunAction } from "../ingestPullRequest.js";
import { registerProductRoutes } from "./productRoutes.js";
import { createStoreMemoryReadModel } from "./readModel.js";

async function buildApp() {
  const store = createMemoryAnalysisStore();
  const memory = createStoreMemoryReadModel(store);
  const app = Fastify({ logger: false });
  app.addContentTypeParser(
    "application/json",
    { parseAs: "buffer" },
    (_req, body, done) => {
      done(null, body);
    },
  );
  await registerProductRoutes(app, store, memory);
  await app.ready();
  return { app, store, memory };
}

function basePlan(repoId: string, steps: ImprovementPlan["planSteps"]): ImprovementPlan {
  return {
    id: "plan_g2",
    repositoryId: repoId,
    createdAt: "2026-07-22T12:00:00.000Z",
    status: "ready_for_review",
    scope: "head",
    summary: "Ordered integrity improvements",
    instanceIds: steps.flatMap((s) => s.instanceIds),
    domains: ["ui"],
    planSteps: steps,
    overallRisk: "medium",
    overallConfidence: 72,
    evidence: {
      supportingInstances: [],
      supportingEvidence: ["Analysis Evidence"],
      confidenceFactors: ["packaged Correct when ready"],
      uncertainties: [],
    },
  };
}

describe("Phase G.2 product workflow", () => {
  it("1–3: connect repositories, persist analysis plan, retrieve plan", async () => {
    const { app, store, memory } = await buildApp();

    const missingInstall = await app.inject({
      method: "POST",
      url: "/v1/repositories/connect",
      headers: { "content-type": "application/json" },
      payload: JSON.stringify({
        repositories: [{ ownerLogin: "acme", repoName: "checkout-web" }],
      }),
    });
    expect(missingInstall.statusCode).toBe(400);

    const connect = await app.inject({
      method: "POST",
      url: "/v1/repositories/connect",
      headers: { "content-type": "application/json" },
      payload: JSON.stringify({
        githubInstallationId: 42,
        accountLogin: "acme",
        repositories: [{ ownerLogin: "acme", repoName: "checkout-web" }],
      }),
    });
    expect(connect.statusCode).toBe(200);
    const connected = connect.json() as {
      repositories: Array<{ repositoryId: string; fullName: string }>;
      note: string;
    };
    expect(connected.repositories).toHaveLength(1);
    expect(connected.repositories[0]!.fullName).toBe("acme/checkout-web");
    expect(connected.note.toLowerCase()).toContain("repositor");

    const repoId = connected.repositories[0]!.repositoryId;
    const repos = await store.listRepositories();
    expect(repos.some((r) => r.id === repoId)).toBe(true);

    const eventsAfterConnect = await store.listHistoryEvents(repoId);
    expect(eventsAfterConnect.some((e) => e.type === "repository_connected")).toBe(
      true,
    );

    const pr = await store.ensurePullRequest({
      repositoryId: repoId,
      githubPrNumber: 7,
      headSha: "sha_head",
    });
    const runId = await store.createAnalysisRun({
      pullRequestId: pr.pullRequestId,
      repositoryId: repoId,
      commitSha: "sha_head",
    });

    const instance: Instance = {
      id: "inst_1",
      signatureId: "effect_deps_gap",
      repositoryId: repoId,
      pullRequestId: pr.pullRequestId,
      analysisRunId: runId,
      filePath: "src/App.tsx",
      startLine: 1,
      endLine: 10,
      fingerprint: "fp1",
      act: "correct",
      status: "open",
      confidence: 80,
      title: "Missing effect deps",
      evidenceFactors: [
        {
          kind: "positive",
          source: "ast",
          summary: "hook deps incomplete",
        },
      ],
      uncertaintyFactors: [],
    };
    await store.replaceInstances(runId, [instance]);
    await store.replaceCorrections(
      runId,
      [
        {
          id: "corr_1",
          instanceId: "inst_1",
          analysisRunId: runId,
          pullRequestId: pr.pullRequestId,
          ready: true,
          lifecycle: "available",
          patchUnified: "diff",
          newFileContent: "fixed",
          previousFileContent: "old",
          filePath: "src/App.tsx",
          commitSha: "sha_head",
          changeSetId: "cs_1",
          files: [
            {
              path: "src/App.tsx",
              newContent: "fixed",
              previousContent: "old",
              kind: "modify",
            },
          ],
        },
      ],
      [],
    );

    const changeSet: ChangeSet = {
      id: "cs_1",
      planStepId: "step_1",
      affectedFiles: ["src/App.tsx"],
      operations: [
        {
          path: "src/App.tsx",
          kind: "modify",
          afterContent: "fixed",
          beforeContent: "old",
        },
      ],
      blastRadius: { files: ["src/App.tsx"], modules: [], dependents: [] },
      confidence: 80,
      evidence: {
        supportingInstances: ["inst_1"],
        supportingEvidence: ["effect_deps_gap Evidence"],
        confidenceFactors: ["deterministic transform"],
        uncertainties: [],
      },
      validationRequirements: ["typecheck", "project_validate"],
      status: "draft",
      correctionId: "corr_1",
      kind: "multi_file_correct",
      summary: "Fix effect dependency array",
    };
    await store.replaceChangeSets(runId, [changeSet]);

    await store.replaceImprovementPlan(
      runId,
      basePlan(repoId, [
        {
          id: "step_1",
          order: 1,
          title: "Fix effect deps",
          description: "Complete dependency array",
          act: "correct",
          risk: "low",
          confidence: 80,
          affectedDomains: ["ui"],
          affectedFiles: ["src/App.tsx"],
          instanceIds: ["inst_1"],
          correctionId: "corr_1",
          changeSetId: "cs_1",
          dependencies: [],
          evidence: {
            supportingInstances: ["inst_1"],
            supportingEvidence: ["effect_deps_gap Evidence"],
            confidenceFactors: ["packaged"],
            uncertainties: [],
          },
          validationRequirements: ["typecheck"],
        },
      ]),
      pr.pullRequestId,
    );
    await store.writeHistoryEvent({
      repositoryId: repoId,
      pullRequestId: pr.pullRequestId,
      type: "analysis_completed",
      payload: { instanceCount: 1, analysisRunId: runId },
    });
    await store.writeHistoryEvent({
      repositoryId: repoId,
      pullRequestId: pr.pullRequestId,
      type: "improvement_proposed",
      payload: { stepCount: 1, planId: "plan_g2" },
    });

    const plan = await memory.getLatestPlan(repoId);
    expect(plan).not.toBeNull();
    expect(plan!.steps).toHaveLength(1);
    expect(plan!.steps[0]!.canPrepare).toBe(true);
    expect(plan!.steps[0]!.prepareStatus).toBe("ready");

    const getPlan = await app.inject({
      method: "GET",
      url: `/v1/memory/repositories/${repoId}/plan/steps/step_1`,
    });
    expect(getPlan.statusCode).toBe(200);
    expect(getPlan.json().canPrepare).toBe(true);

    await app.close();
  });

  it("4–6: select step, prepare ChangeSet, Accept prefers prepared", async () => {
    const { app, store } = await buildApp();

    const install = await store.ensureInstallation({
      githubInstallationId: 99,
      accountLogin: "acme",
    });
    const repo = await store.ensureRepository({
      installationId: install.installationId,
      githubRepoId: 5001,
      ownerLogin: "acme",
      repoName: "app",
    });
    const pr = await store.ensurePullRequest({
      repositoryId: repo.repositoryId,
      githubPrNumber: 3,
      headSha: "abc123",
    });
    const runId = await store.createAnalysisRun({
      pullRequestId: pr.pullRequestId,
      repositoryId: repo.repositoryId,
      commitSha: "abc123",
    });

    await store.replaceCorrections(
      runId,
      [
        {
          id: "corr_primary",
          instanceId: "inst_a",
          analysisRunId: runId,
          pullRequestId: pr.pullRequestId,
          ready: true,
          lifecycle: "available",
          patchUnified: "d1",
          newFileContent: "a",
          filePath: "src/a.tsx",
          commitSha: "abc123",
          changeSetId: "cs_primary",
          files: [
            { path: "src/a.tsx", newContent: "a", kind: "modify" },
            { path: "src/hooks/useA.ts", newContent: "hook", kind: "create" },
          ],
        },
        {
          id: "corr_other",
          instanceId: "inst_b",
          analysisRunId: runId,
          pullRequestId: pr.pullRequestId,
          ready: true,
          lifecycle: "available",
          patchUnified: "d2",
          newFileContent: "b",
          filePath: "src/b.tsx",
          commitSha: "abc123",
        },
      ],
      [],
    );
    await store.replaceChangeSets(runId, [
      {
        id: "cs_primary",
        planStepId: "step_prep",
        affectedFiles: ["src/a.tsx", "src/hooks/useA.ts"],
        operations: [
          { path: "src/a.tsx", kind: "modify" },
          { path: "src/hooks/useA.ts", kind: "create" },
        ],
        blastRadius: {
          files: ["src/a.tsx", "src/hooks/useA.ts"],
          modules: [],
          dependents: [],
        },
        confidence: 77,
        evidence: {
          supportingInstances: ["inst_a"],
          supportingEvidence: ["extract hook Evidence"],
          confidenceFactors: ["deterministic"],
          uncertainties: ["Import graph not fully proven"],
        },
        validationRequirements: ["typecheck", "project_validate"],
        status: "draft",
        correctionId: "corr_primary",
        kind: "extract_shared_utility",
        summary: "Move data fetching logic away from UI",
      },
    ]);
    await store.replaceImprovementPlan(
      runId,
      basePlan(repo.repositoryId, [
        {
          id: "step_prep",
          order: 1,
          title: "Extract hook",
          description: "Move fetching out of UI",
          act: "correct",
          risk: "medium",
          confidence: 77,
          affectedDomains: ["ui"],
          affectedFiles: ["src/a.tsx", "src/hooks/useA.ts"],
          instanceIds: ["inst_a"],
          correctionId: "corr_primary",
          changeSetId: "cs_primary",
          dependencies: [],
          evidence: {
            supportingInstances: ["inst_a"],
            supportingEvidence: ["extract hook Evidence"],
            confidenceFactors: [],
            uncertainties: ["Import graph not fully proven"],
          },
          validationRequirements: ["typecheck"],
        },
      ]),
      pr.pullRequestId,
    );

    const prepare = await app.inject({
      method: "POST",
      url: `/v1/memory/repositories/${repo.repositoryId}/plan/steps/step_prep/prepare`,
      headers: { "content-type": "application/json" },
      payload: Buffer.from("{}"),
    });
    expect(prepare.statusCode).toBe(200);
    const prepared = prepare.json() as {
      prepared: boolean;
      preview?: {
        summary: string;
        files: Array<{ path: string; kind: string }>;
        confidence: number;
        validationRequirements: string[];
      };
    };
    expect(prepared.prepared).toBe(true);
    expect(prepared.preview?.summary).toContain("Move data fetching");
    expect(prepared.preview?.confidence).toBe(77);
    expect(
      prepared.preview?.files.some(
        (f) => f.path === "src/hooks/useA.ts" && f.kind === "create",
      ),
    ).toBe(true);
    expect(prepared.preview?.validationRequirements).toContain("project_validate");

    const preparedId = await store.getPreparedCorrectionId(pr.pullRequestId);
    expect(preparedId).toBe("corr_primary");

    const accept = await ingestCheckRunAction(
      store,
      {
        action: "requested_action",
        requested_action: { identifier: "accept_correction" },
        check_run: {
          head_sha: "abc123",
          pull_requests: [{ number: 3, head: { ref: "feat/extract" } }],
        },
        repository: {
          id: 5001,
          name: "app",
          owner: { login: "acme" },
        },
        installation: { id: 99 },
        sender: { login: "reviewer" },
      },
      "delivery_accept_1",
    );
    expect(accept.enqueued).toBe(true);
    const job = await store.claimJob("test");
    expect(job?.payload.type).toBe("apply_correction");
    expect(
      job?.payload.type === "apply_correction"
        ? job.payload.correctionId
        : null,
    ).toBe("corr_primary");
    expect(await store.getPreparedCorrectionId(pr.pullRequestId)).toBeNull();

    const history = await store.listHistoryEvents(repo.repositoryId);
    expect(history.some((e) => e.type === "plan_step_prepared")).toBe(true);
    expect(history.some((e) => e.type === "change_approved")).toBe(true);

    await app.close();
  });

  it("7–8: validation success / failure events recorded honestly", async () => {
    const store = createMemoryAnalysisStore();
    const install = await store.ensureInstallation({ githubInstallationId: 1 });
    const repo = await store.ensureRepository({
      installationId: install.installationId,
      githubRepoId: 1,
      ownerLogin: "o",
      repoName: "r",
    });
    const pr = await store.ensurePullRequest({
      repositoryId: repo.repositoryId,
      githubPrNumber: 1,
      headSha: "s",
    });

    await store.writeHistoryEvent({
      repositoryId: repo.repositoryId,
      pullRequestId: pr.pullRequestId,
      type: "correction_verified",
      payload: { correctionId: "c1" },
    });
    await store.writeHistoryEvent({
      repositoryId: repo.repositoryId,
      pullRequestId: pr.pullRequestId,
      type: "improvement_completed",
      payload: { correctionId: "c1" },
    });
    await store.writeHistoryEvent({
      repositoryId: repo.repositoryId,
      pullRequestId: pr.pullRequestId,
      type: "correction_validation_failed",
      payload: { correctionId: "c2" },
    });
    await store.writeHistoryEvent({
      repositoryId: repo.repositoryId,
      pullRequestId: pr.pullRequestId,
      type: "correction_rolled_back",
      payload: { correctionId: "c2" },
    });

    const events = await store.listHistoryEvents(repo.repositoryId);
    const types = events.map((e) => e.type);
    expect(types).toContain("improvement_completed");
    expect(types).toContain("correction_rolled_back");
    expect(types).not.toContain("fake_health_score");
  });

  it("9–10: history creation + honesty when no safe Correct", async () => {
    const { app, store } = await buildApp();
    const install = await store.ensureInstallation({ githubInstallationId: 2 });
    const repo = await store.ensureRepository({
      installationId: install.installationId,
      githubRepoId: 2,
      ownerLogin: "o",
      repoName: "sec",
    });
    const runId = await store.createAnalysisRun({
      pullRequestId: "pr_sec",
      repositoryId: repo.repositoryId,
      commitSha: "secsha",
    });
    await store.replaceImprovementPlan(
      runId,
      basePlan(repo.repositoryId, [
        {
          id: "step_advise",
          order: 1,
          title: "Rotate leaked secret",
          description: "Secret in source — manual remediation",
          act: "advise",
          risk: "high",
          confidence: 90,
          affectedDomains: ["security"],
          affectedFiles: ["src/config.ts"],
          instanceIds: ["inst_sec"],
          dependencies: [],
          evidence: {
            supportingInstances: ["inst_sec"],
            supportingEvidence: ["secret_in_source"],
            confidenceFactors: ["literal match"],
            uncertainties: ["Cannot auto-rotate"],
          },
          validationRequirements: [],
        },
      ]),
    );

    const prep = assessPrepareCapability({
      step: {
        id: "step_advise",
        order: 1,
        title: "Rotate leaked secret",
        description: "Secret in source",
        act: "advise",
        risk: "high",
        confidence: 90,
        affectedDomains: ["security"],
        affectedFiles: ["src/config.ts"],
        instanceIds: ["inst_sec"],
        dependencies: [],
        evidence: {
          supportingInstances: [],
          supportingEvidence: [],
          confidenceFactors: [],
          uncertainties: [],
        },
        validationRequirements: [],
      },
    });
    expect(prep.canPrepare).toBe(false);
    expect(prep.cannotPrepareReason).toMatch(/cannot safely apply/i);

    const res = await app.inject({
      method: "POST",
      url: `/v1/memory/repositories/${repo.repositoryId}/plan/steps/step_advise/prepare`,
      headers: { "content-type": "application/json" },
      payload: Buffer.from("{}"),
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { prepared: boolean; reason?: string };
    expect(body.prepared).toBe(false);
    expect(body.reason?.toLowerCase()).toContain("cannot safely apply");

    const events = await app.inject({
      method: "GET",
      url: `/v1/memory/repositories/${repo.repositoryId}/events`,
    });
    expect(events.statusCode).toBe(200);

    await app.close();
  });
});
