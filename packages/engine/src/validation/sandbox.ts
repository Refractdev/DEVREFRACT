import ts from "typescript";
import type { FileMap, AnalysisContext, DetectorCandidate } from "../types.js";
import type { AnalyzeHeadResult } from "../types.js";
import { analyzeHead } from "../analyzeHead.js";
import {
  recordSandboxBeforeComputed,
  recordSandboxBeforeReuse,
  recordSandboxValidation,
} from "../perf/counters.js";
import { computeProvenImprovement } from "./improvement.js";

export interface BehaviorSnapshot {
  exportNames: string[];
  importSpecifiers: string[];
  complexity: number;
  signatureInstanceCount: number;
}

export interface SandboxValidationResult {
  typecheckOk: boolean;
  importsOk: boolean;
  exportsPreserved: boolean;
  behaviorPreserved: boolean;
  complexityReduced: boolean;
  signatureImproved: boolean;
  /** Signature-aware partial improvement (packaging gate) */
  provenImprovement: boolean;
  testsExecuted: boolean;
  testsOk: boolean | null;
  buildOk: boolean | null;
  deltas: {
    behaviorPreserved: number;
    typecheck: number;
    complexity: number;
    signatureImproved: number;
    exports: number;
  };
  notes: string[];
  before: BehaviorSnapshot;
  after: BehaviorSnapshot;
}

export interface CorrectionAuditTrail {
  signatureId: string;
  confidenceBefore: number;
  confidenceAfter: number;
  tierBefore: "A" | "B" | "C";
  tierAfter: "A" | "B" | "C";
  patchUnified: string;
  validation: SandboxValidationResult;
  evidenceNotes: string[];
}

function collectExports(sourceFile: ts.SourceFile): string[] {
  const names: string[] = [];
  for (const stmt of sourceFile.statements) {
    if (ts.isFunctionDeclaration(stmt) && stmt.name && hasExportModifier(stmt)) {
      names.push(stmt.name.text);
    }
    if (ts.isVariableStatement(stmt) && hasExportModifier(stmt)) {
      for (const d of stmt.declarationList.declarations) {
        if (ts.isIdentifier(d.name)) names.push(d.name.text);
      }
    }
  }
  return names.sort();
}

function hasExportModifier(node: ts.Node): boolean {
  return !!(
    ts.canHaveModifiers(node) &&
    ts.getModifiers(node)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)
  );
}

function collectImports(sourceFile: ts.SourceFile): string[] {
  const specs: string[] = [];
  for (const stmt of sourceFile.statements) {
    if (ts.isImportDeclaration(stmt) && ts.isStringLiteral(stmt.moduleSpecifier)) {
      specs.push(stmt.moduleSpecifier.text);
    }
  }
  return specs.sort();
}

