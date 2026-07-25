import { createHash, randomBytes } from "node:crypto";
import type { EvidenceClaim } from "@devrefract/shared";
import type { AnalysisContext, FileMap } from "../types.js";
import {
  fingerprintDependencyManifest,
  materializeFileMap,
  removeWorkspace,
} from "./materialize.js";
import { validateProject } from "./project.js";
import { compareMutation } from "./compare.js";
import { applyValidationConfidence } from "./confidence.js";
import type {
  FileMutation,
  MutationLifecycleResult,
  MutationSnapshot,
  RollbackRecord,
  ValidationRecord,
  ValidationStep,
  ValidationVerdict,
} from "./types.js";

function nowIso(): string {
  return new Date().toISOString();
}

function mutationId(): string {
  return `mut_${randomBytes(8).toString("hex")}`;
}

function applyMutations(files: FileMap, mutations: FileMutation[]): FileMap {
  const next = { ...files };
  for (const m of mutations) {
    if (m.remove) {
      delete next[m.path];
    } else {
      next[m.path] = m.afterContent;
    }
  }
  return next;
}

function combineVerdict(
  projectVerdict: ValidationVerdict,
  compareFail: boolean,
  syntaxFail: boolean,
): ValidationVerdict {
  if (syntaxFail || compareFail || projectVerdict === "fail") return "fail";
  if (projectVerdict === "warn") return "warn";
  return "pass";
}

/**
 * Create a recoverable snapshot before mutating.
 */
export function createMutationSnapshot(input: {
  files: FileMap;
  mutations: Array<{ path: string; afterContent: string; remove?: boolean }>;
  confidenceBefore: number;
}): MutationSnapshot {
  const mutations: FileMutation[] = input.mutations.map((m) => ({
    path: m.path,
    beforeContent: input.files[m.path] ?? "",
    afterContent: m.afterContent,
    remove: m.remove,
  }));
  return {
    id: mutationId(),
    timestamp: nowIso(),
    filesBefore: { ...input.files },
    mutations,
    dependencyFingerprint: fingerprintDependencyManifest(input.files),
    confidenceBefore: input.confidenceBefore,
  };
}

/**
 * Full mutation lifecycle:
 * Snapshot → Apply (isolated) → Validate → Compare → Deliver | Rollback
 *
 * Engine-owned recoverable state — does not require git reset.
 */
