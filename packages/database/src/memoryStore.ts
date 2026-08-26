import { randomUUID } from "node:crypto";
import type {
  AnalysisJobPayload,
  ChangeSet,
  EvidenceClaim,
  Instance,
  InstallState,
  JobPayload,
  JobRecord,
  JobStatus,
  Outcome,
  Posture,
  Verdict,
} from "@devrefract/shared";
import { DEFAULT_POSTURE, MAX_JOB_ATTEMPTS } from "@devrefract/shared";
import type {
  AnalysisStore,
  ClaimInstallationResult,
  PublicationRow,
  RepoAttention,
  StoredCorrection,
  StoredImprovementPlan,
  StoredRepository,
} from "./analysisStore.js";
import { jobLeaseMs } from "./jobLease.js";
import {
  createInviteToken,
  hashInviteToken,
  inviteExpiresAt,
  isInviteEmail,
  normalizeInviteEmail,
  type InstallationRole,
  type InviteStatus,
} from "./workspaceMembership.js";

type MemJob = JobRecord & { availableAt?: number; leasedAt?: number };

type MemRepo = {
  id: string;
  installationId: string;
  githubRepoId: number;
  ownerLogin: string;
  repoName: string;
  installState: InstallState;
  posture: Posture;
};

type MemInstall = {
  id: string;
  githubInstallationId: number;
  accountLogin?: string;
  accountType?: string;
};

type MemOwner = {
  userId: string;
  installationId: string;
  githubInstallationId: number;
  role: InstallationRole;
  createdAt: string;
};

type MemInvite = {
  id: string;
  installationId: string;
  githubInstallationId: number;
  email: string;
  tokenHash: string;
  invitedBy: string;
  status: InviteStatus;
  expiresAt: string;
  createdAt: string;
  acceptedAt?: string;
};

type MemProfile = {
  userId: string;
  email?: string;
  displayName?: string;
};

type MemPr = {
  id: string;
  repositoryId: string;
  githubPrNumber: number;
  headSha: string;
};

type HistoryEventRow = {
  id: string;
  repositoryId: string;
  pullRequestId?: string;
  type: string;
  createdAt: string;
  payload: Record<string, unknown>;
};

type StoredChangeSetRow = {
  analysisRunId: string;
  repositoryId: string;
  pullRequestId?: string;
  changeSet: ChangeSet;
};

/** Serializable snapshot for file-backed local store. */
export type MemoryStoreSnapshot = {
  version: 1;
  deliveries: string[];
  installations: Array<[number, MemInstall]>;
  repos: Array<[string, MemRepo]>;
  prs: Array<[string, MemPr]>;
  jobs: MemJob[];
  instances: Instance[];
  verdicts: Verdict[];
  corrections: StoredCorrection[];
  evidence: EvidenceClaim[];
  outcomes: Outcome[];
  decisions: Array<{
    type: string;
    instanceId: string | null;
    result: string;
    pullRequestId: string;
  }>;
  publications: Array<[string, PublicationRow]>;
  historyEvents: HistoryEventRow[];
  /** Phase G.1 */
  improvementPlans?: StoredImprovementPlan[];
  /** Phase G.2 */
  changeSets?: StoredChangeSetRow[];
  preparedCorrections?: Array<[string, string]>;
  installationOwners?: MemOwner[];
  installationInvites?: MemInvite[];
  userProfiles?: MemProfile[];
};

export type MemoryAnalysisStore = AnalysisStore & {
  jobs: JobRecord[];
  instances: Instance[];
  verdicts: Verdict[];
  corrections: StoredCorrection[];
  outcomes: Outcome[];
  publications: Map<string, PublicationRow>;
  exportSnapshot(): MemoryStoreSnapshot;
  importSnapshot(snapshot: MemoryStoreSnapshot): void;
};

export function emptySnapshot(): MemoryStoreSnapshot {
  return {
    version: 1,
    deliveries: [],
    installations: [],
    repos: [],
    prs: [],
    jobs: [],
    instances: [],
    verdicts: [],
    corrections: [],
    evidence: [],
    outcomes: [],
    decisions: [],
    publications: [],
    historyEvents: [],
    improvementPlans: [],
    changeSets: [],
    preparedCorrections: [],
    installationOwners: [],
    installationInvites: [],
    userProfiles: [],
  };
}

