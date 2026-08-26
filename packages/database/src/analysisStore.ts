import type {
  AnalysisJobPayload,
  ApplyCorrectionJobPayload,
  ChangeSet,
  EvidenceClaim,
  ImprovementPlan,
  Instance,
  InstallState,
  JobPayload,
  JobRecord,
  JobStatus,
  Outcome,
  OutcomeAttributionJobPayload,
  Posture,
  Verdict,
} from "@devrefract/shared";
import { MAX_JOB_ATTEMPTS } from "@devrefract/shared";
import type { DevRefractSupabase } from "./client.js";
import { jobLeaseMs } from "./jobLease.js";
import {
  createInviteToken,
  hashInviteToken,
  inviteExpiresAt,
  isInviteEmail,
  normalizeInviteEmail,
  type AcceptInviteResult,
  type InstallationRole,
  type InviteMemberResult,
  type RemoveMemberResult,
  type SetMemberRoleResult,
  type WorkspaceInvite,
  type WorkspaceMember,
} from "./workspaceMembership.js";

export interface EnsuredInstall {
  installationId: string;
  githubInstallationId: number;
}

export interface EnsuredRepo {
  repositoryId: string;
  installationId: string;
  ownerLogin: string;
  repoName: string;
  installState: InstallState;
  posture: Posture;
}

/** Repository row for memory / local store reads */
export interface StoredRepository {
  id: string;
  installationId: string;
  ownerLogin: string;
  repoName: string;
  installState: InstallState;
  posture: Posture;
}

export type ClaimInstallationResult = {
  installationId: string;
  githubInstallationId: number;
  status: "claimed" | "already_owned" | "unavailable" | "member_blocked";
};

export type OwnedInstallation = {
  installationId: string;
  githubInstallationId: number;
  accountLogin?: string;
  accountType?: string;
  role: InstallationRole;
};

export type RepoAttention =
  | "none"
  | "needs_judgment"
  | "corrections_ready";

export interface EnsuredPullRequest {
  pullRequestId: string;
  repositoryId: string;
  githubPrNumber: number;
  headSha?: string;
}

export interface PublicationRow {
  githubCheckRunId: number | null;
  githubCommentId: number | null;
}

export interface StoredCorrection {
  id: string;
  instanceId: string;
  analysisRunId: string;
  pullRequestId: string;
  ready: boolean;
  lifecycle: string;
  patchUnified: string;
  newFileContent: string;
  /** Pre-Correct content for engine/worker rollback */
  previousFileContent?: string;
  filePath: string;
  commitSha: string;
  /** Phase D — multi-file payload (create/modify) */
  files?: Array<{
    path: string;
    newContent: string;
    previousContent?: string;
    kind: "create" | "modify" | "delete";
  }>;
  changeSetId?: string;
}

/** Phase G.1 — persisted ImprovementPlan bound to an analysis run */
export interface StoredImprovementPlan {
  analysisRunId: string;
  pullRequestId?: string;
  plan: ImprovementPlan;
}

