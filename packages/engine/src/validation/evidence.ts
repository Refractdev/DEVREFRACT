import ts from "typescript";
import { createHash } from "node:crypto";
import type { EvidenceClaim, EvidenceGrade } from "@devrefract/shared";
import type { FileMap } from "../types.js";
import { filterResolvableDeps } from "../detection/effectNoDeps.js";
import { weakestGrade } from "../transforms/types.js";

/**
 * Thin C8 Evidence for a proposed file rewrite.
 * - typecheck: parse + syntactic diagnostics on the modified map (qualified if clean)
 * - tests: always unknown (never claim tests pass)
 * - deps_resolve: proposed Correct deps must bind in value scope
 */
export function gradeCorrectionEvidence(
  files: FileMap,
  filePath: string,
  newContent: string,
  correctionId: string,
  analysisRunId: string,
  options?: {
    proposedDeps?: string[];
    startLine?: number;
    /** Phase D — apply sibling file updates before typecheck */
    fileUpdates?: Record<string, string>;
  },
): { evidence: EvidenceClaim[]; ready: boolean } {
  const next: FileMap = {
    ...files,
    ...(options?.fileUpdates ?? {}),
    [filePath]: newContent,
  };
  const typeGrade = gradeTypecheck(next, filePath);
  const testsGrade: EvidenceGrade = "unknown";
  const depsGrade = gradeDepsResolve(
    next,
    filePath,
    options?.proposedDeps ?? [],
    options?.startLine,
  );

  const evidence: EvidenceClaim[] = [
    {
      id: `ev_${createHash("sha256").update(`${correctionId}|typecheck`).digest("hex").slice(0, 16)}`,
      correctionId,
      analysisRunId,
      claimKey: "typecheck",
      grade: typeGrade,
      note:
        typeGrade === "qualified"
          ? "Syntactic program check on corrected HEAD (full project typecheck not claimed as proven)."
          : typeGrade === "contradicted"
            ? "Corrected file failed parse/diagnostics."
            : "Typecheck not established.",
    },
    {
      id: `ev_${createHash("sha256").update(`${correctionId}|tests`).digest("hex").slice(0, 16)}`,
      correctionId,
      analysisRunId,
      claimKey: "tests",
      grade: testsGrade,
      note: "Tests not executed — never claimed as passing.",
    },
    {
      id: `ev_${createHash("sha256").update(`${correctionId}|deps_resolve`).digest("hex").slice(0, 16)}`,
      correctionId,
      analysisRunId,
      claimKey: "deps_resolve",
      grade: depsGrade,
      note:
        depsGrade === "qualified" || depsGrade === "proven"
          ? "Proposed dependency identifiers resolve in value scope."
          : depsGrade === "contradicted"
            ? "Proposed dependency identifier is not a resolvable value binding."
            : "Dependency resolution not applicable.",
    },
  ];

  const weak = weakestGrade([typeGrade, testsGrade, depsGrade]);
  const ready =
    (typeGrade === "qualified" || typeGrade === "proven") &&
    depsGrade !== "contradicted";
  if (weak === "contradicted") {
    return { evidence, ready: false };
  }
  return { evidence, ready };
}

function gradeDepsResolve(
  files: FileMap,
  filePath: string,
  proposedDeps: string[],
  startLine?: number,
): EvidenceGrade {
  if (proposedDeps.length === 0) return "unknown";
  const source = files[filePath];
  if (source === undefined) return "unknown";
  try {
    const sourceFile = ts.createSourceFile(
      filePath,
      source,
      ts.ScriptTarget.ES2022,
      true,
      filePath.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
    );
    let pos = 0;
    const visit = (node: ts.Node) => {
      if (
        ts.isCallExpression(node) &&
        ts.isIdentifier(node.expression) &&
        (node.expression.text === "useEffect" ||
          node.expression.text === "useLayoutEffect")
      ) {
        const line =
          sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile))
            .line + 1;
        if (startLine === undefined || line === startLine) {
          pos = node.getStart(sourceFile);
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(sourceFile);
    if (pos === 0) return "unknown";
    const safe = filterResolvableDeps(sourceFile, pos, proposedDeps);
    if (safe.length !== proposedDeps.length) return "contradicted";
    return "qualified";
  } catch {
    return "unknown";
  }
}

function gradeTypecheck(files: FileMap, focusPath: string): EvidenceGrade {
  try {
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
    const program = ts.createProgram({ rootNames: paths, options, host });
    const sf = program.getSourceFile(focusPath);
    if (!sf) return "unknown";
    const diags = program.getSyntacticDiagnostics(sf);
    if (diags.length > 0) return "contradicted";
    return "qualified";
  } catch {
    return "unknown";
  }
}
