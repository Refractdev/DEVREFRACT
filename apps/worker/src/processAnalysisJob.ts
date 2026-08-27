import {
  analyzeHead,
  buildAiCodeReceipt,
  buildPublishCopy,
  computeGateEffect,
  computeVerdict,
  describeRestructureAccept,
  formatSummonReply,
  getChangeSet,
  pendingCheckCopy,
  type FileMap,
} from "@devrefract/engine";
import type { AnalysisStore } from "@devrefract/database";
import type { AnalysisJobPayload, Posture } from "@devrefract/shared";
import { DEFAULT_POSTURE } from "@devrefract/shared";
import type { GitHubCheckCopy } from "@devrefract/github";

export interface GithubPublisher {
  upsertCheck(input: {
    owner: string;
    repo: string;
    headSha: string;
    copy: GitHubCheckCopy;
    checkRunId?: number;
  }): Promise<{ checkRunId: number }>;
  upsertComment(input: {
    owner: string;
    repo: string;
    issueNumber: number;
    body: string;
    commentId?: number;
  }): Promise<{ commentId: number }>;
  replyToComment?(input: {
    owner: string;
    repo: string;
    issueNumber: number;
    body: string;
    inReplyToCommentId?: number;
  }): Promise<{ commentId: number }>;
  createBotCommit?(input: {
    owner: string;
    repo: string;
    branch: string;
    baseSha: string;
    filePath?: string;
    newContent?: string;
    files?: Array<{
      path: string;
      content?: string;
      kind?: "create" | "modify" | "delete";
    }>;
    message: string;
  }): Promise<{ commitSha: string; applied: true }>;
}

export interface ProcessAnalysisDeps {
  store: AnalysisStore;
  loadFiles: (payload: AnalysisJobPayload) => Promise<FileMap>;
  github: GithubPublisher;
  /** Base URL for finding deep links (default: http://localhost:5173) */
  webAppBaseUrl?: string;
}

