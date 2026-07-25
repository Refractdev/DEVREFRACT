import type {
  Act,
  ImprovementPlanStatus,
  InstallState,
  OutcomePolarity,
  PlanRisk,
  Posture,
} from "../ontology/enums.js";
import type { PlanEvidence } from "../ontology/entities.js";

/** Web memory read models — Outcomes + Phase G.1 plan/integrity (no vanity scores) */

export interface MemoryRepository {
  id: string;
  ownerLogin: string;
  name: string;
  installState: InstallState;
  posture: Posture;
  /** Scarce attention signal — not a score */
  attention: "none" | "needs_judgment" | "corrections_ready";
  openPrCount: number;
}

export interface MemoryOutcomeRow {
  id: string;
  repositoryId: string;
  pullRequestId: string;
  instanceId: string;
  signatureId: string;
  polarity: OutcomePolarity;
  mergedAt: string;
}

export interface MemoryOverview {
  coldStart: boolean;
  coldStartN: number;
  outcomeCount: number;
  avoided: number;
  shipped: number;
  neutral: number;
  /** Top Signature ids by frequency among Avoided+Shipped — empty while cold */
  topSignatures: Array<{ signatureId: string; count: number }>;
  leadSentence: string;
}

export interface MemoryMergeChecks {
  repositoryId: string;
  installState: InstallState;
  posture: Posture;
  requireCheckHint: string;
}

export interface MemoryAccount {
  displayName: string;
  githubConnected: boolean;
  note: string;
}

export interface MemoryHistory {
  repositoryId: string;
  rows: MemoryOutcomeRow[];
}

/** Phase G.1 — plan step as shown to humans (Evidence preserved) */
export interface MemoryPlanStep {
  id: string;
  order: number;
  title: string;
  description: string;
  act: Act;
  risk: PlanRisk;
  confidence: number;
  affectedDomains: string[];
  affectedFiles: string[];
  instanceIds: string[];
  correctionId?: string;
  changeSetId?: string;
  evidence: PlanEvidence;
  validationRequirements: string[];
  /** Derived: Correct-ready vs manual remediation */
  recommendedAction: string;
  /**
   * Phase G.2 — whether Refract can prepare an existing packaged Correct/ChangeSet.
   * Never invents transforms; false when Advise-only or Correct not ready.
   */
  canPrepare: boolean;
  prepareStatus: "ready" | "advise_only" | "no_correction" | "not_ready";
  cannotPrepareReason?: string;
}

/** Phase G.1 — ImprovementPlan projection for API / Web */
export interface MemoryImprovementPlan {
  id: string;
  repositoryId: string;
  analysisRunId: string;
  createdAt: string;
  status: ImprovementPlanStatus;
  scope: string;
  summary: string;
  overallRisk: PlanRisk;
  overallConfidence: number;
  domains: string[];
  instanceIds: string[];
  evidence: PlanEvidence;
  steps: MemoryPlanStep[];
}

export type MemoryAttentionKind =
  | "security"
  | "architecture"
  | "maintenance"
  | "other";

/** One attention narrative — Evidence-backed, never a fake health score */
export interface MemoryAttentionArea {
  kind: MemoryAttentionKind;
  title: string;
  detail: string;
  requiresManualAction: boolean;
  confidence?: number;
  uncertainties: string[];
}

/**
 * Phase G.1 — repository integrity summary.
 * Answers: what is the current state? What first? Why? What can Refract safely help with?
 */
export interface MemoryRepositoryIntegrity {
  repositoryId: string;
  ownerLogin: string;
  name: string;
  leadSentence: string;
  /** ISO timestamp of latest plan, or null when unknown */
  analyzedAt: string | null;
  openFindingCount: number;
  correctReadyCount: number;
  securityFindingCount: number;
  attentionAreas: MemoryAttentionArea[];
  latestPlan: MemoryImprovementPlan | null;
  /** Honest gaps — ownership unknown, no analysis yet, etc. */
  unknowns: string[];
}

/** Phase G.2 — ChangeSet / Correction preview before GitHub Accept */
export interface MemoryChangeSetFile {
  path: string;
  kind: "create" | "modify" | "delete";
}

export interface MemoryChangeSetPreview {
  changeSetId?: string;
  correctionId: string;
  kind: string;
  summary: string;
  confidence: number;
  riskNote: string;
  files: MemoryChangeSetFile[];
  validationRequirements: string[];
  evidence: PlanEvidence;
  /** Accept stays on GitHub */
  acceptHint: string;
}

/** Phase G.2 — result of preparing a plan step (no apply) */
export interface MemoryPrepareResult {
  repositoryId: string;
  planStepId: string;
  prepared: boolean;
  reason?: string;
  preview?: MemoryChangeSetPreview;
  pullRequestId?: string;
}

/** Phase G.2 — real repository memory events (not vanity scores) */
export interface MemoryRepositoryEvent {
  id: string;
  repositoryId: string;
  pullRequestId?: string;
  type: string;
  createdAt: string;
  summary: string;
  payload: Record<string, unknown>;
}

/** Security catalog Signature ids (Phase F) — product labeling */
export const SECURITY_SIGNATURE_IDS: readonly string[] = [
  "secret_in_source",
  "dangerous_code_execution",
  "unsafe_command_execution",
  "sql_injection_risk",
  "weak_cryptography",
] as const;

export const ARCHITECTURE_SIGNATURE_IDS: readonly string[] = [
  "fetch_in_component",
  "business_logic_in_ui",
  "layer_violation",
  "prop_drilling",
  "architecture_contract_violation",
] as const;