export interface AnalysisStore {
  tryRecordDelivery(deliveryId: string, eventName: string): Promise<boolean>;
  ensureInstallation(input: {
    githubInstallationId: number;
    accountLogin?: string;
    accountType?: string;
  }): Promise<EnsuredInstall>;
  ensureRepository(input: {
    installationId: string;
    githubRepoId: number;
    ownerLogin: string;
    repoName: string;
  }): Promise<EnsuredRepo>;
  ensurePullRequest(input: {
    repositoryId: string;
    githubPrNumber: number;
    headSha: string;
    baseSha?: string;
    isDraft?: boolean;
  }): Promise<EnsuredPullRequest>;
  /**
   * Lookup a tracked PR by GitHub number without mutating head SHA.
   * Used by Reviewer Summons (`/refract`) when the webhook lacks PR head.
   */
  findPullRequestByNumber(
    repositoryId: string,
    githubPrNumber: number,
  ): Promise<EnsuredPullRequest | null>;
  enqueueJob(payload: JobPayload): Promise<string>;
  /** @deprecated use enqueueJob */
  enqueueAnalysisJob(payload: AnalysisJobPayload): Promise<string>;
  /** True if a pending/leased analyze job already exists for this PR HEAD */
  hasOpenAnalysisJob(
    pullRequestId: string,
    commitSha: string,
  ): Promise<boolean>;
  claimJob(owner: string): Promise<JobRecord | null>;
  /** Return crashed leases to pending. Called before claimJob. */
  reclaimExpiredLeases(maxAgeMs?: number): Promise<number>;
  /** Bind a product user to a GitHub App installation (first claimer wins). */
  claimInstallation(
    userId: string,
    githubInstallationId: number,
    meta?: { accountLogin?: string; accountType?: string; email?: string },
  ): Promise<ClaimInstallationResult>;
  listInstallationsForOwner(userId: string): Promise<OwnedInstallation[]>;
  listRepositoriesForOwner(
    userId: string,
    githubInstallationId?: number,
  ): Promise<StoredRepository[]>;
  userOwnsRepository(userId: string, repositoryId: string): Promise<boolean>;
  userOwnsGithubInstallation(
    userId: string,
    githubInstallationId: number,
  ): Promise<boolean>;
  upsertUserProfile(
    userId: string,
    profile: { email?: string; displayName?: string },
  ): Promise<void>;
  getGithubInstallationRole(
    userId: string,
    githubInstallationId: number,
  ): Promise<InstallationRole | null>;
  listMembers(githubInstallationId: number): Promise<WorkspaceMember[]>;
  listInvites(githubInstallationId: number): Promise<WorkspaceInvite[]>;
  inviteMember(input: {
    actorUserId: string;
    githubInstallationId: number;
    email: string;
  }): Promise<InviteMemberResult>;
  acceptInvite(input: {
    userId: string;
    email: string;
    token: string;
  }): Promise<AcceptInviteResult>;
  revokeInvite(input: {
    actorUserId: string;
    inviteId: string;
  }): Promise<"ok" | "not_found" | "forbidden">;
  setMemberRole(input: {
    actorUserId: string;
    githubInstallationId: number;
    userId: string;
    role: InstallationRole;
  }): Promise<SetMemberRoleResult | "forbidden">;
  removeMember(input: {
    actorUserId: string;
    githubInstallationId: number;
    userId: string;
  }): Promise<RemoveMemberResult | "forbidden">;
  completeJob(jobId: string, status: "succeeded" | "failed", error?: string): Promise<void>;
  /**
   * Retry with backoff while attempts &lt; max; otherwise permanent fail.
   * Never marks Healthy on timeout — caller publishes Error Verdict separately.
   */
  failOrRetryJob(
    jobId: string,
    attempts: number,
    error: string,
    maxAttempts?: number,
  ): Promise<"retried" | "failed">;
  createAnalysisRun(input: {
    pullRequestId: string;
    repositoryId: string;
    commitSha: string;
  }): Promise<string>;
  finishAnalysisRun(
    runId: string,
    result: {
      status: "succeeded" | "failed";
      catalogVersion?: string;
      errorClass?: string;
    },
  ): Promise<void>;
  replaceInstances(runId: string, instances: Instance[]): Promise<void>;
  replaceCorrections(
    runId: string,
    corrections: StoredCorrection[],
    evidence: EvidenceClaim[],
  ): Promise<void>;
  /** Phase G.1 — persist engine ImprovementPlan (replace per analysis run) */
  replaceImprovementPlan(
    runId: string,
    plan: ImprovementPlan,
    pullRequestId?: string,
  ): Promise<void>;
  /** Latest plan for a repository (by plan.createdAt) */
  getLatestPlan(repositoryId: string): Promise<StoredImprovementPlan | null>;
  getPlanForAnalysisRun(
    runId: string,
  ): Promise<StoredImprovementPlan | null>;
  /** Phase G.2 — persist ChangeSets for an analysis run */
  replaceChangeSets(runId: string, changeSets: ChangeSet[]): Promise<void>;
  getStoredChangeSet(changeSetId: string): Promise<ChangeSet | null>;
  listChangeSetsForRepository(repositoryId: string): Promise<ChangeSet[]>;
  /** Open Instances across all PRs for a repository */
  listOpenInstancesForRepository(
    repositoryId: string,
  ): Promise<Instance[]>;
  /** Ready corrections available on this repository */
  countReadyCorrectionsForRepository(
    repositoryId: string,
  ): Promise<number>;
  /** Phase G.2 — prefer this Correction on next GitHub Accept for the PR */
  setPreparedCorrection(
    pullRequestId: string,
    correctionId: string,
  ): Promise<void>;
  getPreparedCorrectionId(pullRequestId: string): Promise<string | null>;
  clearPreparedCorrection(pullRequestId: string): Promise<void>;
  /** Phase G.2 — list repository memory events */
  listHistoryEvents(
    repositoryId: string,
    limit?: number,
  ): Promise<
    Array<{
      id: string;
      repositoryId: string;
      pullRequestId?: string;
      type: string;
      createdAt: string;
      payload: Record<string, unknown>;
    }>
  >;
  upsertVerdict(verdict: Verdict): Promise<void>;
  getPublication(
    pullRequestId: string,
    commitSha: string,
  ): Promise<PublicationRow | null>;
  upsertPublication(input: {
    pullRequestId: string;
    commitSha: string;
    githubCheckRunId?: number | null;
    githubCommentId?: number | null;
    checkConclusion?: string | null;
  }): Promise<void>;
  getRepoInstallState(repositoryId: string): Promise<InstallState>;
  updatePullRequestHead(pullRequestId: string, headSha: string): Promise<void>;
  getReadyCorrectionForPr(
    pullRequestId: string,
    commitSha: string,
  ): Promise<StoredCorrection | null>;
  getCorrection(correctionId: string): Promise<StoredCorrection | null>;
  updateCorrectionLifecycle(
    correctionId: string,
    lifecycle: string,
  ): Promise<void>;
  updateInstanceStatus(
    instanceId: string,
    status: Instance["status"],
  ): Promise<void>;
  recordDecision(input: {
    pullRequestId: string;
    type: "accept" | "dismiss" | "override";
    instanceId?: string;
    correctionId?: string;
    commitSha: string;
    result: "succeeded" | "failed";
    actor?: string;
    errorNote?: string;
  }): Promise<string>;
  getPullRequestContext(pullRequestId: string): Promise<{
    pullRequestId: string;
    repositoryId: string;
    githubPrNumber: number;
    headSha: string | null;
    ownerLogin: string;
    repoName: string;
    installationId: string;
    githubInstallationId: number;
  } | null>;
  listOpenInstances(pullRequestId: string): Promise<Instance[]>;
  /** All Instance statuses for a PR (Accept/Dismiss attribution needs closed rows). */
  listInstancesForPullRequest(pullRequestId: string): Promise<Instance[]>;
  listDecisions(pullRequestId: string): Promise<
    Array<{ type: string; instanceId: string | null; result: string }>
  >;
  writeOutcomes(outcomes: Outcome[]): Promise<void>;
  listOutcomes(repositoryId?: string): Promise<Outcome[]>;
  writeHistoryEvent(input: {
    repositoryId: string;
    pullRequestId?: string;
    type: string;
    payload: Record<string, unknown>;
  }): Promise<void>;
  /** All repositories known to the store (local memory / file / Supabase). */
  listRepositories(): Promise<StoredRepository[]>;
  getRepository(repositoryId: string): Promise<StoredRepository | null>;
  /** Persist guardian posture / install honesty flags (Settings levers). */
  updateRepositorySettings(
    repositoryId: string,
    patch: { posture?: Posture; installState?: InstallState },
  ): Promise<StoredRepository | null>;
  /** Attention from open instances + ready corrections on this repo. */
  getRepositoryAttention(repositoryId: string): Promise<RepoAttention>;
  /** Count of PRs tracked for this repository. */
  countPullRequests(repositoryId: string): Promise<number>;
}

