/**
 * Intelligence Engine — trust + Understanding (A) + Validate (B) + Plans (C) +
 * Multi-file (D) + Restructure (E) + Security domain (F).
 * Must not import @devrefract/github or @devrefract/database.
 */

export { analyzeHead, ENGINE_VERSION } from "./analyzeHead.js";
export {
  CATALOG_VERSION,
  SIGNATURE_CATALOG,
  SECURITY_SIGNATURE_IDS,
} from "./signatures/catalog.js";
export { computeVerdict } from "./verdict/computeVerdict.js";
export {
  computeGateEffect,
  gateEffectToLabel,
  gateEffectToCheckConclusion,
} from "./verdict/computeGateEffect.js";
export type { ReceiptGateLabel, ComputeGateEffectInput } from "./verdict/computeGateEffect.js";
export {
  buildPublishCopy,
  pendingCheckCopy,
  timeoutErrorCopy,
  formatAiCodeReceiptSection,
  describeRestructureAccept,
  formatRestructureAcceptLine,
  PR_SUMMARY_MARKER,
} from "./verdict/publishCopy.js";
export { buildAiCodeReceipt } from "./receipt/buildAiCodeReceipt.js";
export type {
  AiCodeReceipt,
  ReceiptFinding,
  BuildAiCodeReceiptInput,
} from "./receipt/buildAiCodeReceipt.js";
export { formatSummonReply } from "./receipt/formatSummonReply.js";
export {
  generateArchitectureContract,
  parseArchitectureContract,
  validateAgainstContract,
  serializeContractToYaml,
  parseContractFromYaml,
  ARCHITECTURE_CONTRACT_PATH,
  exportContract,
  listExportTargets,
  getExportAdapter,
} from "./contract/index.js";
export type {
  GenerateContractInput,
  ParseContractResult,
  ValidateContractInput,
  ContractExportAdapter,
  ContractExportResult,
} from "./contract/index.js";
export { transformEffectDepsGap } from "./transforms/effectDepsGap.js";
export {
  assessCorrectionTrust,
  tierFromConfidence,
  tierAllowsReadyCorrect,
  deliveryAssessmentFromValidation,
} from "./trust/assess.js";
export type {
  TrustTier,
  TrustAssessment,
  EvidenceFactor,
  DeliveryAssessment,
} from "./trust/assess.js";
export {
  runSandboxValidation,
  applySandboxConfidenceBoost,
  createSyntacticProgram,
} from "./validation/sandbox.js";
export type {
  SandboxValidationResult,
  CorrectionAuditTrail,
} from "./validation/sandbox.js";
export {
  resetEnginePerf,
  snapshotEnginePerf,
} from "./perf/counters.js";
export type { EnginePerfSnapshot } from "./perf/counters.js";
export {
  validateProject,
  detectProjectTooling,
} from "./validation/project.js";
export {
  runMutationLifecycle,
  createMutationSnapshot,
  rollbackToSnapshot,
} from "./validation/mutation.js";
export { applyValidationConfidence } from "./validation/confidence.js";
export { compareMutation } from "./validation/compare.js";
export {
  materializeFileMap,
  removeWorkspace,
} from "./validation/materialize.js";
export { applyCorrectionWithValidation } from "./validation/applyWithValidation.js";
export { buildUnderstanding } from "./understanding/index.js";
export { computeBlastRadius } from "./understanding/blastRadius.js";
export { buildUnderstandingGraph } from "./understanding/graphEnrichment.js";
export { inferOwnership } from "./understanding/ownership.js";
export { discoverDomains } from "./understanding/domains.js";
export { buildRepositoryMap } from "./understanding/repositoryMap.js";
export {
  generateImprovementPlan,
  getImprovementPlan,
  clearImprovementPlanRegistry,
} from "./planning/index.js";
export {
  buildChangeSet,
  changeSetFromMultiTransform,
  applyChangeSetWithValidation,
  getChangeSet,
  clearChangeSetRegistry,
  listRememberedChangeSets,
  rememberChangeSet,
} from "./changeset/index.js";
export {
  generateRestructurePlans,
  getRestructurePlan,
  clearRestructurePlanRegistry,
  materializeRestructurePlan,
  applyRestructureWithValidation,
  materializeMoveModule,
  packageMoveRestructureCorrections,
  packageBackedRestructureCorrections,
} from "./restructure/index.js";
export { correctionFileEntries } from "./transforms/types.js";
export type {
  AnalyzeHeadInput,
  AnalyzeHeadResult,
  AnalysisContext,
  FileMap,
} from "./types.js";
export type {
  RepositoryUnderstanding,
  RepositoryMap,
  UnderstandingGraph,
  OwnershipAssignment,
  DomainArea,
  UnderstandingClaim,
  BlastRadius,
  Responsibility,
} from "./understanding/types.js";
export type {
  GenerateImprovementPlanInput,
  GenerateImprovementPlanResult,
} from "./planning/types.js";
export type {
  CorrectionFileEntry,
  MultiFileTransformResult,
} from "./transforms/types.js";
export type {
  ValidationRecord,
  ValidationStep,
  ValidationVerdict,
  ProjectTooling,
  ProjectValidationResult,
  MutationSnapshot,
  MutationLifecycleResult,
  MutationCompareResult,
  RollbackRecord,
  FileMutation,
} from "./validation/types.js";
export type { ComputeVerdictInput } from "./verdict/computeVerdict.js";
export type {
  PublishCopyInput,
  CheckCopy,
  CommentCopy,
  CheckAction,
  RestructureAcceptCopy,
} from "./verdict/publishCopy.js";
export type { PackagedCorrection } from "./transforms/types.js";
