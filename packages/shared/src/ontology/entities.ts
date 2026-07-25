import type {
  Act,
  CatalogDomain,
  ChangeSetStatus,
  CorrectionLifecycle,
  EvidenceGrade,
  ImprovementPlanStatus,
  InstanceStatus,
  OutcomePolarity,
  PlanRisk,
  PRVerdictState,
  RestructureOperationType,
  RestructurePlanStatus,
} from "./enums.js";

/** Catalog Signature reference (stable product identity) */
export interface SignatureRef {
  /** Stable catalog id, e.g. fetch_in_component */
  id: string;
  humanName: string;
  defaultAct: Act;
  /**
   * Product domain lane (Phase F+).
   * Structural catalog remains the v1 core; Security is admitted under trust law.
   */
  domain?: CatalogDomain;
}

/** Concrete occurrence of a Signature on an analysis HEAD */
export interface Instance {
  id: string;
  signatureId: string;
  analysisRunId: string;
  repositoryId: string;
  pullRequestId: string;
  act: Act;
  filePath: string;
  startLine: number;
  endLine: number;
  status: InstanceStatus;
  fingerprint: string;
  /** Human title for trust UX */
  title?: string;
  severity?: "low" | "medium" | "high";
  /** 0–100 */
  confidence?: number;
  category?: string;
  /** Code evidence excerpt */
  snippet?: string;
  whyProblem?: string;
  /** Why Correct is safe, or why Advise has no auto-fix */
  whyActionSafe?: string;
  /** Trust tier A/B/C when Correct was considered */
  trustTier?: "A" | "B" | "C";
  /** Structured evidence factors (static/ast/graph) */
  evidenceFactors?: Array<{
    kind: "positive" | "negative" | "uncertainty";
    source: "static" | "ast" | "graph" | "transform" | "sandbox";
    summary: string;
  }>;
  uncertaintyFactors?: string[];
}

/** Deterministic diff package when Act allows Correct */
export interface Correction {
  id: string;
  instanceId: string;
  analysisRunId: string;
  pullRequestId: string;
  ready: boolean;
  lifecycle: CorrectionLifecycle;
  /** Unified diff text (or storage key) */
  patchRef: string;
  filePath: string;
  commitSha: string;
}

/** Graded claim supporting validation / Correct readiness */
export interface EvidenceClaim {
  id: string;
  correctionId?: string;
  analysisRunId?: string;
  claimKey: string;
  grade: EvidenceGrade;
  note?: string;
  /** Optional structured factors for trust UX */
  factors?: Array<{
    kind: "positive" | "negative" | "uncertainty";
    source: string;
    summary: string;
  }>;
}

/** One Engine execution against a SHA */
export interface AnalysisRun {
  id: string;
  pullRequestId: string;
  repositoryId: string;
  commitSha: string;
  status: "pending" | "succeeded" | "failed";
  catalogVersion?: string;
  errorClass?: string;
  startedAt?: string;
  finishedAt?: string;
}

/** Apex verdict for a commit SHA */
export interface Verdict {
  id: string;
  pullRequestId: string;
  analysisRunId: string;
  commitSha: string;
  state: PRVerdictState;
  computedAt: string;
}

/** Terminal Outcome at merge */
export interface Outcome {
  id: string;
  repositoryId: string;
  pullRequestId: string;
  instanceId: string;
  signatureId: string;
  polarity: OutcomePolarity;
  mergedAt: string;
}

/** Append-only history pointer (payload shaped per event type later) */
export interface HistoryEventRef {
  id: string;
  repositoryId: string;
  pullRequestId?: string;
  type: string;
  createdAt: string;
}

/**
 * Evidence packet for ImprovementPlan / PlanStep (Phase C).
 * Never invent architecture — uncertainties must be honest.
 */
export interface PlanEvidence {
  supportingInstances: string[];
  supportingEvidence: string[];
  confidenceFactors: string[];
  uncertainties: string[];
}

/**
 * One recommended improvement step — trusted recommendation, not execution.
 * May optionally reference a Correction; does not apply it.
 */