export function runMutationLifecycle(input: {
  files: FileMap;
  mutations: Array<{ path: string; afterContent: string; remove?: boolean }>;
  context: AnalysisContext;
  confidenceBefore: number;
  signatureId?: string;
  /** Keep temp workspace (tests); default cleans up */
  keepWorkspace?: boolean;
  /** Skip npm test/lint/build spawn */
  skipScripts?: boolean;
  timeoutMs?: number;
  correctionId?: string;
  analysisRunId?: string;
}): MutationLifecycleResult {
  const snapshot = createMutationSnapshot({
    files: input.files,
    mutations: input.mutations,
    confidenceBefore: input.confidenceBefore,
  });

  const filesApplied = applyMutations(input.files, snapshot.mutations);
  let workspacePath: string | undefined;
  const steps: ValidationStep[] = [];
  const evidence: EvidenceClaim[] = [];

  try {
    workspacePath = materializeFileMap(filesApplied, {
      prefix: "refract-mutation",
    });

    const compare = compareMutation({
      filesBefore: snapshot.filesBefore,
      filesAfter: filesApplied,
      mutations: snapshot.mutations,
      context: input.context,
      signatureId: input.signatureId,
    });

    for (const s of compare.syntaxSteps) {
      steps.push({
        type: "syntax",
        result: s.ok ? "pass" : "fail",
        grade: s.ok ? "proven" : "contradicted",
        confidenceImpact: s.ok ? 2 : -20,
        note: s.ok ? `syntax ok: ${s.path}` : `syntax failed: ${s.path}`,
        timestamp: nowIso(),
      });
    }

    steps.push({
      type: "import_integrity",
      result: compare.importsLost.length === 0 ? "pass" : "fail",
      grade: compare.importsLost.length === 0 ? "proven" : "contradicted",
      confidenceImpact: compare.importsLost.length === 0 ? 2 : -12,
      note:
        compare.importsLost.length === 0
          ? "Import surface preserved"
          : `Lost imports: ${compare.importsLost.join(", ")}`,
      timestamp: nowIso(),
    });

    steps.push({
      type: "export_integrity",
      result: compare.exportsLost.length === 0 ? "pass" : "fail",
      grade: compare.exportsLost.length === 0 ? "proven" : "contradicted",
      confidenceImpact: compare.exportsLost.length === 0 ? 2 : -12,
      note:
        compare.exportsLost.length === 0
          ? "Export surface preserved"
          : `Lost exports: ${compare.exportsLost.join(", ")}`,
      timestamp: nowIso(),
    });

    steps.push({
      type: "signature_regression",
      result: compare.signatureRegression ? "fail" : "pass",
      grade: compare.signatureRegression ? "contradicted" : "qualified",
      confidenceImpact: compare.signatureRegression ? -15 : 3,
      note: `Signature count ${compare.signatureCountBefore}→${compare.signatureCountAfter}`,
      timestamp: nowIso(),
    });

    steps.push({
      type: "graph_compare",
      result: "pass",
      grade: "qualified",
      confidenceImpact: 0,
      note: `graph edge delta ${compare.graphEdgeDelta >= 0 ? "+" : ""}${compare.graphEdgeDelta}`,
      timestamp: nowIso(),
    });

    const project = validateProject({
      workspacePath,
      timeoutMs: input.timeoutMs,
      skipScripts: input.skipScripts,
    });
    steps.push(...project.steps);
    evidence.push(
      ...project.evidence.map((e) => ({
        ...e,
        correctionId: input.correctionId,
        analysisRunId: input.analysisRunId ?? input.context.analysisRunId,
      })),
    );

    const syntaxFail = compare.syntaxSteps.some((s) => !s.ok);
    const compareFail =
      compare.importsLost.length > 0 ||
      compare.exportsLost.length > 0 ||
      compare.signatureRegression ||
      syntaxFail;

    const verdict = combineVerdict(project.verdict, compareFail, syntaxFail);
    const { confidenceAfter } = applyValidationConfidence(
      snapshot.confidenceBefore,
      steps,
      verdict,
    );

    for (const step of steps) {
      if (step.type.startsWith("project") || ["syntax", "import_integrity", "export_integrity", "signature_regression", "typecheck", "test", "lint", "build"].includes(step.type)) {
        evidence.push({
          id: `ev_${createHash("sha256").update(`${snapshot.id}|${step.type}|${step.timestamp}`).digest("hex").slice(0, 16)}`,
          correctionId: input.correctionId,
          analysisRunId: input.analysisRunId ?? input.context.analysisRunId,
          claimKey: step.type.startsWith("project") ? step.type : `mutation_${step.type}`,
          grade: step.grade,
          note: step.note,
        });
      }
    }

    const validation: ValidationRecord = {
      id: `val_${snapshot.id.slice(4)}`,
      mutationId: snapshot.id,
      timestamp: nowIso(),
      scope: snapshot.mutations.map((m) => m.path),
      steps,
      verdict,
      evidence,
      confidenceBefore: snapshot.confidenceBefore,
      confidenceAfter,
      summary:
        verdict === "pass"
          ? "Validation passed — safe to deliver"
          : verdict === "warn"
            ? "Validation incomplete — needs human review"
            : "Validation failed — rollback required",
    };

    if (verdict === "fail") {
      const files = { ...snapshot.filesBefore };
      const rollback: RollbackRecord = {
        id: `rb_${snapshot.id.slice(4)}`,
        mutationId: snapshot.id,
        timestamp: nowIso(),
        restoredPaths: snapshot.mutations.map((m) => m.path),
        reason: validation.summary,
        restored: true,
        evidence: [
          {
            id: `ev_${createHash("sha256").update(`${snapshot.id}|rollback`).digest("hex").slice(0, 16)}`,
            correctionId: input.correctionId,
            analysisRunId: input.analysisRunId ?? input.context.analysisRunId,
            claimKey: "rollback",
            grade: "proven",
            note: `Restored ${snapshot.mutations.length} file(s) to pre-mutation snapshot after validation fail`,
          },
        ],
      };

      return {
        mutationId: snapshot.id,
        snapshot,
        files,
        applied: true,
        rolledBack: true,
        lifecycle: "failed",
        validation,
        compare,
        rollback,
        workspacePath: input.keepWorkspace ? workspacePath : undefined,
      };
    }

    return {
      mutationId: snapshot.id,
      snapshot,
      files: filesApplied,
      applied: true,
      rolledBack: false,
      lifecycle: verdict === "pass" ? "verified" : "revalidating",
      validation,
      compare,
      workspacePath: input.keepWorkspace ? workspacePath : undefined,
    };
  } finally {
    if (workspacePath && !input.keepWorkspace) {
      removeWorkspace(workspacePath);
    }
  }
}

/**
 * Rollback helper: restore FileMap from a snapshot (explicit / manual).
 */
export function rollbackToSnapshot(snapshot: MutationSnapshot): {
  files: FileMap;
  rollback: RollbackRecord;
} {
  return {
    files: { ...snapshot.filesBefore },
    rollback: {
      id: `rb_${snapshot.id.slice(4)}`,
      mutationId: snapshot.id,
      timestamp: nowIso(),
      restoredPaths: snapshot.mutations.map((m) => m.path),
      reason: "Explicit rollback to mutation snapshot",
      restored: true,
      evidence: [
        {
          id: `ev_${createHash("sha256").update(`${snapshot.id}|explicit_rollback`).digest("hex").slice(0, 16)}`,
          claimKey: "rollback",
          grade: "proven",
          note: "Restored FileMap from engine mutation snapshot",
        },
      ],
    },
  };
}
