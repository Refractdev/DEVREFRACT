import {
  CONFIDENCE_COLD_START_N,
  buildRepositoryIntegrity,
  toMemoryImprovementPlan,
  type MemoryAccount,
  type MemoryHistory,
  type MemoryImprovementPlan,
  type MemoryMergeChecks,
  type MemoryOverview,
  type MemoryOutcomeRow,
  type MemoryRepository,
  type MemoryRepositoryIntegrity,
  type OutcomePolarity,
} from "@devrefract/shared";
import type { AnalysisStore } from "@devrefract/database";

/** Demo seed when DEMO mode is on — Outcomes < cold-start N (honest) */
const FIXTURE_REPOS: MemoryRepository[] = [
  {
    id: "repo_demo_1",
    ownerLogin: "acme",
    name: "checkout-web",
    installState: "installed",
    posture: "balanced",
    attention: "corrections_ready",
    openPrCount: 1,
  },
  {
    id: "repo_demo_2",
    ownerLogin: "acme",
    name: "billing-api",
    installState: "installed",
    posture: "balanced",
    attention: "none",
    openPrCount: 0,
  },
];

/** Mutate demo fixtures when Settings levers change (DEMO memory mode). */
export function updateFixtureRepositorySettings(
  repositoryId: string,
  patch: {
    posture?: import("@devrefract/shared").Posture;
    installState?: import("@devrefract/shared").InstallState;
  },
): MemoryRepository | null {
  const repo = FIXTURE_REPOS.find((r) => r.id === repositoryId);
  if (!repo) return null;
  if (patch.posture) repo.posture = patch.posture;
  if (patch.installState) repo.installState = patch.installState;
  return { ...repo };
}

const FIXTURE_OUTCOMES_COLD: MemoryOutcomeRow[] = [
  {
    id: "out_1",
    repositoryId: "repo_demo_1",
    pullRequestId: "pr_1",
    instanceId: "inst_1",
    signatureId: "effect_deps_gap",
    polarity: "avoided",
    mergedAt: "2026-07-10T12:00:00.000Z",
  },
  {
    id: "out_2",
    repositoryId: "repo_demo_1",
    pullRequestId: "pr_2",
    instanceId: "inst_2",
    signatureId: "fetch_in_component",
    polarity: "shipped",
    mergedAt: "2026-07-12T09:00:00.000Z",
  },
];

/** Optional warm demo (N ≥ cold start) — enable with DEVREFRACT_MEMORY_DEMO=warm */
const FIXTURE_OUTCOMES_WARM: MemoryOutcomeRow[] = [
  ...FIXTURE_OUTCOMES_COLD,
  {
    id: "out_3",
    repositoryId: "repo_demo_1",
    pullRequestId: "pr_3",
    instanceId: "inst_3",
    signatureId: "effect_deps_gap",
    polarity: "avoided",
    mergedAt: "2026-07-13T10:00:00.000Z",
  },
  {
    id: "out_4",
    repositoryId: "repo_demo_2",
    pullRequestId: "pr_4",
    instanceId: "inst_4",
    signatureId: "effect_deps_gap",
    polarity: "avoided",
    mergedAt: "2026-07-14T11:00:00.000Z",
  },
  {
    id: "out_5",
    repositoryId: "repo_demo_1",
    pullRequestId: "pr_5",
    instanceId: "inst_5",
    signatureId: "fetch_in_component",
    polarity: "neutral",
    mergedAt: "2026-07-15T08:00:00.000Z",
  },
  {
    id: "out_6",
    repositoryId: "repo_demo_2",
    pullRequestId: "pr_6",
    instanceId: "inst_6",
    signatureId: "effect_deps_gap",
    polarity: "shipped",
    mergedAt: "2026-07-15T16:00:00.000Z",
  },
];

export interface MemoryReadModel {
  listRepositories(
    ownerUserId?: string,
    githubInstallationId?: number,
  ): Promise<MemoryRepository[]>;
  getOverview(
    ownerUserId?: string,
    githubInstallationId?: number,
  ): Promise<MemoryOverview>;
  getHistory(repositoryId: string): Promise<MemoryHistory>;
  getMergeChecks(repositoryId: string): Promise<MemoryMergeChecks | null>;
  getAccount(
    ownerUserId?: string,
    githubInstallationId?: number,
  ): Promise<MemoryAccount>;
  /** Phase G.1 */
  getLatestPlan(repositoryId: string): Promise<MemoryImprovementPlan | null>;
  getRepositoryIntegrity(
    repositoryId: string,
  ): Promise<MemoryRepositoryIntegrity | null>;
}

