/**
 * Phase B — Validation & Mutation lifecycle types.
 * Evidence-first: never invent pass when tooling is absent.
 */

import type { EvidenceClaim, EvidenceGrade } from "@devrefract/shared";
import type { FileMap } from "../types.js";

export type ValidationStepType =
  | "syntax"
  | "typecheck"
  | "lint"
  | "test"
  | "build"
  | "import_integrity"
  | "export_integrity"
  | "graph_compare"
  | "signature_regression";

export type ValidationStepResult = "pass" | "fail" | "skip" | "unknown";

/** Pipeline verdict after mutation validate */
export type ValidationVerdict = "pass" | "warn" | "fail";

export interface ValidationStep {
  type: ValidationStepType;
  /** Shell/command when executed; omitted for in-memory checks */
  command?: string;
  result: ValidationStepResult;
  grade: EvidenceGrade;
  durationMs?: number;
  /** Truncated capture */
  stdout?: string;
  stderr?: string;
  note?: string;
  /** Signed delta applied to confidence (−N … +N) */
  confidenceImpact: number;
  timestamp: string;
}

/** First-class Validation object */
export interface ValidationRecord {
  id: string;
  mutationId: string;
  timestamp: string;
  /** Affected file paths */
  scope: string[];
  steps: ValidationStep[];
  verdict: ValidationVerdict;
  evidence: EvidenceClaim[];
  confidenceBefore: number;
  confidenceAfter: number;
  /** Human-readable summary */
  summary: string;
}

export interface ProjectTooling {
  hasPackageJson: boolean;
  hasTsconfig: boolean;
  packageName?: string;
  scripts: {
    test?: string;
    lint?: string;
    build?: string;
    typecheck?: string;
  };
  dependencies: string[];
  note: string;
}

export interface ProjectValidationOptions {
  /** Default 60_000 per step */
  timeoutMs?: number;
  /** Skip spawning test/lint/build (still detect tooling) */
  skipScripts?: boolean;
  /** Working directory (must contain package.json / sources) */
  workspacePath: string;
}

export interface ProjectValidationResult {
  tooling: ProjectTooling;
  steps: ValidationStep[];
  /** Overall from project steps only */
  verdict: ValidationVerdict;
  evidence: EvidenceClaim[];
  workspacePath: string;
}

export interface FileMutation {
  path: string;
  beforeContent: string;
  afterContent: string;
  /** Phase E — remove path from FileMap (MOVE_MODULE) */
  remove?: boolean;
}

export interface MutationSnapshot {
  id: string;
  timestamp: string;
  /** Full recoverable FileMap before mutations */
  filesBefore: FileMap;
  mutations: FileMutation[];
  /** package.json content hash when present */
  dependencyFingerprint?: string;
  confidenceBefore: number;
}

export interface MutationCompareResult {
  changedPaths: string[];
  importsLost: string[];
  exportsLost: string[];
  graphEdgeDelta: number;
  signatureCountBefore: number;
  signatureCountAfter: number;
  signatureRegression: boolean;
  notes: string[];
}

export interface RollbackRecord {
  id: string;
  mutationId: string;
  timestamp: string;
  restoredPaths: string[];
  reason: string;
  evidence: EvidenceClaim[];
  /** True when FileMap restored to snapshot */
  restored: boolean;
}

export interface MutationLifecycleResult {
  mutationId: string;
  snapshot: MutationSnapshot;
  /** Final FileMap (restored on fail) */
  files: FileMap;
  applied: boolean;
  rolledBack: boolean;
  /** verified | failed — never silent success */
  lifecycle: "verified" | "failed" | "revalidating";
  validation: ValidationRecord;
  compare: MutationCompareResult;
  rollback?: RollbackRecord;
  /** Isolated workspace used (cleaned by caller or auto) */
  workspacePath?: string;
}
