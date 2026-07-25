import type { FileMap } from "../types.js";
import { analyzeHead } from "../analyzeHead.js";
import type { AnalysisContext } from "../types.js";
import type { FileMutation, MutationCompareResult } from "./types.js";
import ts from "typescript";

function collectExports(content: string, filePath: string): string[] {
  const sf = ts.createSourceFile(
    filePath,
    content,
    ts.ScriptTarget.ES2022,
    true,
    filePath.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const names: string[] = [];
  for (const stmt of sf.statements) {
    const mods = ts.canHaveModifiers(stmt) ? ts.getModifiers(stmt) : undefined;
    const isExport = mods?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
    if (ts.isFunctionDeclaration(stmt) && stmt.name && isExport) {
      names.push(stmt.name.text);
    }
    if (ts.isVariableStatement(stmt) && isExport) {
      for (const d of stmt.declarationList.declarations) {
        if (ts.isIdentifier(d.name)) names.push(d.name.text);
      }
    }
    if (ts.isExportDeclaration(stmt) && stmt.exportClause && ts.isNamedExports(stmt.exportClause)) {
      for (const el of stmt.exportClause.elements) {
        names.push(el.name.text);
      }
    }
  }
  return names.sort();
}

function collectImports(content: string, filePath: string): string[] {
  const sf = ts.createSourceFile(
    filePath,
    content,
    ts.ScriptTarget.ES2022,
    true,
    filePath.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const specs: string[] = [];
  for (const stmt of sf.statements) {
    if (ts.isImportDeclaration(stmt) && ts.isStringLiteral(stmt.moduleSpecifier)) {
      specs.push(stmt.moduleSpecifier.text);
    }
  }
  return specs.sort();
}

function syntacticOk(content: string, filePath: string): boolean {
  try {
    const sf = ts.createSourceFile(
      filePath,
      content,
      ts.ScriptTarget.ES2022,
      true,
      filePath.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
    );
    const diags =
      (sf as ts.SourceFile & { parseDiagnostics?: readonly ts.Diagnostic[] })
        .parseDiagnostics ?? [];
    return diags.length === 0;
  } catch {
    return false;
  }
}

/**
 * Compare before/after FileMaps for regression signals.
 */
export function compareMutation(input: {
  filesBefore: FileMap;
  filesAfter: FileMap;
  mutations: FileMutation[];
  context: AnalysisContext;
  signatureId?: string;
}): MutationCompareResult & { syntaxSteps: Array<{ path: string; ok: boolean }> } {
  const changedPaths = input.mutations.map((m) => m.path);
  const importsLost: string[] = [];
  const exportsLost: string[] = [];
  const notes: string[] = [];
  const syntaxSteps: Array<{ path: string; ok: boolean }> = [];

  const isStructuralMove =
    input.mutations.some((m) => m.remove) ||
    input.mutations.some(
      (m) => !m.remove && (input.filesBefore[m.path] === undefined || input.filesBefore[m.path] === ""),
    );

  for (const m of input.mutations) {
    if (m.remove) {
      syntaxSteps.push({ path: m.path, ok: true });
      notes.push(`removed:${m.path}`);
      continue;
    }
    const beforeImports = collectImports(m.beforeContent, m.path);
    const afterImports = collectImports(m.afterContent, m.path);
    for (const s of beforeImports) {
      if (!afterImports.includes(s)) {
        // Relative import rewrites are expected during MOVE_MODULE / boundary extracts
        if (
          isStructuralMove &&
          (s.startsWith("./") || s.startsWith("../"))
        ) {
          continue;
        }
        importsLost.push(`${m.path}:${s}`);
      }
    }
    const beforeExports = collectExports(m.beforeContent, m.path);
    const afterExports = collectExports(m.afterContent, m.path);
    for (const e of beforeExports) {
      if (!afterExports.includes(e)) exportsLost.push(`${m.path}:${e}`);
    }
    const ok = syntacticOk(m.afterContent, m.path);
    syntaxSteps.push({ path: m.path, ok });
    if (!ok) notes.push(`syntax_fail:${m.path}`);
  }

  const beforeAnalysis = analyzeHead({
    files: input.filesBefore,
    context: { ...input.context, skipSandboxValidation: true },
  });
  const afterAnalysis = analyzeHead({
    files: input.filesAfter,
    context: { ...input.context, skipSandboxValidation: true },
  });

  const sigFilter = (id: string | undefined, filePath?: string) => {
    if (!id) return beforeAnalysis.instances.length;
    return beforeAnalysis.instances.filter(
      (i) => i.signatureId === id && (!filePath || i.filePath === filePath),
    ).length;
  };
  const sigFilterAfter = (id: string | undefined, filePath?: string) => {
    if (!id) return afterAnalysis.instances.length;
    return afterAnalysis.instances.filter(
      (i) => i.signatureId === id && (!filePath || i.filePath === filePath),
    ).length;
  };

  const focus = input.mutations[0]?.path;
  const signatureCountBefore = sigFilter(input.signatureId, focus);
  const signatureCountAfter = sigFilterAfter(input.signatureId, focus);
  const focusedRegression =
    Boolean(input.signatureId) && signatureCountAfter > signatureCountBefore;

  // Verificar se ficheiros existentes mutados têm MAIS instâncias no total depois
  const regressionOnMutatedFiles = input.mutations
    .filter(m => !m.remove && input.filesBefore[m.path])
    .some(m => {
      const before = beforeAnalysis.instances.filter(i => i.filePath === m.path).length;
      const after = afterAnalysis.instances.filter(i => i.filePath === m.path).length;
      return after > before;
    });

  const signatureRegression = focusedRegression || regressionOnMutatedFiles;

  if (signatureRegression) {
    notes.push("signature_count_increased");
  }
  if (importsLost.length) notes.push(`imports_lost:${importsLost.length}`);
  if (exportsLost.length) notes.push(`exports_lost:${exportsLost.length}`);

  const edgeBefore = beforeAnalysis.understanding.graph.edges.length;
  const edgeAfter = afterAnalysis.understanding.graph.edges.length;

  return {
    changedPaths,
    importsLost,
    exportsLost,
    graphEdgeDelta: edgeAfter - edgeBefore,
    signatureCountBefore,
    signatureCountAfter,
    signatureRegression,
    notes,
    syntaxSteps,
  };
}