export function createMemoryAnalysisStore(
  initial?: MemoryStoreSnapshot,
): MemoryAnalysisStore {
  const deliveries = new Set<string>();
  const installations = new Map<number, MemInstall>();
  const repos = new Map<string, MemRepo>();
  const prs = new Map<string, MemPr>();
  const jobs: MemJob[] = [];
  const instances: Instance[] = [];
  const verdicts: Verdict[] = [];
  const corrections: StoredCorrection[] = [];
  const evidence: EvidenceClaim[] = [];
  const outcomes: Outcome[] = [];
  const decisions: Array<{
    type: string;
    instanceId: string | null;
    result: string;
    pullRequestId: string;
  }> = [];
  const publications = new Map<string, PublicationRow>();
  const historyEvents: HistoryEventRow[] = [];
  const improvementPlans: StoredImprovementPlan[] = [];
  const changeSetRows: StoredChangeSetRow[] = [];
  const preparedCorrections = new Map<string, string>();
  const installationOwners: MemOwner[] = [];
  const installationInvites: MemInvite[] = [];
  const userProfiles: MemProfile[] = [];

  function importSnapshot(snapshot: MemoryStoreSnapshot) {
    deliveries.clear();
    for (const d of snapshot.deliveries) deliveries.add(d);
    installations.clear();
    for (const [k, v] of snapshot.installations) installations.set(k, v);
    repos.clear();
    for (const [k, v] of snapshot.repos) {
      repos.set(k, {
        ...v,
        posture: v.posture ?? DEFAULT_POSTURE,
      });
    }
    prs.clear();
    for (const [k, v] of snapshot.prs) prs.set(k, v);
    jobs.length = 0;
    jobs.push(...snapshot.jobs);
    instances.length = 0;
    instances.push(...snapshot.instances);
    verdicts.length = 0;
    verdicts.push(...snapshot.verdicts);
    corrections.length = 0;
    corrections.push(...snapshot.corrections);
    evidence.length = 0;
    evidence.push(...(snapshot.evidence ?? []));
    outcomes.length = 0;
    outcomes.push(...snapshot.outcomes);
    decisions.length = 0;
    decisions.push(...snapshot.decisions);
    publications.clear();
    for (const [k, v] of snapshot.publications) publications.set(k, v);
    historyEvents.length = 0;
    for (const h of snapshot.historyEvents ?? []) {
      historyEvents.push({
        id: h.id ?? randomUUID(),
        repositoryId: h.repositoryId,
        pullRequestId: h.pullRequestId,
        type: h.type,
        createdAt: h.createdAt ?? new Date().toISOString(),
        payload: h.payload ?? {},
      });
    }
    improvementPlans.length = 0;
    improvementPlans.push(...(snapshot.improvementPlans ?? []));
    changeSetRows.length = 0;
    changeSetRows.push(...(snapshot.changeSets ?? []));
    preparedCorrections.clear();
    for (const [k, v] of snapshot.preparedCorrections ?? []) {
      preparedCorrections.set(k, v);
    }
    installationOwners.length = 0;
    installationOwners.push(
      ...(snapshot.installationOwners ?? []).map((o) => ({
        ...o,
        role: o.role ?? ("owner" as const),
        createdAt: o.createdAt ?? new Date().toISOString(),
      })),
    );
    installationInvites.length = 0;
    installationInvites.push(...(snapshot.installationInvites ?? []));
    userProfiles.length = 0;
    userProfiles.push(...(snapshot.userProfiles ?? []));
  }

  function exportSnapshot(): MemoryStoreSnapshot {
    return {
      version: 1,
      deliveries: [...deliveries],
      installations: [...installations.entries()],
      repos: [...repos.entries()],
      prs: [...prs.entries()],
      jobs: jobs.map((j) => ({ ...j })),
      instances: [...instances],
      verdicts: [...verdicts],
      corrections: [...corrections],
      evidence: [...evidence],
      outcomes: [...outcomes],
      decisions: [...decisions],
      publications: [...publications.entries()],
      historyEvents: [...historyEvents],
      improvementPlans: improvementPlans.map((p) => ({
        ...p,
        plan: { ...p.plan, planSteps: [...p.plan.planSteps] },
      })),
      changeSets: changeSetRows.map((r) => ({ ...r, changeSet: { ...r.changeSet } })),
      preparedCorrections: [...preparedCorrections.entries()],
      installationOwners: installationOwners.map((o) => ({ ...o })),
      installationInvites: installationInvites.map((i) => ({ ...i })),
      userProfiles: userProfiles.map((p) => ({ ...p })),
    };
  }

  if (initial) importSnapshot(initial);

  function toStored(r: MemRepo): StoredRepository {
    return {
      id: r.id,
      installationId: r.installationId,
      ownerLogin: r.ownerLogin,
      repoName: r.repoName,
      installState: r.installState,
      posture: r.posture,
    };
  }

  function attentionFor(repositoryId: string): RepoAttention {
    const prIds = new Set<string>();
    for (const pr of prs.values()) {
      if (pr.repositoryId === repositoryId) prIds.add(pr.id);
    }
    const open = instances.filter(
      (i) => prIds.has(i.pullRequestId) && i.status === "open",
    );
    if (open.length === 0) return "none";
    const openIds = new Set(open.map((i) => i.id));
    const ready = corrections.some(
      (c) =>
        openIds.has(c.instanceId) &&
        c.ready &&
        c.lifecycle === "available",
    );
    if (ready) return "corrections_ready";
    return "needs_judgment";
  }

  const enqueueJob = async (payload: JobPayload) => {
    const id = randomUUID();
    jobs.push({
      id,
      type: payload.type,
      status: "pending",
      payload,
      attempts: 0,
    });
    return id;
  };

  const store: MemoryAnalysisStore = {
    jobs,
    instances,
    verdicts,
    corrections,
    outcomes,
    publications,
    exportSnapshot,
    importSnapshot,

    async tryRecordDelivery(deliveryId) {
      if (deliveries.has(deliveryId)) return false;
      deliveries.add(deliveryId);
      return true;
    },

    async ensureInstallation(input) {
      const existing = installations.get(input.githubInstallationId);
      if (existing) {
        if (input.accountLogin && !existing.accountLogin) {
          existing.accountLogin = input.accountLogin;
          existing.accountType = input.accountType;
        }
        return {
          installationId: existing.id,
          githubInstallationId: existing.githubInstallationId,
        };
      }
      const id = randomUUID();
      installations.set(input.githubInstallationId, {
        id,
        githubInstallationId: input.githubInstallationId,
        accountLogin: input.accountLogin,
        accountType: input.accountType,
      });
      return {
        installationId: id,
        githubInstallationId: input.githubInstallationId,
      };
    },

    async ensureRepository(input) {
      const key = `${input.installationId}:${input.githubRepoId}`;
      const existing = repos.get(key);
      if (existing) {
        return {
          repositoryId: existing.id,
          installationId: existing.installationId,
          ownerLogin: existing.ownerLogin,
          repoName: existing.repoName,
          installState: existing.installState,
          posture: existing.posture,
        };
      }
      const id = randomUUID();
      repos.set(key, {
        id,
        installationId: input.installationId,
        githubRepoId: input.githubRepoId,
        ownerLogin: input.ownerLogin,
        repoName: input.repoName,
        installState: "installed",
        posture: DEFAULT_POSTURE,
      });
      return {
        repositoryId: id,
        installationId: input.installationId,
        ownerLogin: input.ownerLogin,
        repoName: input.repoName,
        installState: "installed",
        posture: DEFAULT_POSTURE,
      };
    },

    async ensurePullRequest(input) {
      const key = `${input.repositoryId}:${input.githubPrNumber}`;
      const existing = prs.get(key);
      if (existing) {
        existing.headSha = input.headSha;
        return {
          pullRequestId: existing.id,
          repositoryId: existing.repositoryId,
          githubPrNumber: existing.githubPrNumber,
          headSha: existing.headSha,
        };
      }
      const id = randomUUID();
      prs.set(key, {
        id,
        repositoryId: input.repositoryId,
        githubPrNumber: input.githubPrNumber,
        headSha: input.headSha,
      });
      return {
        pullRequestId: id,
        repositoryId: input.repositoryId,
        githubPrNumber: input.githubPrNumber,
        headSha: input.headSha,
      };
    },

    async findPullRequestByNumber(repositoryId, githubPrNumber) {
      const key = `${repositoryId}:${githubPrNumber}`;
      const existing = prs.get(key);
      if (!existing) return null;
      return {
        pullRequestId: existing.id,
        repositoryId: existing.repositoryId,
        githubPrNumber: existing.githubPrNumber,
        headSha: existing.headSha,
      };
    },

    enqueueJob,
    enqueueAnalysisJob: enqueueJob,

    async hasOpenAnalysisJob(pullRequestId, commitSha) {
      return jobs.some((j) => {
        if (j.status !== "pending" && j.status !== "leased") return false;
        if (
          j.payload.type !== "analyze_pull_request" &&
          j.payload.type !== "revalidate_pull_request"
        ) {
          return false;
        }
        const p = j.payload as AnalysisJobPayload;
        return p.pullRequestId === pullRequestId && p.commitSha === commitSha;
      });
    },

    async reclaimExpiredLeases(maxAgeMs = jobLeaseMs()) {
      const now = Date.now();
      let n = 0;
      for (const job of jobs) {
        if (job.status !== "leased") continue;
        const age = now - (job.leasedAt ?? 0);
        if (age < maxAgeMs) continue;
        job.status = "pending";
        job.leaseOwner = undefined;
        job.leasedAt = undefined;
        job.availableAt = now;
        n += 1;
      }
      return n;
    },

    async claimInstallation(userId, githubInstallationId, meta) {
      if (meta?.email) {
        await store.upsertUserProfile(userId, { email: meta.email });
      }
      const install = await store.ensureInstallation({
        githubInstallationId,
        accountLogin: meta?.accountLogin,
        accountType: meta?.accountType,
      });
      const owners = installationOwners.filter(
        (o) => o.installationId === install.installationId,
      );
      if (owners.some((o) => o.userId === userId)) {
        return { ...install, status: "already_owned" } satisfies ClaimInstallationResult;
      }
      if (owners.length > 0) {
        const email = meta?.email ? normalizeInviteEmail(meta.email) : "";
        if (email) {
          const invite = installationInvites.find(
            (i) =>
              i.installationId === install.installationId &&
              i.email === email &&
              i.status === "pending" &&
              new Date(i.expiresAt).getTime() > Date.now(),
          );
          if (invite) {
            installationOwners.push({
              userId,
              installationId: install.installationId,
              githubInstallationId,
              role: "member",
              createdAt: new Date().toISOString(),
            });
            invite.status = "accepted";
            invite.acceptedAt = new Date().toISOString();
            return { ...install, status: "claimed" } satisfies ClaimInstallationResult;
          }
        }
        return { ...install, status: "unavailable" } satisfies ClaimInstallationResult;
      }
      const isMemberElsewhere = installationOwners.some(
        (o) => o.userId === userId && o.role === "member",
      );
      if (isMemberElsewhere) {
        return { ...install, status: "member_blocked" } satisfies ClaimInstallationResult;
      }
      installationOwners.push({
        userId,
        installationId: install.installationId,
        githubInstallationId,
        role: "owner",
        createdAt: new Date().toISOString(),
      });
      return { ...install, status: "claimed" } satisfies ClaimInstallationResult;
    },

    async listInstallationsForOwner(userId) {
      const owned = installationOwners.filter((o) => o.userId === userId);
      return owned.map((o) => {
        const inst = [...installations.values()].find((i) => i.id === o.installationId);
        return {
          installationId: o.installationId,
          githubInstallationId: o.githubInstallationId,
          accountLogin: inst?.accountLogin,
          accountType: inst?.accountType,
          role: o.role ?? "owner",
        };
      });
    },

    async listRepositoriesForOwner(userId, githubInstallationId) {
      const ownedIds = new Set(
        installationOwners
          .filter((o) => {
            if (o.userId !== userId) return false;
            if (
              githubInstallationId &&
              o.githubInstallationId !== githubInstallationId
            ) {
              return false;
            }
            return true;
          })
          .map((o) => o.installationId),
      );
      return [...repos.values()]
        .filter((r) => ownedIds.has(r.installationId))
        .map(toStored);
    },

    async userOwnsGithubInstallation(userId, githubInstallationId) {
      return installationOwners.some(
        (o) => o.userId === userId && o.githubInstallationId === githubInstallationId,
      );
    },

    async userOwnsRepository(userId, repositoryId) {
      const repo = [...repos.values()].find((r) => r.id === repositoryId);
      if (!repo) return false;
      return installationOwners.some(
        (o) => o.userId === userId && o.installationId === repo.installationId,
      );
    },

    async upsertUserProfile(userId, profile) {
      const email = profile.email
        ? normalizeInviteEmail(profile.email)
        : undefined;
      const existing = userProfiles.find((p) => p.userId === userId);
      if (existing) {
        if (email) existing.email = email;
        if (profile.displayName) existing.displayName = profile.displayName;
        return;
      }
      userProfiles.push({
        userId,
        email,
        displayName: profile.displayName,
      });
    },

    async getGithubInstallationRole(userId, githubInstallationId) {
      const row = installationOwners.find(
        (o) => o.userId === userId && o.githubInstallationId === githubInstallationId,
      );
      return row ? (row.role ?? "owner") : null;
    },

    async listMembers(githubInstallationId) {
      return installationOwners
        .filter((o) => o.githubInstallationId === githubInstallationId)
        .map((o) => {
          const profile = userProfiles.find((p) => p.userId === o.userId);
          return {
            userId: o.userId,
            role: o.role ?? "owner",
            email: profile?.email,
            displayName: profile?.displayName,
            createdAt: o.createdAt ?? new Date(0).toISOString(),
          };
        });
    },

    async listInvites(githubInstallationId) {
      const now = Date.now();
      return installationInvites
        .filter(
          (i) =>
            i.githubInstallationId === githubInstallationId &&
            i.status === "pending" &&
            new Date(i.expiresAt).getTime() > now,
        )
        .map((i) => ({
          id: i.id,
          email: i.email,
          status: "pending" as const,
          expiresAt: i.expiresAt,
          createdAt: i.createdAt,
          invitedBy: i.invitedBy,
        }));
    },

    async inviteMember(input) {
      if (!isInviteEmail(input.email)) return { status: "invalid_email" };
      const email = normalizeInviteEmail(input.email);
      const actor = installationOwners.find(
        (o) =>
          o.userId === input.actorUserId &&
          o.githubInstallationId === input.githubInstallationId,
      );
      if (!actor) return { status: "not_found" };
      if ((actor.role ?? "owner") !== "owner") return { status: "forbidden" };

      const members = await store.listMembers(input.githubInstallationId);
      if (members.some((m) => m.email && normalizeInviteEmail(m.email) === email)) {
        return { status: "already_member" };
      }

      const { token, tokenHash } = createInviteToken();
      const expiresAt = inviteExpiresAt();
      const existing = installationInvites.find(
        (i) =>
          i.installationId === actor.installationId &&
          i.email === email &&
          i.status === "pending",
      );
      if (existing) {
        existing.tokenHash = tokenHash;
        existing.expiresAt = expiresAt;
        existing.invitedBy = input.actorUserId;
        return {
          status: "rotated",
          inviteId: existing.id,
          token,
          email,
          expiresAt,
        };
      }
      const invite: MemInvite = {
        id: randomUUID(),
        installationId: actor.installationId,
        githubInstallationId: input.githubInstallationId,
        email,
        tokenHash,
        invitedBy: input.actorUserId,
        status: "pending",
        expiresAt,
        createdAt: new Date().toISOString(),
      };
      installationInvites.push(invite);
      return {
        status: "created",
        inviteId: invite.id,
        token,
        email,
        expiresAt,
      };
    },

    async acceptInvite(input) {
      const email = normalizeInviteEmail(input.email);
      await store.upsertUserProfile(input.userId, { email });
      const tokenHash = hashInviteToken(input.token);
      const invite = installationInvites.find((i) => i.tokenHash === tokenHash);
      if (!invite) return { status: "not_found" };
      if (invite.status === "revoked") return { status: "revoked" };
      if (invite.status === "expired") return { status: "expired" };
      if (new Date(invite.expiresAt).getTime() <= Date.now()) {
        invite.status = "expired";
        return { status: "expired" };
      }
      if (invite.email !== email) return { status: "email_mismatch" };

      const inst = [...installations.values()].find(
        (i) => i.id === invite.installationId,
      );
      const existing = installationOwners.find(
        (o) =>
          o.userId === input.userId && o.installationId === invite.installationId,
      );
      if (!existing) {
        installationOwners.push({
          userId: input.userId,
          installationId: invite.installationId,
          githubInstallationId: invite.githubInstallationId,
          role: "member",
          createdAt: new Date().toISOString(),
        });
      }
      if (invite.status === "pending") {
        invite.status = "accepted";
        invite.acceptedAt = new Date().toISOString();
      }
      return {
        status: existing ? "already_member" : "accepted",
        installationId: invite.installationId,
        githubInstallationId: invite.githubInstallationId,
        accountLogin: inst?.accountLogin,
        role: existing?.role ?? "member",
      };
    },

    async revokeInvite(input) {
      const invite = installationInvites.find((i) => i.id === input.inviteId);
      if (!invite) return "not_found";
      const actor = installationOwners.find(
        (o) =>
          o.userId === input.actorUserId &&
          o.githubInstallationId === invite.githubInstallationId,
      );
      if ((actor?.role ?? "member") !== "owner") return "forbidden";
      if (invite.status === "pending") invite.status = "revoked";
      return "ok";
    },

    async setMemberRole(input) {
      const actor = installationOwners.find(
        (o) =>
          o.userId === input.actorUserId &&
          o.githubInstallationId === input.githubInstallationId,
      );
      if ((actor?.role ?? "member") !== "owner") return "forbidden";
      const target = installationOwners.find(
        (o) =>
          o.userId === input.userId &&
          o.githubInstallationId === input.githubInstallationId,
      );
      if (!target) return "not_found";
      if ((target.role ?? "owner") === "owner" && input.role === "member") {
        const owners = installationOwners.filter(
          (o) =>
            o.githubInstallationId === input.githubInstallationId &&
            (o.role ?? "owner") === "owner",
        ).length;
        if (owners <= 1) return "last_owner";
      }
      target.role = input.role;
      return "ok";
    },

    async removeMember(input) {
      const actor = installationOwners.find(
        (o) =>
          o.userId === input.actorUserId &&
          o.githubInstallationId === input.githubInstallationId,
      );
      if (!actor) return "not_found";
      if ((actor.role ?? "owner") !== "owner" && input.actorUserId !== input.userId) {
        return "forbidden";
      }
      const idx = installationOwners.findIndex(
        (o) =>
          o.userId === input.userId &&
          o.githubInstallationId === input.githubInstallationId,
      );
      if (idx < 0) return "not_found";
      const target = installationOwners[idx]!;
      if ((target.role ?? "owner") === "owner") {
        const owners = installationOwners.filter(
          (o) =>
            o.githubInstallationId === input.githubInstallationId &&
            (o.role ?? "owner") === "owner",
        ).length;
        if (owners <= 1) return "last_owner";
      }
      installationOwners.splice(idx, 1);
      return "ok";
    },

    async claimJob(owner) {
      await store.reclaimExpiredLeases();
      const now = Date.now();
      const idx = jobs.findIndex(
        (j) => j.status === "pending" && (j.availableAt ?? 0) <= now,
      );
      if (idx < 0) return null;
      const job = jobs[idx]!;
      job.status = "leased";
      job.attempts += 1;
      job.leaseOwner = owner;
      job.leasedAt = now;
      return { ...job };
    },

    async completeJob(jobId, status: "succeeded" | "failed") {
      const job = jobs.find((j) => j.id === jobId);
      if (job) job.status = status as JobStatus;
    },

    async failOrRetryJob(
      jobId,
      attempts,
      errorMessage,
      maxAttempts = MAX_JOB_ATTEMPTS,
    ) {
      const job = jobs.find((j) => j.id === jobId);
      if (!job) return "failed";
      if (attempts < maxAttempts) {
        const delaySec = Math.min(60, 5 * 2 ** Math.max(0, attempts - 1));
        job.status = "pending";
        job.leaseOwner = undefined;
        job.leasedAt = undefined;
        job.availableAt = Date.now() + delaySec * 1000;
        return "retried";
      }
      job.status = "failed";
      void errorMessage;
      return "failed";
    },

    async createAnalysisRun() {
      return randomUUID();
    },

    async finishAnalysisRun() {
      /* no-op */
    },

    async replaceInstances(runId, next) {
      for (let i = instances.length - 1; i >= 0; i--) {
        if (instances[i]!.analysisRunId === runId) instances.splice(i, 1);
      }
      instances.push(...next);
    },

    async replaceCorrections(runId, next, nextEv) {
      for (let i = corrections.length - 1; i >= 0; i--) {
        if (corrections[i]!.analysisRunId === runId) corrections.splice(i, 1);
      }
      corrections.push(...next);
      for (let i = evidence.length - 1; i >= 0; i--) {
        if (evidence[i]!.analysisRunId === runId) evidence.splice(i, 1);
      }
      evidence.push(...nextEv);
    },

    async replaceImprovementPlan(runId, plan, pullRequestId) {
      for (let i = improvementPlans.length - 1; i >= 0; i--) {
        if (improvementPlans[i]!.analysisRunId === runId) {
          improvementPlans.splice(i, 1);
        }
      }
      improvementPlans.push({
        analysisRunId: runId,
        pullRequestId,
        plan,
      });
    },

    async getLatestPlan(repositoryId) {
      const matches = improvementPlans.filter(
        (p) => p.plan.repositoryId === repositoryId,
      );
      if (matches.length === 0) return null;
      matches.sort((a, b) =>
        b.plan.createdAt.localeCompare(a.plan.createdAt),
      );
      return matches[0] ?? null;
    },

    async getPlanForAnalysisRun(runId) {
      return (
        improvementPlans.find((p) => p.analysisRunId === runId) ?? null
      );
    },

    async listOpenInstancesForRepository(repositoryId) {
      const prIds = new Set<string>();
      for (const pr of prs.values()) {
        if (pr.repositoryId === repositoryId) prIds.add(pr.id);
      }
      return instances.filter(
        (i) => prIds.has(i.pullRequestId) && i.status === "open",
      );
    },

    async countReadyCorrectionsForRepository(repositoryId) {
      const prIds = new Set<string>();
      for (const pr of prs.values()) {
        if (pr.repositoryId === repositoryId) prIds.add(pr.id);
      }
      return corrections.filter(
        (c) =>
          prIds.has(c.pullRequestId) &&
          c.ready &&
          c.lifecycle === "available",
      ).length;
    },

    async replaceChangeSets(runId, next) {
      for (let i = changeSetRows.length - 1; i >= 0; i--) {
        if (changeSetRows[i]!.analysisRunId === runId) {
          changeSetRows.splice(i, 1);
        }
      }
      let repositoryId = "";
      let pullRequestId: string | undefined;
      for (const c of corrections) {
        if (c.analysisRunId === runId) {
          pullRequestId = c.pullRequestId;
          break;
        }
      }
      if (pullRequestId) {
        for (const pr of prs.values()) {
          if (pr.id === pullRequestId) {
            repositoryId = pr.repositoryId;
            break;
          }
        }
      }
      for (const plan of improvementPlans) {
        if (plan.analysisRunId === runId) {
          repositoryId = plan.plan.repositoryId;
          pullRequestId = plan.pullRequestId ?? pullRequestId;
          break;
        }
      }
      for (const cs of next) {
        changeSetRows.push({
          analysisRunId: runId,
          repositoryId: repositoryId || "unknown",
          pullRequestId,
          changeSet: cs,
        });
      }
    },

    async getStoredChangeSet(changeSetId) {
      return (
        changeSetRows.find((r) => r.changeSet.id === changeSetId)?.changeSet ??
        null
      );
    },

    async listChangeSetsForRepository(repositoryId) {
      return changeSetRows
        .filter((r) => r.repositoryId === repositoryId)
        .map((r) => r.changeSet);
    },

    async setPreparedCorrection(pullRequestId, correctionId) {
      preparedCorrections.set(pullRequestId, correctionId);
    },

    async getPreparedCorrectionId(pullRequestId) {
      return preparedCorrections.get(pullRequestId) ?? null;
    },

    async clearPreparedCorrection(pullRequestId) {
      preparedCorrections.delete(pullRequestId);
    },

    async listHistoryEvents(repositoryId, limit = 50) {
      return historyEvents
        .filter((h) => h.repositoryId === repositoryId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, limit)
        .map((h) => ({ ...h }));
    },

    async upsertVerdict(verdict) {
      const i = verdicts.findIndex(
        (v) => v.analysisRunId === verdict.analysisRunId,
      );
      if (i >= 0) verdicts[i] = verdict;
      else verdicts.push(verdict);
    },

    async getPublication(pullRequestId, commitSha) {
      return publications.get(`${pullRequestId}:${commitSha}`) ?? null;
    },

    async upsertPublication(input) {
      const key = `${input.pullRequestId}:${input.commitSha}`;
      const prev = publications.get(key) ?? {
        githubCheckRunId: null,
        githubCommentId: null,
      };
      publications.set(key, {
        githubCheckRunId:
          input.githubCheckRunId !== undefined
            ? input.githubCheckRunId
            : prev.githubCheckRunId,
        githubCommentId:
          input.githubCommentId !== undefined
            ? input.githubCommentId
            : prev.githubCommentId,
      });
    },

    async getRepoInstallState(repositoryId) {
      for (const r of repos.values()) {
        if (r.id === repositoryId) return r.installState;
      }
      return "installed";
    },

    async updatePullRequestHead(pullRequestId, headSha) {
      for (const pr of prs.values()) {
        if (pr.id === pullRequestId) pr.headSha = headSha;
      }
    },

    async getReadyCorrectionForPr(pullRequestId, commitSha) {
      return (
        corrections.find(
          (c) =>
            c.pullRequestId === pullRequestId &&
            c.commitSha === commitSha &&
            c.ready &&
            c.lifecycle === "available",
        ) ?? null
      );
    },

    async getCorrection(correctionId) {
      return corrections.find((c) => c.id === correctionId) ?? null;
    },

    async updateCorrectionLifecycle(correctionId, lifecycle) {
      const c = corrections.find((x) => x.id === correctionId);
      if (c) c.lifecycle = lifecycle;
    },

    async updateInstanceStatus(instanceId, status) {
      const inst = instances.find((i) => i.id === instanceId);
      if (inst) inst.status = status;
    },

    async recordDecision(input) {
      const id = randomUUID();
      decisions.push({
        type: input.type,
        instanceId: input.instanceId ?? null,
        result: input.result,
        pullRequestId: input.pullRequestId,
      });
      return id;
    },

    async getPullRequestContext(pullRequestId) {
      let pr: MemPr | undefined;
      for (const p of prs.values()) {
        if (p.id === pullRequestId) pr = p;
      }
      if (!pr) return null;
      let repo: MemRepo | undefined;
      for (const r of repos.values()) {
        if (r.id === pr.repositoryId) repo = r;
      }
      if (!repo) return null;
      let githubInstallationId = 0;
      for (const inst of installations.values()) {
        if (inst.id === repo.installationId) {
          githubInstallationId = inst.githubInstallationId;
        }
      }
      return {
        pullRequestId: pr.id,
        repositoryId: pr.repositoryId,
        githubPrNumber: pr.githubPrNumber,
        headSha: pr.headSha,
        ownerLogin: repo.ownerLogin,
        repoName: repo.repoName,
        installationId: repo.installationId,
        githubInstallationId,
      };
    },

    async listOpenInstances(pullRequestId) {
      return instances.filter(
        (i) => i.pullRequestId === pullRequestId && i.status === "open",
      );
    },

    async listInstancesForPullRequest(pullRequestId) {
      return instances.filter((i) => i.pullRequestId === pullRequestId);
    },

    async listDecisions(pullRequestId) {
      return decisions
        .filter((d) => d.pullRequestId === pullRequestId)
        .map((d) => ({
          type: d.type,
          instanceId: d.instanceId,
          result: d.result,
        }));
    },

    async writeOutcomes(next) {
      for (const o of next) {
        const i = outcomes.findIndex(
          (x) =>
            x.pullRequestId === o.pullRequestId && x.instanceId === o.instanceId,
        );
        if (i >= 0) outcomes[i] = o;
        else outcomes.push(o);
      }
    },

    async listOutcomes(repositoryId) {
      if (!repositoryId) return [...outcomes];
      return outcomes.filter((o) => o.repositoryId === repositoryId);
    },

    async writeHistoryEvent(input) {
      historyEvents.push({
        id: randomUUID(),
        repositoryId: input.repositoryId,
        pullRequestId: input.pullRequestId,
        type: input.type,
        createdAt: new Date().toISOString(),
        payload: input.payload,
      });
    },

    async listRepositories() {
      return [...repos.values()].map(toStored);
    },

    async getRepository(repositoryId) {
      for (const r of repos.values()) {
        if (r.id === repositoryId) return toStored(r);
      }
      return null;
    },

    async updateRepositorySettings(repositoryId, patch) {
      for (const [key, r] of repos.entries()) {
        if (r.id !== repositoryId) continue;
        const next: MemRepo = {
          ...r,
          posture: patch.posture ?? r.posture,
          installState: patch.installState ?? r.installState,
        };
        repos.set(key, next);
        return toStored(next);
      }
      return null;
    },

    async getRepositoryAttention(repositoryId) {
      return attentionFor(repositoryId);
    },

    async countPullRequests(repositoryId) {
      let n = 0;
      for (const pr of prs.values()) {
        if (pr.repositoryId === repositoryId) n++;
      }
      return n;
    },
  };

  return store;
}