export async function processAnalysisJob(
  payload: AnalysisJobPayload,
  deps: ProcessAnalysisDeps,
): Promise<{
  verdictState: string;
  instanceCount: number;
  readyCorrectionCount: number;
  gate?: string;
}> {
  const { store, loadFiles, github } = deps;
  const webAppBaseUrl =
    deps.webAppBaseUrl ??
    process.env.WEB_APP_BASE_URL ??
    "http://localhost:5173";

  const repo = await store.getRepository(payload.repositoryId);
  const posture: Posture = repo?.posture ?? DEFAULT_POSTURE;
  const installState = await store.getRepoInstallState(payload.repositoryId);

  const pub = await store.getPublication(
    payload.pullRequestId,
    payload.commitSha,
  );

  const pending = pendingCheckCopy();
  const checkPending = await github.upsertCheck({
    owner: payload.ownerLogin,
    repo: payload.repoName,
    headSha: payload.commitSha,
    copy: pending,
    checkRunId: pub?.githubCheckRunId ?? undefined,
  });
  await store.upsertPublication({
    pullRequestId: payload.pullRequestId,
    commitSha: payload.commitSha,
    githubCheckRunId: checkPending.checkRunId,
    githubCommentId: pub?.githubCommentId,
  });

  const runId = await store.createAnalysisRun({
    pullRequestId: payload.pullRequestId,
    repositoryId: payload.repositoryId,
    commitSha: payload.commitSha,
  });

  let analysisSucceeded = false;
  let instances: ReturnType<typeof analyzeHead>["instances"] = [];
  let corrections: ReturnType<typeof analyzeHead>["corrections"] = [];
  let improvementPlan: ReturnType<typeof analyzeHead>["improvementPlan"] | null =
    null;
  let understanding: ReturnType<typeof analyzeHead>["understanding"] | null =
    null;
  let catalogVersion: string | undefined;
  let errorClass: string | undefined;
  const timeoutMs = Number(process.env.ANALYSIS_TIMEOUT_MS ?? 120_000);

  // Prior fingerprints for AI Code Receipt debt delta
  const priorInstances = await store.listInstancesForPullRequest(
    payload.pullRequestId,
  );
  const priorByFp = new Map(
    priorInstances
      .filter((i) => i.fingerprint)
      .map((i) => [i.fingerprint, i]),
  );

  try {
    const files = await withTimeout(loadFiles(payload), timeoutMs, "TimeoutError");
    if (Object.keys(files).length === 0) {
      const err = new Error(
        "Empty file map — incomplete load; analysis cannot be Healthy",
      );
      err.name = "EmptyFileMapError";
      throw err;
    }
    const result = analyzeHead({
      files,
      context: {
        analysisRunId: runId,
        repositoryId: payload.repositoryId,
        pullRequestId: payload.pullRequestId,
        commitSha: payload.commitSha,
        posture,
      },
    });
    instances = result.instances;
    corrections = result.corrections;
    improvementPlan = result.improvementPlan;
    understanding = result.understanding;
    catalogVersion = result.catalogVersion;
    analysisSucceeded = true;
    await store.replaceInstances(runId, instances);
    await store.replaceCorrections(
      runId,
      corrections.map((c) => ({
        id: c.id,
        instanceId: c.instanceId,
        analysisRunId: c.analysisRunId,
        pullRequestId: c.pullRequestId,
        ready: c.ready,
        lifecycle: c.lifecycle,
        patchUnified: c.patchUnified,
        newFileContent: c.newFileContent,
        previousFileContent: c.previousFileContent,
        filePath: c.filePath,
        commitSha: c.commitSha,
        files: c.files,
        changeSetId: c.changeSetId,
      })),
      corrections.flatMap((c) => c.evidence),
    );
    await store.replaceImprovementPlan(
      runId,
      result.improvementPlan,
      payload.pullRequestId,
    );

    const changeSetIds = [
      ...new Set(
        corrections
          .map((c) => c.changeSetId)
          .filter((id): id is string => Boolean(id)),
      ),
    ];
    const changeSets = changeSetIds
      .map((id) => getChangeSet(id))
      .filter((cs): cs is NonNullable<typeof cs> => Boolean(cs));
    await store.replaceChangeSets(runId, changeSets);

    await store.writeHistoryEvent({
      repositoryId: payload.repositoryId,
      pullRequestId: payload.pullRequestId,
      type: "analysis_completed",
      payload: {
        analysisRunId: runId,
        instanceCount: instances.length,
        readyCorrectionCount: corrections.filter((c) => c.ready).length,
        catalogVersion,
        trigger: payload.trigger ?? "pull_request",
        contractViolations: result.contractViolations.length,
      },
    });
    await store.writeHistoryEvent({
      repositoryId: payload.repositoryId,
      pullRequestId: payload.pullRequestId,
      type: "improvement_proposed",
      payload: {
        planId: result.improvementPlan.id,
        stepCount: result.improvementPlan.planSteps.length,
        overallRisk: result.improvementPlan.overallRisk,
        changeSetCount: changeSets.length,
      },
    });

    await store.finishAnalysisRun(runId, {
      status: "succeeded",
      catalogVersion,
    });
  } catch (err) {
    analysisSucceeded = false;
    errorClass = err instanceof Error ? err.name : "unknown";
    await store.finishAnalysisRun(runId, {
      status: "failed",
      errorClass,
    });
  }

  const readyCorrectionCount = corrections.filter((c) => c.ready).length;
  const verdict = computeVerdict({
    pullRequestId: payload.pullRequestId,
    analysisRunId: runId,
    commitSha: payload.commitSha,
    analysisSucceeded,
    instances,
    readyCorrectionCount,
  });
  await store.upsertVerdict(verdict);

  const gateEffect = computeGateEffect({
    verdictState: verdict.state,
    posture,
    signatureIds: instances.map((i) => i.signatureId),
  });

  const currentFp = new Set(instances.map((i) => i.fingerprint));
  const previousFingerprints = [...priorByFp.keys()];
  const previousInstanceSummaries = [...priorByFp.values()]
    .filter((p) => !currentFp.has(p.fingerprint))
    .map((p) => ({
      fingerprint: p.fingerprint,
      instanceId: p.id,
      signatureId: p.signatureId,
      title: p.title,
      filePath: p.filePath,
    }));

  const receipt = buildAiCodeReceipt({
    gateEffect,
    instances,
    previousFingerprints,
    previousInstanceSummaries,
    improvementPlan,
    repositoryId: payload.repositoryId,
    webAppBaseUrl,
    understandingClaims: understanding?.claims?.map((c) => ({
      claimKey: c.claimKey,
      grade: c.grade,
      note: c.note,
    })),
  });

  const restructureAccept = describeRestructureAccept({
    improvementPlan,
    corrections,
  });

  const copy = buildPublishCopy({
    state: verdict.state,
    instances,
    installState,
    readyCorrectionCount,
    errorClass,
    improvementPlan,
    gateEffect,
    receipt,
    restructureAccept,
  });

  const latest = await store.getPublication(
    payload.pullRequestId,
    payload.commitSha,
  );

  const check = await github.upsertCheck({
    owner: payload.ownerLogin,
    repo: payload.repoName,
    headSha: payload.commitSha,
    copy: copy.check,
    checkRunId: latest?.githubCheckRunId ?? checkPending.checkRunId,
  });

  const comment = await github.upsertComment({
    owner: payload.ownerLogin,
    repo: payload.repoName,
    issueNumber: payload.githubPrNumber,
    body: copy.comment.body,
    commentId: latest?.githubCommentId ?? undefined,
  });

  await store.upsertPublication({
    pullRequestId: payload.pullRequestId,
    commitSha: payload.commitSha,
    githubCheckRunId: check.checkRunId,
    githubCommentId: comment.commentId,
    checkConclusion: copy.check.conclusion,
  });
  await store.updatePullRequestHead(payload.pullRequestId, payload.commitSha);

  if (
    payload.replyToCommentId !== undefined &&
    typeof github.replyToComment === "function"
  ) {
    await github.replyToComment({
      owner: payload.ownerLogin,
      repo: payload.repoName,
      issueNumber: payload.githubPrNumber,
      body: formatSummonReply(receipt),
      inReplyToCommentId: payload.replyToCommentId,
    });
  }

  return {
    verdictState: verdict.state,
    instanceCount: instances.length,
    readyCorrectionCount,
    gate: receipt.gate,
  };
}

function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  name: string,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      const err = new Error(`Analysis exceeded ${ms}ms`);
      err.name = name;
      reject(err);
    }, ms);
    promise.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (e) => {
        clearTimeout(timer);
        reject(e);
      },
    );
  });
}
