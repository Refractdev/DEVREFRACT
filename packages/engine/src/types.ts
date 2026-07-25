import type {
  ArchitectureContract,
  ContractViolation,
  ImprovementPlan,
  Instance,
  Posture,
  RestructurePlan,
} from "@devrefract/shared";
import type { PackagedCorrection } from "./transforms/types.js";
import type { CodeGraph } from "./graph/index.js";
import type { RepositoryUnderstanding } from "./understanding/types.js";

/** In-memory HEAD: path → source text (may include package.json / configs) */
export type FileMap = Record<string, string>;

export interface AnalysisContext {
  analysisRunId: string;
  repositoryId: string;
  pullRequestId: string;
  /** HEAD SHA for Correction binding */
  commitSha?: string;
  /**
   * When true, skip sandbox validation inside packaging (prevents recursion
   * when sandbox re-analyzes an applied FileMap).
   */
  skipSandboxValidation?: boolean;
  /** Repository guardian posture (feeds Architecture Contract generation) */
  posture?: Posture;
}

export interface AnalyzeHeadInput {
  files: FileMap;
  context: AnalysisContext;
}

export interface AnalyzeHeadResult {
  engineVersion: string;
  catalogVersion: string;
  instances: Instance[];
  corrections: PackagedCorrection[];
  /** Detector-compatible code graph */
  graph?: CodeGraph;
  /**
   * Phase A — repository Understanding (map, graph v2, ownership, domains).
   * Always present after analyzeHead; claims may be unknown when evidence is weak.
   */
  understanding: RepositoryUnderstanding;
  /**
   * Phase C — ImprovementPlan from Understanding + Instances.
   * Recommendation only; does not execute Corrections or Restructure.
   */
  improvementPlan: ImprovementPlan;
  /**
   * Phase E — Controlled RestructurePlans derived from PlanSteps.
   * Proposal + optional materialize to ChangeSet; never unattended-safe.
   */
  restructurePlans: RestructurePlan[];
  /**
   * Proposed / current Architecture Contract for this HEAD.
   * Always generated; may differ from on-disk `.refract/architecture.lock`.
   */
  architectureContract: ArchitectureContract;
  /** Violations when an on-disk contract was present (or parse failed) */
  contractViolations: ContractViolation[];
}

/** Internal detector candidate before Signature mapping */
export interface DetectorCandidate {
  detectorId: string;
  filePath: string;
  startLine: number;
  endLine: number;
  /** Extra key for fingerprint stability (e.g. callee name) */
  localKey: string;
  /** Detector-private details for transforms */
  details?: {
    missingDeps?: string[];
    effectLeak?: {
      kind: "setInterval" | "setTimeout";
      bindingName: string;
    };
    useStateCount?: number;
    /** Fully unused useState hooks inside a state_explosion component */
    removableDeadStates?: Array<{
      startLine: number;
      stateName: string;
      setterName: string;
    }>;
    /** Write-only useState (unread value, used setter) — Correct may rewrite to useRef */
    writeOnlyStates?: Array<{
      startLine: number;
      stateName: string;
      setterName: string;
    }>;
    forwardedProps?: string[];
    duplicateOf?: { filePath: string; name: string };
    sameModule?: boolean;
    isPure?: boolean;
    purityReasons?: string[];
    deadState?: {
      stateName: string;
      setterName: string;
      setterUnused: boolean;
    };
    missingTimeout?: {
      lifecycle: string;
      hasAbortController: boolean;
      hasCleanupAbort: boolean;
      requestSnippet: string;
    };
    fetchInComponent?: {
      extractable: boolean;
      componentName: string;
      effectStartLine?: number;
      preservesLoading?: boolean;
      preservesError?: boolean;
      preservesCleanup?: boolean;
      preservesDeps?: boolean;
      dynamicDeps?: boolean;
    };
    /** Phase F — Security domain detector evidence */
    security?: {
      kind: string;
      reason: string;
      confidenceAdjust: number;
      evidenceSummary: string;
      contextNotes: string[];
      pattern?: string;
      bindingName?: string;
    };
    /** Architecture Contract violation details */
    contractViolation?: {
      ruleId: string;
      severity: "low" | "medium" | "high";
      message: string;
      evidenceSummary: string;
      fromModule?: string;
      toModule?: string;
    };
  };
}