function fixtureOutcomes(): MemoryOutcomeRow[] {
  return process.env.DEVREFRACT_MEMORY_DEMO === "warm"
    ? FIXTURE_OUTCOMES_WARM
    : FIXTURE_OUTCOMES_COLD;
}

export function buildOverview(rows: MemoryOutcomeRow[]): MemoryOverview {
  const outcomeCount = rows.length;
  const coldStart = outcomeCount < CONFIDENCE_COLD_START_N;
  let avoided = 0;
  let shipped = 0;
  let neutral = 0;
  const sigCounts = new Map<string, number>();

  for (const r of rows) {
    if (r.polarity === "avoided") avoided++;
    else if (r.polarity === "shipped") shipped++;
    else neutral++;
    if (r.polarity === "avoided" || r.polarity === "shipped") {
      sigCounts.set(r.signatureId, (sigCounts.get(r.signatureId) ?? 0) + 1);
    }
  }

  const topSignatures = [...sigCounts.entries()]
    .map(([signatureId, count]) => ({ signatureId, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  let leadSentence: string;
  if (coldStart) {
    leadSentence = `Not enough merge history yet (${outcomeCount} of ${CONFIDENCE_COLD_START_N} Outcomes). Install on a repo and ship a few analyzed PRs — Accept stays on GitHub.`;
  } else if (avoided >= shipped) {
    leadSentence =
      "Recent merges show more structural Signature debt Avoided than Shipped.";
  } else {
    leadSentence =
      "Recent merges still Ship open Signature instances more often than they Avoid them.";
  }

  return {
    coldStart,
    coldStartN: CONFIDENCE_COLD_START_N,
    outcomeCount,
    avoided: coldStart ? 0 : avoided,
    shipped: coldStart ? 0 : shipped,
    neutral: coldStart ? 0 : neutral,
    topSignatures: coldStart ? [] : topSignatures,
    leadSentence,
  };
}

/**
 * Fixture-backed memory reads for local demo.
 * Does not invent scores. Accept remains on GitHub.
 */
export function createFixtureMemoryReadModel(): MemoryReadModel {
  return {
    async listRepositories() {
      return FIXTURE_REPOS;
    },
    async getOverview() {
      return buildOverview(fixtureOutcomes());
    },
    async getHistory(repositoryId) {
      return {
        repositoryId,
        rows: fixtureOutcomes().filter((o) => o.repositoryId === repositoryId),
      };
    },
    async getMergeChecks(repositoryId) {
      const repo = FIXTURE_REPOS.find((r) => r.id === repositoryId);
      if (!repo) return null;
      return {
        repositoryId,
        installState: repo.installState,
        posture: repo.posture,
        requireCheckHint:
          repo.installState === "enforced"
            ? "Enforced — the DevRefract check is required on this repository."
            : "Installed — analyzes and reports. Not claiming merge protection. Use GitHub branch protection to Require the DevRefract check when ready.",
      };
    },
    async getAccount() {
      return {
        displayName: "Local developer",
        githubConnected: true,
        note: "Account is a thin utility surface. Accept / Dismiss stay on GitHub — never required here.",
      };
    },
    async getLatestPlan() {
      return null;
    },
    async getRepositoryIntegrity(repositoryId) {
      const repo = FIXTURE_REPOS.find((r) => r.id === repositoryId);
      if (!repo) return null;
      return buildRepositoryIntegrity({
        repositoryId: repo.id,
        ownerLogin: repo.ownerLogin,
        name: repo.name,
        openInstances: [],
        correctReadyCount: 0,
        latestPlan: null,
      });
    },
  };
}

function toMemoryRow(o: {
  id: string;
  repositoryId: string;
  pullRequestId: string;
  instanceId: string;
  signatureId: string;
  polarity: OutcomePolarity;
  mergedAt: string;
}): MemoryOutcomeRow {
  return {
    id: o.id,
    repositoryId: o.repositoryId,
    pullRequestId: o.pullRequestId,
    instanceId: o.instanceId,
    signatureId: o.signatureId,
    polarity: o.polarity,
    mergedAt: o.mergedAt,
  };
}

/**
 * Store-backed memory. Empty Outcomes ⇒ honest cold start (not fake fixtures).
 * Fixtures only when DEVREFRACT_MEMORY_DEMO is set (local UX demo).
 */
export function createStoreMemoryReadModel(
  store: AnalysisStore,
): MemoryReadModel {
  const fixtures = createFixtureMemoryReadModel();
  const demo = Boolean(process.env.DEVREFRACT_MEMORY_DEMO);

  return {
    async listRepositories(ownerUserId, githubInstallationId) {
      if (demo) return fixtures.listRepositories();
      const repos = ownerUserId
        ? await store.listRepositoriesForOwner(ownerUserId, githubInstallationId)
        : await store.listRepositories();
      const out: MemoryRepository[] = [];
      for (const r of repos) {
        const [attention, openPrCount] = await Promise.all([
          store.getRepositoryAttention(r.id),
          store.countPullRequests(r.id),
        ]);
        out.push({
          id: r.id,
          ownerLogin: r.ownerLogin,
          name: r.repoName,
          installState: r.installState,
          posture: r.posture,
          attention,
          openPrCount,
        });
      }
      return out;
    },
    async getOverview(ownerUserId, githubInstallationId) {
      if (demo) return fixtures.getOverview();
      if (ownerUserId) {
        const repos = await store.listRepositoriesForOwner(
          ownerUserId,
          githubInstallationId,
        );
        const ids = new Set(repos.map((r) => r.id));
        const outcomes = (await store.listOutcomes()).filter((o) =>
          ids.has(o.repositoryId),
        );
        return buildOverview(outcomes.map(toMemoryRow));
      }
      const outcomes = await store.listOutcomes();
      return buildOverview(outcomes.map(toMemoryRow));
    },
    async getHistory(repositoryId) {
      if (demo) return fixtures.getHistory(repositoryId);
      const outcomes = await store.listOutcomes(repositoryId);
      return {
        repositoryId,
        rows: outcomes.map(toMemoryRow),
      };
    },
    async getMergeChecks(repositoryId) {
      if (demo) return fixtures.getMergeChecks(repositoryId);
      const repo = await store.getRepository(repositoryId);
      if (!repo) return null;
      return {
        repositoryId,
        installState: repo.installState,
        posture: repo.posture,
        requireCheckHint:
          repo.installState === "enforced"
            ? "Enforced — the DevRefract check is required on this repository."
            : "Installed — analyzes and reports. Not claiming merge protection. Use GitHub branch protection to Require the DevRefract check when ready.",
      };
    },
    async getAccount(ownerUserId, githubInstallationId) {
      if (demo) return fixtures.getAccount();
      const repos = ownerUserId
        ? await store.listRepositoriesForOwner(ownerUserId, githubInstallationId)
        : await store.listRepositories();
      return {
        displayName: "Local developer",
        githubConnected: repos.length > 0,
        note:
          repos.length > 0
            ? "Local store has repositories. Accept / Dismiss stay on GitHub."
            : "No repositories in the local store yet. Connect via install or seed the store.",
      };
    },
    async getLatestPlan(repositoryId) {
      if (demo) return fixtures.getLatestPlan(repositoryId);
      const stored = await store.getLatestPlan(repositoryId);
      if (!stored) return null;
      const prepareByCorrection = new Map<
        string,
        { ready: boolean; lifecycle: string }
      >();
      for (const step of stored.plan.planSteps) {
        if (!step.correctionId) continue;
        const c = await store.getCorrection(step.correctionId);
        if (c) {
          prepareByCorrection.set(c.id, {
            ready: c.ready,
            lifecycle: c.lifecycle,
          });
        }
      }
      return toMemoryImprovementPlan(
        stored.plan,
        stored.analysisRunId,
        prepareByCorrection,
      );
    },
    async getRepositoryIntegrity(repositoryId) {
      if (demo) return fixtures.getRepositoryIntegrity(repositoryId);
      const repo = await store.getRepository(repositoryId);
      if (!repo) return null;
      const [storedPlan, openInstances, correctReadyCount] = await Promise.all([
        store.getLatestPlan(repositoryId),
        store.listOpenInstancesForRepository(repositoryId),
        store.countReadyCorrectionsForRepository(repositoryId),
      ]);
      let latestPlan = null as Awaited<
        ReturnType<typeof toMemoryImprovementPlan>
      > | null;
      if (storedPlan) {
        const prepareByCorrection = new Map<
          string,
          { ready: boolean; lifecycle: string }
        >();
        for (const step of storedPlan.plan.planSteps) {
          if (!step.correctionId) continue;
          const c = await store.getCorrection(step.correctionId);
          if (c) {
            prepareByCorrection.set(c.id, {
              ready: c.ready,
              lifecycle: c.lifecycle,
            });
          }
        }
        latestPlan = toMemoryImprovementPlan(
          storedPlan.plan,
          storedPlan.analysisRunId,
          prepareByCorrection,
        );
      }
      return buildRepositoryIntegrity({
        repositoryId: repo.id,
        ownerLogin: repo.ownerLogin,
        name: repo.repoName,
        openInstances,
        correctReadyCount,
        latestPlan,
      });
    },
  };
}