export interface PlanStep {
  id: string;
  order: number;
  title: string;
  description: string;
  instanceIds: string[];
  act: Act;
  correctionId?: string;
  /** Phase D — coordinated multi-file change (optional; not executed by planner) */
  changeSetId?: string;
  /** Phase E — structural plan derived from this step */
  restructurePlanId?: string;
  affectedFiles: string[];
  affectedDomains: string[];
  risk: PlanRisk;
  /** 0–100 */
  confidence: number;
  evidence: PlanEvidence;
  /** Prerequisite PlanStep ids */
  dependencies: string[];
  validationRequirements: string[];
}

/**
 * Strategic improvement proposal over Instances / domains (OBJ-AMD=A).
 * Bridge between Understanding and future execution — does not mutate code.
 */
export interface ImprovementPlan {
  id: string;
  repositoryId: string;
  createdAt: string;
  status: ImprovementPlanStatus;
  scope: string;
  summary: string;
  instanceIds: string[];
  domains: string[];
  planSteps: PlanStep[];
  overallRisk: PlanRisk;
  /** 0–100 */
  overallConfidence: number;
  evidence: PlanEvidence;
}

/** One file operation inside a ChangeSet (Phase D) */
export interface ChangeSetOperation {
  path: string;
  kind: "create" | "modify" | "delete";
  /** Full content after change (omit for delete) */
  afterContent?: string;
  /** Full content before change (omit for create) */
  beforeContent?: string;
}

/**
 * Coordinated multi-file Correct (Phase D).
 * Never a loose bag of unrelated edits — always PlanStep-bound when planned.
 * Difference:
 * - ImprovementPlan = strategy
 * - PlanStep = recommendation
 * - ChangeSet = bounded executable multi-file mutation
 * - Correction = may be single-file or backed by a ChangeSet
 */
export interface ChangeSet {
  id: string;
  planStepId?: string;
  affectedFiles: string[];
  operations: ChangeSetOperation[];
  blastRadius: {
    files: string[];
    modules: string[];
    dependents: string[];
  };
  /** 0–100 */
  confidence: number;
  evidence: PlanEvidence;
  validationRequirements: string[];
  status: ChangeSetStatus;
  /** Optional link to packaged Correction */
  correctionId?: string;
  /** Phase E — originating RestructurePlan */
  restructurePlanId?: string;
  kind:
    | "extract_shared_utility"
    | "extract_service_boundary"
    | "multi_file_correct"
    | "restructure_move"
    | "restructure_extract"
    | "restructure_boundary"
    | "restructure_relocate";
  summary: string;
}

/**
 * One bounded structural operation (Phase E).
 * Never a free-form rewrite — type is one of four controlled kinds.
 */
export interface RestructureOperation {
  id: string;
  type: RestructureOperationType;
  source: string;
  destination: string;
  affectedFiles: string[];
  dependencies: string[];
  reason: string;
  risk: PlanRisk;
  /** 0–100 */
  confidence: number;
  evidence: PlanEvidence;
  validationRequirements: string[];
}

/**
 * Proposed structural improvement (Phase E).
 * Difference:
 * - ImprovementPlan = overall strategy
 * - PlanStep = one strategic recommendation
 * - RestructurePlan = bounded structural target + operations
 * - ChangeSet = executable file mutations derived from operations
 * - Correction = local / multi-file code Correct (may back a ChangeSet)
 */
export interface RestructurePlan {
  id: string;
  repositoryId: string;
  createdAt: string;
  status: RestructurePlanStatus;
  domain: string;
  problemStatement: string;
  currentStructure: string;
  targetStructure: string;
  relatedInstances: string[];
  operations: RestructureOperation[];
  affectedFiles: string[];
  affectedDomains: string[];
  blastRadius: {
    files: string[];
    modules: string[];
    dependents: string[];
  };
  risk: PlanRisk;
  /** 0–100 — never claim unattended-safe */
  confidence: number;
  evidence: PlanEvidence;
  validationRequirements: string[];
  planStepId?: string;
  changeSetId?: string;
}
