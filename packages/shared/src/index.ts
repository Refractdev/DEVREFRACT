export type {
  Act,
  PRVerdictState,
  GateEffect,
  Posture,
  InstallState,
  OutcomePolarity,
  EvidenceGrade,
  DecisionType,
  CorrectionLifecycle,
  InstanceStatus,
  ImprovementPlanStatus,
  PlanRisk,
  ChangeSetStatus,
  RestructurePlanStatus,
  RestructureOperationType,
  CatalogDomain,
} from "./ontology/enums.js";

export type {
  SignatureRef,
  Instance,
  AnalysisRun,
  Correction,
  EvidenceClaim,
  Verdict,
  Outcome,
  HistoryEventRef,
  PlanEvidence,
  PlanStep,
  ImprovementPlan,
  ChangeSetOperation,
  ChangeSet,
  RestructureOperation,
  RestructurePlan,
} from "./ontology/entities.js";

export type {
  JobType,
  JobStatus,
  AnalysisJobTrigger,
  AnalysisJobPayload,
  ApplyCorrectionJobPayload,
  RollbackCorrectionJobPayload,
  OutcomeAttributionJobPayload,
  JobPayload,
  WebhookIngestMeta,
  JobRecord,
} from "./events/jobs.js";

export { MAX_JOB_ATTEMPTS } from "./events/jobs.js";

export type {
  ContractExportTarget,
  BoundaryRuleKind,
  ContractBoundary,
  ContractStructuralRule,
  ArchitectureContractMetadata,
  ArchitectureContract,
  ContractViolationSeverity,
  ContractViolationEvidence,
  ContractViolation,
} from "./contract/architectureContract.js";

export {
  ARCHITECTURE_CONTRACT_PATH,
  ARCHITECTURE_CONTRACT_SCHEMA_VERSION,
  normalizeContractPosture,
  isContractPostureAlias,
} from "./contract/architectureContract.js";

/** Verdict precedence (highest first) — P1-S */
export const VERDICT_PRECEDENCE = [
  "error",
  "blocked",
  "corrections_ready",
  "needs_judgment",
  "healthy",
  "pending",
] as const;

/** Default repository posture (G1) */
export const DEFAULT_POSTURE = "balanced" as const;

/** Cold-start merges required before Confidence trend claims (CF-R) */
export const CONFIDENCE_COLD_START_N = 5;

export type {
  MemoryRepository,
  MemoryOutcomeRow,
  MemoryOverview,
  MemoryMergeChecks,
  MemoryAccount,
  MemoryHistory,
  MemoryPlanStep,
  MemoryImprovementPlan,
  MemoryAttentionKind,
  MemoryAttentionArea,
  MemoryRepositoryIntegrity,
  MemoryChangeSetFile,
  MemoryChangeSetPreview,
  MemoryPrepareResult,
  MemoryRepositoryEvent,
} from "./memory/reads.js";

export {
  SECURITY_SIGNATURE_IDS,
  ARCHITECTURE_SIGNATURE_IDS,
} from "./memory/reads.js";

export {
  toMemoryImprovementPlan,
  toMemoryPlanStep,
  buildRepositoryIntegrity,
  recommendedActionForStep,
  assessPrepareCapability,
  countSecurityInstances,
  isSecuritySignature,
  actLabel,
} from "./memory/planReads.js";