export function createSupabaseAnalysisStore(
  db: DevRefractSupabase,
): AnalysisStore {
  const enqueueJob = async (payload: JobPayload) => {
    const { data, error } = await db
      .from("jobs")
      .insert({ type: payload.type, status: "pending", payload })
      .select("id")
      .single();
    if (error) throw error;
    return data.id as string;
  };

  return {
    async tryRecordDelivery(deliveryId, eventName) {
      const { error } = await db.from("webhook_deliveries").insert({
        delivery_id: deliveryId,
        event_name: eventName,
      });
      if (error) {
        if (error.code === "23505") return false;
        throw error;
      }
      return true;
    },

    async ensureInstallation(input) {
      const { data: existing } = await db
        .from("installations")
        .select("id, github_installation_id")
        .eq("github_installation_id", input.githubInstallationId)
        .maybeSingle();
      if (existing) {
        return {
          installationId: existing.id as string,
          githubInstallationId: existing.github_installation_id as number,
        };
      }
      const { data, error } = await db
        .from("installations")
        .insert({
          github_installation_id: input.githubInstallationId,
          account_login: input.accountLogin ?? null,
          account_type: input.accountType ?? null,
        })
        .select("id, github_installation_id")
        .single();
      if (error) throw error;
      return {
        installationId: data.id as string,
        githubInstallationId: data.github_installation_id as number,
      };
    },

    async ensureRepository(input) {
      const { data: existing } = await db
        .from("repositories")
        .select("id, installation_id, owner_login, name, install_state, posture")
        .eq("installation_id", input.installationId)
        .eq("github_repo_id", input.githubRepoId)
        .maybeSingle();
      if (existing) {
        return {
          repositoryId: existing.id as string,
          installationId: existing.installation_id as string,
          ownerLogin: existing.owner_login as string,
          repoName: existing.name as string,
          installState: existing.install_state as InstallState,
          posture: existing.posture as Posture,
        };
      }
      const { data, error } = await db
        .from("repositories")
        .insert({
          installation_id: input.installationId,
          github_repo_id: input.githubRepoId,
          owner_login: input.ownerLogin,
          name: input.repoName,
        })
        .select("id, installation_id, owner_login, name, install_state, posture")
        .single();
      if (error) throw error;
      return {
        repositoryId: data.id as string,
        installationId: data.installation_id as string,
        ownerLogin: data.owner_login as string,
        repoName: data.name as string,
        installState: data.install_state as InstallState,
        posture: data.posture as Posture,
      };
    },

    async ensurePullRequest(input) {
      const { data: existing } = await db
        .from("pull_requests")
        .select("id, repository_id, github_pr_number, head_sha")
        .eq("repository_id", input.repositoryId)
        .eq("github_pr_number", input.githubPrNumber)
        .maybeSingle();
      if (existing) {
        await db
          .from("pull_requests")
          .update({
            head_sha: input.headSha,
            base_sha: input.baseSha ?? null,
            is_draft: input.isDraft ?? false,
            updated_at: new Date().toISOString(),
          })
          .eq("id", existing.id);
        return {
          pullRequestId: existing.id as string,
          repositoryId: existing.repository_id as string,
          githubPrNumber: existing.github_pr_number as number,
          headSha: input.headSha,
        };
      }
      const { data, error } = await db
        .from("pull_requests")
        .insert({
          repository_id: input.repositoryId,
          github_pr_number: input.githubPrNumber,
          head_sha: input.headSha,
          base_sha: input.baseSha ?? null,
          is_draft: input.isDraft ?? false,
        })
        .select("id, repository_id, github_pr_number, head_sha")
        .single();
      if (error) throw error;
      return {
        pullRequestId: data.id as string,
        repositoryId: data.repository_id as string,
        githubPrNumber: data.github_pr_number as number,
        headSha: data.head_sha as string,
      };
    },

    async findPullRequestByNumber(repositoryId, githubPrNumber) {
      const { data, error } = await db
        .from("pull_requests")
        .select("id, repository_id, github_pr_number, head_sha")
        .eq("repository_id", repositoryId)
        .eq("github_pr_number", githubPrNumber)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      return {
        pullRequestId: data.id as string,
        repositoryId: data.repository_id as string,
        githubPrNumber: data.github_pr_number as number,
        headSha: data.head_sha as string,
      };
    },

    enqueueJob,
    enqueueAnalysisJob: enqueueJob,

    async hasOpenAnalysisJob(pullRequestId, commitSha) {
      const { data, error } = await db
        .from("jobs")
        .select("id, payload, status")
        .in("status", ["pending", "leased"])
        .in("type", ["analyze_pull_request", "revalidate_pull_request"])
        .limit(50);
      if (error) throw error;
      return (data ?? []).some((row) => {
        const p = row.payload as AnalysisJobPayload;
        return (
          p.pullRequestId === pullRequestId && p.commitSha === commitSha
        );
      });
    },

    async reclaimExpiredLeases(maxAgeMs = jobLeaseMs()) {
      const cutoff = new Date(Date.now() - maxAgeMs).toISOString();
      const now = new Date().toISOString();
      const { data, error } = await db
        .from("jobs")
        .update({
          status: "pending",
          lease_owner: null,
          leased_at: null,
          available_at: now,
          updated_at: now,
        })
        .eq("status", "leased")
        .or(`leased_at.lt.${cutoff},leased_at.is.null`)
        .select("id");
      if (error) throw error;
      return data?.length ?? 0;
    },

    async claimInstallation(userId, githubInstallationId, meta) {
      if (meta?.email) {
        await this.upsertUserProfile(userId, { email: meta.email });
      }
      const install = await this.ensureInstallation({
        githubInstallationId,
        accountLogin: meta?.accountLogin,
        accountType: meta?.accountType,
      });
      const { data: owners, error: listErr } = await db
        .from("installation_owners")
        .select("user_id")
        .eq("installation_id", install.installationId);
      if (listErr) throw listErr;
      const rows = owners ?? [];
      if (rows.some((row) => row.user_id === userId)) {
        return { ...install, status: "already_owned" as const };
      }
      if (rows.length > 0) {
        const email = meta?.email ? normalizeInviteEmail(meta.email) : "";
        if (email) {
          const joined = await joinViaPendingInvite(db, {
            userId,
            email,
            installationId: install.installationId,
            githubInstallationId,
          });
          if (joined) return { ...install, status: "claimed" as const };
        }
        return { ...install, status: "unavailable" as const };
      }
      const isMemberElsewhere = await this.listInstallationsForOwner(userId)
        .then((owned) => owned.some((o) => o.role === "member"))
        .catch(() => false);
      if (isMemberElsewhere) {
        return { ...install, status: "member_blocked" as const };
      }
      const { error } = await db.from("installation_owners").insert({
        user_id: userId,
        installation_id: install.installationId,
        github_installation_id: githubInstallationId,
        role: "owner",
      });
      if (error) {
        if (error.code === "23505") {
          return { ...install, status: "already_owned" as const };
        }
        throw error;
      }
      return { ...install, status: "claimed" as const };
    },

    async listInstallationsForOwner(userId) {
      const { data: owners, error } = await db
        .from("installation_owners")
        .select("installation_id, github_installation_id, role")
        .eq("user_id", userId);
      if (error) throw error;
      const ids = [...new Set((owners ?? []).map((o) => o.installation_id as string))];
      if (ids.length === 0) return [];
      const { data: installs, error: iErr } = await db
        .from("installations")
        .select("id, github_installation_id, account_login, account_type")
        .in("id", ids);
      if (iErr) throw iErr;
      const roleByInstall = new Map(
        (owners ?? []).map((o) => [
          o.installation_id as string,
          (o.role as InstallationRole | null) ?? "owner",
        ]),
      );
      return (installs ?? []).map((row) => ({
        installationId: row.id as string,
        githubInstallationId: row.github_installation_id as number,
        accountLogin: (row.account_login as string | null) ?? undefined,
        accountType: (row.account_type as string | null) ?? undefined,
        role: roleByInstall.get(row.id as string) ?? "owner",
      }));
    },

    async listRepositoriesForOwner(userId, githubInstallationId) {
      const owned = await this.listInstallationsForOwner(userId);
      const scoped = githubInstallationId
        ? owned.filter((o) => o.githubInstallationId === githubInstallationId)
        : owned;
      const installationIds = scoped.map((o) => o.installationId);
      if (installationIds.length === 0) return [];
      const { data, error } = await db
        .from("repositories")
        .select("id, installation_id, owner_login, name, install_state, posture")
        .in("installation_id", installationIds)
        .order("owner_login")
        .order("name");
      if (error) throw error;
      return (data ?? []).map((r) => ({
        id: r.id as string,
        installationId: r.installation_id as string,
        ownerLogin: r.owner_login as string,
        repoName: r.name as string,
        installState: r.install_state as InstallState,
        posture: r.posture as Posture,
      }));
    },

    async userOwnsGithubInstallation(userId, githubInstallationId) {
      const { data, error } = await db
        .from("installation_owners")
        .select("user_id")
        .eq("user_id", userId)
        .eq("github_installation_id", githubInstallationId)
        .maybeSingle();
      if (error) throw error;
      return Boolean(data);
    },

    async userOwnsRepository(userId, repositoryId) {
      const repo = await this.getRepository(repositoryId);
      if (!repo) return false;
      const { data, error } = await db
        .from("installation_owners")
        .select("user_id")
        .eq("user_id", userId)
        .eq("installation_id", repo.installationId)
        .maybeSingle();
      if (error) throw error;
      return Boolean(data);
    },

    async upsertUserProfile(userId, profile) {
      const email = profile.email
        ? normalizeInviteEmail(profile.email)
        : undefined;
      const { error } = await db.from("profiles").upsert(
        {
          id: userId,
          ...(email ? { email } : {}),
          ...(profile.displayName ? { display_name: profile.displayName } : {}),
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" },
      );
      if (error) throw error;
    },

    async getGithubInstallationRole(userId, githubInstallationId) {
      const { data, error } = await db
        .from("installation_owners")
        .select("role")
        .eq("user_id", userId)
        .eq("github_installation_id", githubInstallationId)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      return ((data.role as InstallationRole | null) ?? "owner") as InstallationRole;
    },

    async listMembers(githubInstallationId) {
      const { data: owners, error } = await db
        .from("installation_owners")
        .select("user_id, role, created_at")
        .eq("github_installation_id", githubInstallationId)
        .order("created_at");
      if (error) throw error;
      const rows = owners ?? [];
      const ids = rows.map((r) => r.user_id as string);
      const profiles = new Map<string, { email?: string; displayName?: string }>();
      if (ids.length > 0) {
        const { data: profileRows, error: pErr } = await db
          .from("profiles")
          .select("id, email, display_name")
          .in("id", ids);
        if (pErr) throw pErr;
        for (const p of profileRows ?? []) {
          profiles.set(p.id as string, {
            email: (p.email as string | null) ?? undefined,
            displayName: (p.display_name as string | null) ?? undefined,
          });
        }
      }
      return rows.map((r) => {
        const profile = profiles.get(r.user_id as string);
        return {
          userId: r.user_id as string,
          role: ((r.role as InstallationRole | null) ?? "owner") as InstallationRole,
          email: profile?.email,
          displayName: profile?.displayName,
          createdAt: r.created_at as string,
        };
      });
    },

    async listInvites(githubInstallationId) {
      const now = new Date().toISOString();
      const { data, error } = await db
        .from("installation_invites")
        .select("id, email, status, expires_at, created_at, invited_by")
        .eq("github_installation_id", githubInstallationId)
        .eq("status", "pending")
        .gt("expires_at", now)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map((row) => ({
        id: row.id as string,
        email: row.email as string,
        status: "pending" as const,
        expiresAt: row.expires_at as string,
        createdAt: row.created_at as string,
        invitedBy: row.invited_by as string,
      }));
    },

    async inviteMember(input) {
      if (!isInviteEmail(input.email)) return { status: "invalid_email" };
      const email = normalizeInviteEmail(input.email);
      const role = await this.getGithubInstallationRole(
        input.actorUserId,
        input.githubInstallationId,
      );
      if (!role) return { status: "not_found" };
      if (role !== "owner") return { status: "forbidden" };

      const owned = await this.listInstallationsForOwner(input.actorUserId);
      const install = owned.find(
        (o) => o.githubInstallationId === input.githubInstallationId,
      );
      if (!install) return { status: "not_found" };

      const members = await this.listMembers(input.githubInstallationId);
      if (
        members.some(
          (m) => m.email && normalizeInviteEmail(m.email) === email,
        )
      ) {
        return { status: "already_member" };
      }

      const { token, tokenHash } = createInviteToken();
      const expiresAt = inviteExpiresAt();
      const { data: existing, error: existingErr } = await db
        .from("installation_invites")
        .select("id")
        .eq("installation_id", install.installationId)
        .eq("email", email)
        .eq("status", "pending")
        .maybeSingle();
      if (existingErr) throw existingErr;

      if (existing) {
        const { error } = await db
          .from("installation_invites")
          .update({
            token_hash: tokenHash,
            expires_at: expiresAt,
            invited_by: input.actorUserId,
          })
          .eq("id", existing.id);
        if (error) throw error;
        return {
          status: "rotated",
          inviteId: existing.id as string,
          token,
          email,
          expiresAt,
        };
      }

      const { data: created, error } = await db
        .from("installation_invites")
        .insert({
          installation_id: install.installationId,
          github_installation_id: input.githubInstallationId,
          email,
          token_hash: tokenHash,
          invited_by: input.actorUserId,
          status: "pending",
          expires_at: expiresAt,
        })
        .select("id")
        .single();
      if (error) throw error;
      return {
        status: "created",
        inviteId: created.id as string,
        token,
        email,
        expiresAt,
      };
    },

    async acceptInvite(input) {
      const email = normalizeInviteEmail(input.email);
      await this.upsertUserProfile(input.userId, { email });
      const tokenHash = hashInviteToken(input.token);
      const { data: invite, error } = await db
        .from("installation_invites")
        .select(
          "id, installation_id, github_installation_id, email, status, expires_at",
        )
        .eq("token_hash", tokenHash)
        .maybeSingle();
      if (error) throw error;
      if (!invite) return { status: "not_found" };
      if (invite.status === "revoked") return { status: "revoked" };
      if (invite.status === "expired") return { status: "expired" };
      if (new Date(invite.expires_at as string).getTime() <= Date.now()) {
        await db
          .from("installation_invites")
          .update({ status: "expired" })
          .eq("id", invite.id);
        return { status: "expired" };
      }
      if (normalizeInviteEmail(invite.email as string) !== email) {
        return { status: "email_mismatch" };
      }

      const { data: installRow, error: iErr } = await db
        .from("installations")
        .select("account_login")
        .eq("id", invite.installation_id)
        .maybeSingle();
      if (iErr) throw iErr;

      const { data: existing } = await db
        .from("installation_owners")
        .select("role")
        .eq("user_id", input.userId)
        .eq("installation_id", invite.installation_id)
        .maybeSingle();

      if (!existing) {
        const { error: insertErr } = await db.from("installation_owners").insert({
          user_id: input.userId,
          installation_id: invite.installation_id,
          github_installation_id: invite.github_installation_id,
          role: "member",
        });
        if (insertErr && insertErr.code !== "23505") throw insertErr;
      }

      if (invite.status === "pending") {
        const { error: upErr } = await db
          .from("installation_invites")
          .update({
            status: "accepted",
            accepted_at: new Date().toISOString(),
          })
          .eq("id", invite.id);
        if (upErr) throw upErr;
      }

      const role =
        ((existing?.role as InstallationRole | null) ?? "member") as InstallationRole;
      return {
        status: existing ? "already_member" : "accepted",
        installationId: invite.installation_id as string,
        githubInstallationId: invite.github_installation_id as number,
        accountLogin: (installRow?.account_login as string | null) ?? undefined,
        role,
      };
    },

    async revokeInvite(input) {
      const { data: invite, error } = await db
        .from("installation_invites")
        .select("id, github_installation_id, status")
        .eq("id", input.inviteId)
        .maybeSingle();
      if (error) throw error;
      if (!invite) return "not_found";
      const role = await this.getGithubInstallationRole(
        input.actorUserId,
        invite.github_installation_id as number,
      );
      if (role !== "owner") return "forbidden";
      if (invite.status !== "pending") return "ok";
      const { error: upErr } = await db
        .from("installation_invites")
        .update({ status: "revoked" })
        .eq("id", invite.id);
      if (upErr) throw upErr;
      return "ok";
    },

    async setMemberRole(input) {
      const actorRole = await this.getGithubInstallationRole(
        input.actorUserId,
        input.githubInstallationId,
      );
      if (actorRole !== "owner") return "forbidden";
      const { data: target, error } = await db
        .from("installation_owners")
        .select("user_id, role")
        .eq("user_id", input.userId)
        .eq("github_installation_id", input.githubInstallationId)
        .maybeSingle();
      if (error) throw error;
      if (!target) return "not_found";
      const current = ((target.role as InstallationRole | null) ?? "owner") as InstallationRole;
      if (current === "owner" && input.role === "member") {
        const owners = await countOwners(db, input.githubInstallationId);
        if (owners <= 1) return "last_owner";
      }
      const { error: upErr } = await db
        .from("installation_owners")
        .update({ role: input.role })
        .eq("user_id", input.userId)
        .eq("github_installation_id", input.githubInstallationId);
      if (upErr) throw upErr;
      return "ok";
    },

    async removeMember(input) {
      const actorRole = await this.getGithubInstallationRole(
        input.actorUserId,
        input.githubInstallationId,
      );
      if (!actorRole) return "not_found";
      if (actorRole !== "owner" && input.actorUserId !== input.userId) {
        return "forbidden";
      }
      const { data: target, error } = await db
        .from("installation_owners")
        .select("user_id, role")
        .eq("user_id", input.userId)
        .eq("github_installation_id", input.githubInstallationId)
        .maybeSingle();
      if (error) throw error;
      if (!target) return "not_found";
      const current = ((target.role as InstallationRole | null) ?? "owner") as InstallationRole;
      if (current === "owner") {
        const owners = await countOwners(db, input.githubInstallationId);
        if (owners <= 1) return "last_owner";
      }
      const { error: delErr } = await db
        .from("installation_owners")
        .delete()
        .eq("user_id", input.userId)
        .eq("github_installation_id", input.githubInstallationId);
      if (delErr) throw delErr;
      return "ok";
    },

    async claimJob(owner) {
      await this.reclaimExpiredLeases();
      const { data: candidates, error } = await db
        .from("jobs")
        .select("id, type, status, payload, attempts")
        .eq("status", "pending")
        .lte("available_at", new Date().toISOString())
        .order("created_at", { ascending: true })
        .limit(1);
      if (error) throw error;
      const row = candidates?.[0];
      if (!row) return null;
      const { data: leased, error: leaseErr } = await db
        .from("jobs")
        .update({
          status: "leased",
          lease_owner: owner,
          leased_at: new Date().toISOString(),
          attempts: (row.attempts as number) + 1,
          updated_at: new Date().toISOString(),
        })
        .eq("id", row.id)
        .eq("status", "pending")
        .select("id, type, status, payload, attempts, lease_owner")
        .maybeSingle();
      if (leaseErr) throw leaseErr;
      if (!leased) return null;
      return {
        id: leased.id as string,
        type: leased.type as JobRecord["type"],
        status: leased.status as JobStatus,
        payload: leased.payload as JobRecord["payload"],
        attempts: leased.attempts as number,
        leaseOwner: leased.lease_owner as string | undefined,
      };
    },

    async completeJob(jobId, status, errorMessage) {
      const { error } = await db
        .from("jobs")
        .update({
          status,
          last_error: errorMessage ?? null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", jobId);
      if (error) throw error;
    },

    async failOrRetryJob(jobId, attempts, errorMessage, maxAttempts = MAX_JOB_ATTEMPTS) {
      if (attempts < maxAttempts) {
        const delaySec = Math.min(60, 5 * 2 ** Math.max(0, attempts - 1));
        const availableAt = new Date(Date.now() + delaySec * 1000).toISOString();
        const { error } = await db
          .from("jobs")
          .update({
            status: "pending",
            lease_owner: null,
            leased_at: null,
            available_at: availableAt,
            last_error: errorMessage,
            updated_at: new Date().toISOString(),
          })
          .eq("id", jobId);
        if (error) throw error;
        return "retried";
      }
      const { error: failErr } = await db
        .from("jobs")
        .update({
          status: "failed",
          last_error: errorMessage,
          updated_at: new Date().toISOString(),
        })
        .eq("id", jobId);
      if (failErr) throw failErr;
      return "failed";
    },

    async createAnalysisRun(input) {
      const { data, error } = await db
        .from("analysis_runs")
        .insert({
          pull_request_id: input.pullRequestId,
          repository_id: input.repositoryId,
          commit_sha: input.commitSha,
          status: "pending",
          started_at: new Date().toISOString(),
        })
        .select("id")
        .single();
      if (error) throw error;
      return data.id as string;
    },

    async finishAnalysisRun(runId, result) {
      const { error } = await db
        .from("analysis_runs")
        .update({
          status: result.status,
          catalog_version: result.catalogVersion ?? null,
          error_class: result.errorClass ?? null,
          finished_at: new Date().toISOString(),
        })
        .eq("id", runId);
      if (error) throw error;
    },

    async replaceInstances(runId, instances) {
      const { error: delErr } = await db
        .from("instances")
        .delete()
        .eq("analysis_run_id", runId);
      if (delErr) throw delErr;
      if (instances.length === 0) return;
      const { error } = await db.from("instances").insert(
        instances.map((i) => ({
          id: i.id,
          analysis_run_id: i.analysisRunId,
          repository_id: i.repositoryId,
          pull_request_id: i.pullRequestId,
          signature_id: i.signatureId,
          act: i.act,
          file_path: i.filePath,
          start_line: i.startLine,
          end_line: i.endLine,
          status: i.status,
          fingerprint: i.fingerprint,
          title: i.title ?? null,
          severity: i.severity ?? null,
          confidence: i.confidence ?? null,
          category: i.category ?? null,
          snippet: i.snippet ?? null,
          why_problem: i.whyProblem ?? null,
          why_action_safe: i.whyActionSafe ?? null,
        })),
      );
      if (error) throw error;
    },

    async replaceCorrections(runId, corrections, evidence) {
      const { error: delEv } = await db
        .from("evidence_claims")
        .delete()
        .eq("analysis_run_id", runId);
      if (delEv) throw delEv;
      const { error: delC } = await db
        .from("corrections")
        .delete()
        .eq("analysis_run_id", runId);
      if (delC) throw delC;
      if (corrections.length > 0) {
        const { error } = await db.from("corrections").insert(
          corrections.map((c) => ({
            id: c.id,
            instance_id: c.instanceId,
            analysis_run_id: c.analysisRunId,
            pull_request_id: c.pullRequestId,
            ready: c.ready,
            lifecycle: c.lifecycle,
            patch_unified: c.patchUnified,
            new_file_content: c.newFileContent,
            previous_file_content: c.previousFileContent ?? null,
            file_path: c.filePath,
            commit_sha: c.commitSha,
            files_json: c.files ?? null,
            change_set_id: c.changeSetId ?? null,
          })),
        );
        if (error) throw error;
      }
      if (evidence.length > 0) {
        const { error } = await db.from("evidence_claims").insert(
          evidence.map((e) => ({
            id: e.id,
            correction_id: e.correctionId ?? null,
            analysis_run_id: e.analysisRunId ?? runId,
            claim_key: e.claimKey,
            grade: e.grade,
            note: e.note ?? null,
          })),
        );
        if (error) throw error;
      }
    },

    async replaceImprovementPlan(runId, plan, pullRequestId) {
      const { error: delErr } = await db
        .from("improvement_plans")
        .delete()
        .eq("analysis_run_id", runId);
      if (delErr) throw delErr;
      const { error } = await db.from("improvement_plans").insert({
        id: plan.id,
        analysis_run_id: runId,
        repository_id: plan.repositoryId,
        pull_request_id: pullRequestId ?? null,
        status: plan.status,
        scope: plan.scope,
        summary: plan.summary,
        overall_risk: plan.overallRisk,
        overall_confidence: plan.overallConfidence,
        instance_ids: plan.instanceIds,
        domains: plan.domains,
        plan_steps: plan.planSteps,
        evidence: plan.evidence,
        created_at: plan.createdAt,
      });
      if (error) throw error;
    },

    async getLatestPlan(repositoryId) {
      const { data, error } = await db
        .from("improvement_plans")
        .select("*")
        .eq("repository_id", repositoryId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      return rowToStoredPlan(data);
    },

    async getPlanForAnalysisRun(runId) {
      const { data, error } = await db
        .from("improvement_plans")
        .select("*")
        .eq("analysis_run_id", runId)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      return rowToStoredPlan(data);
    },

    async listOpenInstancesForRepository(repositoryId) {
      const { data: prs, error: prErr } = await db
        .from("pull_requests")
        .select("id")
        .eq("repository_id", repositoryId);
      if (prErr) throw prErr;
      const prIds = (prs ?? []).map((p) => p.id as string);
      if (prIds.length === 0) return [];
      const { data, error } = await db
        .from("instances")
        .select("*")
        .in("pull_request_id", prIds)
        .eq("status", "open");
      if (error) throw error;
      return (data ?? []).map((row) => ({
        id: row.id as string,
        signatureId: row.signature_id as string,
        analysisRunId: row.analysis_run_id as string,
        repositoryId: row.repository_id as string,
        pullRequestId: row.pull_request_id as string,
        act: row.act as Instance["act"],
        filePath: row.file_path as string,
        startLine: row.start_line as number,
        endLine: row.end_line as number,
        status: row.status as Instance["status"],
        fingerprint: row.fingerprint as string,
        title: (row.title as string | undefined) ?? undefined,
        severity: (row.severity as Instance["severity"] | undefined) ?? undefined,
        confidence:
          (row.confidence as number | undefined) ?? undefined,
        category: (row.category as string | undefined) ?? undefined,
        snippet: (row.snippet as string | undefined) ?? undefined,
        whyProblem: (row.why_problem as string | undefined) ?? undefined,
        whyActionSafe: (row.why_action_safe as string | undefined) ?? undefined,
      }));
    },

    async countReadyCorrectionsForRepository(repositoryId) {
      const { data: prs, error: prErr } = await db
        .from("pull_requests")
        .select("id")
        .eq("repository_id", repositoryId);
      if (prErr) throw prErr;
      const prIds = (prs ?? []).map((p) => p.id as string);
      if (prIds.length === 0) return 0;
      const { data, error } = await db
        .from("corrections")
        .select("id")
        .in("pull_request_id", prIds)
        .eq("ready", true)
        .eq("lifecycle", "available");
      if (error) throw error;
      return (data ?? []).length;
    },

    async replaceChangeSets(runId, changeSets) {
      const { error: delErr } = await db
        .from("change_sets")
        .delete()
        .eq("analysis_run_id", runId);
      if (delErr) throw delErr;
      if (changeSets.length === 0) return;

      const { data: run } = await db
        .from("analysis_runs")
        .select("repository_id, pull_request_id")
        .eq("id", runId)
        .maybeSingle();

      const { error } = await db.from("change_sets").insert(
        changeSets.map((cs) => ({
          id: cs.id,
          analysis_run_id: runId,
          repository_id: (run?.repository_id as string) ?? null,
          pull_request_id: (run?.pull_request_id as string) ?? null,
          correction_id: cs.correctionId ?? null,
          plan_step_id: cs.planStepId ?? null,
          restructure_plan_id: cs.restructurePlanId ?? null,
          kind: cs.kind,
          summary: cs.summary,
          status: cs.status,
          confidence: cs.confidence,
          affected_files: cs.affectedFiles,
          operations: cs.operations,
          blast_radius: cs.blastRadius,
          evidence: cs.evidence,
          validation_requirements: cs.validationRequirements,
        })),
      );
      if (error) throw error;
    },

    async getStoredChangeSet(changeSetId) {
      const { data, error } = await db
        .from("change_sets")
        .select("*")
        .eq("id", changeSetId)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      return rowToChangeSet(data);
    },

    async listChangeSetsForRepository(repositoryId) {
      const { data, error } = await db
        .from("change_sets")
        .select("*")
        .eq("repository_id", repositoryId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map((row) => rowToChangeSet(row));
    },

    async setPreparedCorrection(pullRequestId, correctionId) {
      const { error } = await db.from("prepared_corrections").upsert({
        pull_request_id: pullRequestId,
        correction_id: correctionId,
        prepared_at: new Date().toISOString(),
      });
      if (error) throw error;
    },

    async getPreparedCorrectionId(pullRequestId) {
      const { data, error } = await db
        .from("prepared_corrections")
        .select("correction_id")
        .eq("pull_request_id", pullRequestId)
        .maybeSingle();
      if (error) throw error;
      return (data?.correction_id as string | undefined) ?? null;
    },

    async clearPreparedCorrection(pullRequestId) {
      const { error } = await db
        .from("prepared_corrections")
        .delete()
        .eq("pull_request_id", pullRequestId);
      if (error) throw error;
    },

    async listHistoryEvents(repositoryId, limit = 50) {
      const { data, error } = await db
        .from("history_events")
        .select("*")
        .eq("repository_id", repositoryId)
        .order("created_at", { ascending: false })
        .limit(limit);
      if (error) throw error;
      return (data ?? []).map((row) => ({
        id: row.id as string,
        repositoryId: row.repository_id as string,
        pullRequestId: (row.pull_request_id as string | null) ?? undefined,
        type: row.type as string,
        createdAt: row.created_at as string,
        payload: (row.payload as Record<string, unknown>) ?? {},
      }));
    },

    async upsertVerdict(verdict) {
      const { error } = await db.from("verdicts").upsert(
        {
          id: verdict.id,
          pull_request_id: verdict.pullRequestId,
          analysis_run_id: verdict.analysisRunId,
          commit_sha: verdict.commitSha,
          state: verdict.state,
          computed_at: verdict.computedAt,
        },
        { onConflict: "analysis_run_id" },
      );
      if (error) throw error;
    },

    async getPublication(pullRequestId, commitSha) {
      const { data, error } = await db
        .from("pr_publications")
        .select("github_check_run_id, github_comment_id")
        .eq("pull_request_id", pullRequestId)
        .eq("commit_sha", commitSha)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      return {
        githubCheckRunId: (data.github_check_run_id as number | null) ?? null,
        githubCommentId: (data.github_comment_id as number | null) ?? null,
      };
    },

    async upsertPublication(input) {
      const { error } = await db.from("pr_publications").upsert(
        {
          pull_request_id: input.pullRequestId,
          commit_sha: input.commitSha,
          github_check_run_id: input.githubCheckRunId ?? null,
          github_comment_id: input.githubCommentId ?? null,
          check_conclusion: input.checkConclusion ?? null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "pull_request_id,commit_sha" },
      );
      if (error) throw error;
    },

    async getRepoInstallState(repositoryId) {
      const { data, error } = await db
        .from("repositories")
        .select("install_state")
        .eq("id", repositoryId)
        .single();
      if (error) throw error;
      return data.install_state as InstallState;
    },

    async updatePullRequestHead(pullRequestId, headSha) {
      const { error } = await db
        .from("pull_requests")
        .update({
          head_sha: headSha,
          last_analyzed_sha: headSha,
          updated_at: new Date().toISOString(),
        })
        .eq("id", pullRequestId);
      if (error) throw error;
    },

    async getReadyCorrectionForPr(pullRequestId, commitSha) {
      const { data, error } = await db
        .from("corrections")
        .select("*")
        .eq("pull_request_id", pullRequestId)
        .eq("commit_sha", commitSha)
        .eq("ready", true)
        .eq("lifecycle", "available")
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      return mapCorrection(data);
    },

    async getCorrection(correctionId) {
      const { data, error } = await db
        .from("corrections")
        .select("*")
        .eq("id", correctionId)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      return mapCorrection(data);
    },

    async updateCorrectionLifecycle(correctionId, lifecycle) {
      const { error } = await db
        .from("corrections")
        .update({ lifecycle })
        .eq("id", correctionId);
      if (error) throw error;
    },

    async updateInstanceStatus(instanceId, status) {
      const { error } = await db
        .from("instances")
        .update({ status })
        .eq("id", instanceId);
      if (error) throw error;
    },

    async recordDecision(input) {
      const { data, error } = await db
        .from("decisions")
        .insert({
          pull_request_id: input.pullRequestId,
          type: input.type,
          instance_id: input.instanceId ?? null,
          correction_id: input.correctionId ?? null,
          commit_sha: input.commitSha,
          result: input.result,
          actor: input.actor ?? null,
          error_note: input.errorNote ?? null,
        })
        .select("id")
        .single();
      if (error) throw error;
      return data.id as string;
    },

    async getPullRequestContext(pullRequestId) {
      const { data: pr, error } = await db
        .from("pull_requests")
        .select("id, repository_id, github_pr_number, head_sha")
        .eq("id", pullRequestId)
        .maybeSingle();
      if (error) throw error;
      if (!pr) return null;
      const { data: repo, error: rErr } = await db
        .from("repositories")
        .select("id, installation_id, owner_login, name")
        .eq("id", pr.repository_id)
        .single();
      if (rErr) throw rErr;
      const { data: inst, error: iErr } = await db
        .from("installations")
        .select("id, github_installation_id")
        .eq("id", repo.installation_id)
        .single();
      if (iErr) throw iErr;
      return {
        pullRequestId: pr.id as string,
        repositoryId: pr.repository_id as string,
        githubPrNumber: pr.github_pr_number as number,
        headSha: (pr.head_sha as string | null) ?? null,
        ownerLogin: repo.owner_login as string,
        repoName: repo.name as string,
        installationId: inst.id as string,
        githubInstallationId: inst.github_installation_id as number,
      };
    },

    async listInstancesForPullRequest(pullRequestId) {
      const { data, error } = await db
        .from("instances")
        .select("*")
        .eq("pull_request_id", pullRequestId);
      if (error) throw error;
      return (data ?? []).map((r) => ({
        id: r.id as string,
        signatureId: r.signature_id as string,
        analysisRunId: r.analysis_run_id as string,
        repositoryId: r.repository_id as string,
        pullRequestId: r.pull_request_id as string,
        act: r.act as Instance["act"],
        filePath: r.file_path as string,
        startLine: r.start_line as number,
        endLine: r.end_line as number,
        status: r.status as Instance["status"],
        fingerprint: r.fingerprint as string,
      }));
    },

    async listOpenInstances(pullRequestId) {
      const { data, error } = await db
        .from("instances")
        .select("*")
        .eq("pull_request_id", pullRequestId)
        .eq("status", "open");
      if (error) throw error;
      return (data ?? []).map((r) => ({
        id: r.id as string,
        signatureId: r.signature_id as string,
        analysisRunId: r.analysis_run_id as string,
        repositoryId: r.repository_id as string,
        pullRequestId: r.pull_request_id as string,
        act: r.act as Instance["act"],
        filePath: r.file_path as string,
        startLine: r.start_line as number,
        endLine: r.end_line as number,
        status: r.status as Instance["status"],
        fingerprint: r.fingerprint as string,
      }));
    },

    async listDecisions(pullRequestId) {
      const { data, error } = await db
        .from("decisions")
        .select("type, instance_id, result")
        .eq("pull_request_id", pullRequestId);
      if (error) throw error;
      return (data ?? []).map((d) => ({
        type: d.type as string,
        instanceId: (d.instance_id as string | null) ?? null,
        result: d.result as string,
      }));
    },

    async writeOutcomes(outcomes) {
      if (outcomes.length === 0) return;
      const { error } = await db.from("outcomes").upsert(
        outcomes.map((o) => ({
          id: o.id,
          repository_id: o.repositoryId,
          pull_request_id: o.pullRequestId,
          instance_id: o.instanceId,
          signature_id: o.signatureId,
          polarity: o.polarity,
          merged_at: o.mergedAt,
        })),
        { onConflict: "pull_request_id,instance_id" },
      );
      if (error) throw error;
    },

    async listOutcomes(repositoryId) {
      let q = db.from("outcomes").select("*").order("merged_at", {
        ascending: false,
      });
      if (repositoryId) q = q.eq("repository_id", repositoryId);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []).map((o) => ({
        id: o.id as string,
        repositoryId: o.repository_id as string,
        pullRequestId: o.pull_request_id as string,
        instanceId: o.instance_id as string,
        signatureId: o.signature_id as string,
        polarity: o.polarity as Outcome["polarity"],
        mergedAt: o.merged_at as string,
      }));
    },

    async writeHistoryEvent(input) {
      const { error } = await db.from("history_events").insert({
        repository_id: input.repositoryId,
        pull_request_id: input.pullRequestId ?? null,
        type: input.type,
        payload: input.payload,
      });
      if (error) throw error;
    },

    async listRepositories() {
      const { data, error } = await db
        .from("repositories")
        .select("id, installation_id, owner_login, name, install_state, posture")
        .order("owner_login")
        .order("name");
      if (error) throw error;
      return (data ?? []).map((r) => ({
        id: r.id as string,
        installationId: r.installation_id as string,
        ownerLogin: r.owner_login as string,
        repoName: r.name as string,
        installState: r.install_state as InstallState,
        posture: r.posture as Posture,
      }));
    },

    async getRepository(repositoryId) {
      const { data, error } = await db
        .from("repositories")
        .select("id, installation_id, owner_login, name, install_state, posture")
        .eq("id", repositoryId)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      return {
        id: data.id as string,
        installationId: data.installation_id as string,
        ownerLogin: data.owner_login as string,
        repoName: data.name as string,
        installState: data.install_state as InstallState,
        posture: data.posture as Posture,
      };
    },

    async updateRepositorySettings(repositoryId, patch) {
      const updates: Record<string, string> = {};
      if (patch.posture) updates.posture = patch.posture;
      if (patch.installState) updates.install_state = patch.installState;
      if (Object.keys(updates).length === 0) {
        return this.getRepository(repositoryId);
      }
      const { data, error } = await db
        .from("repositories")
        .update(updates)
        .eq("id", repositoryId)
        .select("id, installation_id, owner_login, name, install_state, posture")
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      return {
        id: data.id as string,
        installationId: data.installation_id as string,
        ownerLogin: data.owner_login as string,
        repoName: data.name as string,
        installState: data.install_state as InstallState,
        posture: data.posture as Posture,
      };
    },

    async getRepositoryAttention(repositoryId) {
      const { data: prRows, error: prErr } = await db
        .from("pull_requests")
        .select("id")
        .eq("repository_id", repositoryId);
      if (prErr) throw prErr;
      const prIds = (prRows ?? []).map((p) => p.id as string);
      if (prIds.length === 0) return "none";

      const { data: openInst, error: iErr } = await db
        .from("instances")
        .select("id, act")
        .in("pull_request_id", prIds)
        .eq("status", "open");
      if (iErr) throw iErr;
      if (!openInst || openInst.length === 0) return "none";

      const openIds = openInst.map((i) => i.id as string);
      const { data: readyCorr, error: cErr } = await db
        .from("corrections")
        .select("id")
        .in("instance_id", openIds)
        .eq("ready", true)
        .eq("lifecycle", "available")
        .limit(1);
      if (cErr) throw cErr;
      if (readyCorr && readyCorr.length > 0) return "corrections_ready";
      return "needs_judgment";
    },

    async countPullRequests(repositoryId) {
      const { count, error } = await db
        .from("pull_requests")
        .select("id", { count: "exact", head: true })
        .eq("repository_id", repositoryId);
      if (error) throw error;
      return count ?? 0;
    },
  };
}

function rowToChangeSet(data: Record<string, unknown>): ChangeSet {
  return {
    id: data.id as string,
    planStepId: (data.plan_step_id as string | null) ?? undefined,
    affectedFiles: (data.affected_files as string[]) ?? [],
    operations: (data.operations as ChangeSet["operations"]) ?? [],
    blastRadius: (data.blast_radius as ChangeSet["blastRadius"]) ?? {
      files: [],
      modules: [],
      dependents: [],
    },
    confidence: Number(data.confidence ?? 0),
    evidence: (data.evidence as ChangeSet["evidence"]) ?? {
      supportingInstances: [],
      supportingEvidence: [],
      confidenceFactors: [],
      uncertainties: [],
    },
    validationRequirements:
      (data.validation_requirements as string[]) ?? [],
    status: data.status as ChangeSet["status"],
    correctionId: (data.correction_id as string | null) ?? undefined,
    restructurePlanId:
      (data.restructure_plan_id as string | null) ?? undefined,
    kind: data.kind as ChangeSet["kind"],
    summary: (data.summary as string) ?? "",
  };
}

function rowToStoredPlan(data: Record<string, unknown>): StoredImprovementPlan {
  return {
    analysisRunId: data.analysis_run_id as string,
    pullRequestId: (data.pull_request_id as string | null) ?? undefined,
    plan: {
      id: data.id as string,
      repositoryId: data.repository_id as string,
      createdAt: data.created_at as string,
      status: data.status as ImprovementPlan["status"],
      scope: (data.scope as string) ?? "",
      summary: (data.summary as string) ?? "",
      instanceIds: (data.instance_ids as string[]) ?? [],
      domains: (data.domains as string[]) ?? [],
      planSteps: (data.plan_steps as ImprovementPlan["planSteps"]) ?? [],
      overallRisk: data.overall_risk as ImprovementPlan["overallRisk"],
      overallConfidence: Number(data.overall_confidence ?? 0),
      evidence: (data.evidence as ImprovementPlan["evidence"]) ?? {
        supportingInstances: [],
        supportingEvidence: [],
        confidenceFactors: [],
        uncertainties: [],
      },
    },
  };
}

function mapCorrection(data: Record<string, unknown>): StoredCorrection {
  const filesRaw = data.files_json ?? data.files;
  let files: StoredCorrection["files"];
  if (typeof filesRaw === "string") {
    try {
      files = JSON.parse(filesRaw) as StoredCorrection["files"];
    } catch {
      files = undefined;
    }
  } else if (Array.isArray(filesRaw)) {
    files = filesRaw as StoredCorrection["files"];
  }

  return {
    id: data.id as string,
    instanceId: data.instance_id as string,
    analysisRunId: data.analysis_run_id as string,
    pullRequestId: data.pull_request_id as string,
    ready: Boolean(data.ready),
    lifecycle: data.lifecycle as string,
    patchUnified: data.patch_unified as string,
    newFileContent: data.new_file_content as string,
    previousFileContent: (data.previous_file_content as string | null) ?? undefined,
    filePath: data.file_path as string,
    commitSha: data.commit_sha as string,
    files,
    changeSetId: (data.change_set_id as string | null) ?? undefined,
  };
}

async function countOwners(
  db: DevRefractSupabase,
  githubInstallationId: number,
): Promise<number> {
  const { data, error } = await db
    .from("installation_owners")
    .select("user_id")
    .eq("github_installation_id", githubInstallationId)
    .eq("role", "owner");
  if (error) throw error;
  return data?.length ?? 0;
}

async function joinViaPendingInvite(
  db: DevRefractSupabase,
  input: {
    userId: string;
    email: string;
    installationId: string;
    githubInstallationId: number;
  },
): Promise<boolean> {
  const now = new Date().toISOString();
  const { data: invite, error } = await db
    .from("installation_invites")
    .select("id")
    .eq("installation_id", input.installationId)
    .eq("email", input.email)
    .eq("status", "pending")
    .gt("expires_at", now)
    .maybeSingle();
  if (error) throw error;
  if (!invite) return false;

  const { error: insertErr } = await db.from("installation_owners").insert({
    user_id: input.userId,
    installation_id: input.installationId,
    github_installation_id: input.githubInstallationId,
    role: "member",
  });
  if (insertErr && insertErr.code !== "23505") throw insertErr;

  const { error: upErr } = await db
    .from("installation_invites")
    .update({
      status: "accepted",
      accepted_at: now,
    })
    .eq("id", invite.id);
  if (upErr) throw upErr;
  return true;
}

// silence unused import warnings for payload types used in docs
void 0 as unknown as ApplyCorrectionJobPayload;
void 0 as unknown as OutcomeAttributionJobPayload;