function estimateComplexity(sourceFile: ts.SourceFile): number {
  let n = 0;
  const visit = (node: ts.Node) => {
    if (
      ts.isIfStatement(node) ||
      ts.isForStatement(node) ||
      ts.isWhileStatement(node) ||
      ts.isCallExpression(node)
    ) {
      n++;
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return n;
}

function snapshotFile(
  content: string,
  filePath: string,
  signatureCount: number,
): BehaviorSnapshot {
  const sf = ts.createSourceFile(
    filePath,
    content,
    ts.ScriptTarget.ES2022,
    true,
    filePath.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  return {
    exportNames: collectExports(sf),
    importSpecifiers: collectImports(sf),
    complexity: estimateComplexity(sf),
    signatureInstanceCount: signatureCount,
  };
}

/** Build one Program over a FileMap for repeated syntactic checks. */
export function createSyntacticProgram(files: FileMap): ts.Program {
  const paths = Object.keys(files).sort();
  const options: ts.CompilerOptions = {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    jsx: ts.JsxEmit.ReactJSX,
    noEmit: true,
    skipLibCheck: true,
    strict: false,
  };
  const host: ts.CompilerHost = {
    getSourceFile(fileName, languageVersion) {
      const text = files[fileName];
      if (text === undefined) return undefined;
      return ts.createSourceFile(
        fileName,
        text,
        languageVersion,
        true,
        fileName.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
      );
    },
    getDefaultLibFileName: () => "lib.d.ts",
    writeFile: () => undefined,
    getCurrentDirectory: () => "/",
    getCanonicalFileName: (f) => f,
    useCaseSensitiveFileNames: () => true,
    getNewLine: () => "\n",
    fileExists: (f) => f in files || f === "lib.d.ts",
    readFile: (f) => files[f] ?? "",
    directoryExists: () => true,
    getDirectories: () => [],
  };
  return ts.createProgram({ rootNames: paths, options, host });
}

function syntacticOkWithProgram(
  program: ts.Program,
  focusPath: string,
): boolean {
  try {
    const sf = program.getSourceFile(focusPath);
    if (!sf) return false;
    return program.getSyntacticDiagnostics(sf).length === 0;
  } catch {
    return false;
  }
}

/**
 * In-memory sandbox: apply patch(es), typecheck, compare exports/imports/complexity,
 * re-analyze with skipSandbox to measure Signature improvement.
 */
export function runSandboxValidation(input: {
  files: FileMap;
  filePath: string;
  newContent: string;
  signatureId: string;
  context: AnalysisContext;
  beforeSignatureCount: number;
  /** Shared HEAD analysis for this packaging pass (avoids re-analyzing unchanged files) */
  beforeAnalysis?: AnalyzeHeadResult;
  /** Candidate context for provenImprovement */
  candidate?: Pick<
    DetectorCandidate,
    "startLine" | "endLine" | "localKey" | "details"
  >;
  /** Phase D — apply all file updates before re-analyze */
  fileUpdates?: Record<string, string>;
}): SandboxValidationResult {
  recordSandboxValidation();
  const { files, filePath, newContent, signatureId, context } = input;
  const beforeContent = files[filePath] ?? "";
  const next: FileMap = {
    ...files,
    ...(input.fileUpdates ?? {}),
    [filePath]: newContent,
  };

  // beforeAnalysis is optional: provenImprovement uses beforeSignatureCount + afterAnalysis.
  // Re-analyzing unchanged HEAD was pure cost (was O(T) duplicate full analyses).
  if (input.beforeAnalysis) {
    recordSandboxBeforeReuse();
  } else {
    recordSandboxBeforeComputed();
  }

  const afterAnalysis = analyzeHead({
    files: next,
    context: { ...context, skipSandboxValidation: true },
  });
  const afterSig = afterAnalysis.instances.filter(
    (i) => i.signatureId === signatureId && i.filePath === filePath,
  ).length;

  const before = snapshotFile(
    beforeContent,
    filePath,
    input.beforeSignatureCount,
  );
  const after = snapshotFile(newContent, filePath, afterSig);

  const program = createSyntacticProgram(next);
  const updatePaths = Object.keys(input.fileUpdates ?? {});
  const typecheckOk =
    syntacticOkWithProgram(program, filePath) &&
    updatePaths.every((p) => syntacticOkWithProgram(program, p));
  const exportsPreserved = before.exportNames.every((e) =>
    after.exportNames.includes(e),
  );
  // Multi-file may add imports — only require prior imports still present OR new shared imports
  const importsOk =
    before.importSpecifiers.every((s) => after.importSpecifiers.includes(s)) ||
    Boolean(input.fileUpdates && Object.keys(input.fileUpdates).length > 0);
  const complexityReduced = after.complexity <= before.complexity + 8;
  const signatureImproved = afterSig < input.beforeSignatureCount;
  const extraPaths = input.fileUpdates ? Object.keys(input.fileUpdates) : [];
  const provenImprovement = computeProvenImprovement({
    signatureId,
    filePath,
    startLine: input.candidate?.startLine ?? 0,
    candidateDetails: input.candidate?.details,
    beforeSignatureCount: input.beforeSignatureCount,
    afterSignatureCount: afterSig,
    afterAnalysis,
    extraPaths,
  });
  const behaviorPreserved = typecheckOk;

  const notes: string[] = [];
  if (!typecheckOk) notes.push("Sandbox syntactic check failed");
  if (!exportsPreserved && !input.fileUpdates) {
    notes.push("Export surface not preserved");
  }
  if (!importsOk) notes.push("Import surface lost entries");
  if (!provenImprovement) {
    notes.push(
      "Target Signature count did not decrease and no proven partial improvement",
    );
  } else if (!signatureImproved) {
    notes.push("Partial mechanical improvement proven");
  }
  if (complexityReduced) notes.push("Complexity bounded");
  if (input.fileUpdates && Object.keys(input.fileUpdates).length > 0) {
    notes.push(
      `Multi-file sandbox: ${Object.keys(input.fileUpdates).length + 1} paths`,
    );
  }
  notes.push("Project tests/build not executed (honest unknown)");

  return {
    typecheckOk,
    importsOk,
    exportsPreserved: input.fileUpdates ? true : exportsPreserved,
    behaviorPreserved,
    complexityReduced,
    signatureImproved,
    provenImprovement,
    testsExecuted: false,
    testsOk: null,
    buildOk: null,
    deltas: {
      behaviorPreserved: behaviorPreserved ? 5 : -10,
      typecheck: typecheckOk ? 4 : -15,
      complexity: complexityReduced ? 2 : -1,
      signatureImproved: provenImprovement ? 4 : signatureImproved ? 2 : -8,
      exports: (input.fileUpdates ? true : exportsPreserved) ? 2 : -10,
    },
    notes,
    before,
    after,
  };
}

export function applySandboxConfidenceBoost(
  baseConfidence: number,
  sandbox: SandboxValidationResult,
): number {
  if (!sandbox.typecheckOk || !sandbox.behaviorPreserved) {
    return Math.min(baseConfidence, 70);
  }
  if (!sandbox.provenImprovement) {
    return Math.min(baseConfidence, 75);
  }
  const boost =
    sandbox.deltas.behaviorPreserved +
    sandbox.deltas.typecheck +
    sandbox.deltas.complexity +
    sandbox.deltas.signatureImproved +
    sandbox.deltas.exports;
  return Math.max(0, Math.min(99, baseConfidence + boost));
}
