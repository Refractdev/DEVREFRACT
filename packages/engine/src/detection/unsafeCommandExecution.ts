import ts from "typescript";
import { lineOf, type ParsedFile } from "../parsing/index.js";
import type { RepositoryUnderstanding } from "../understanding/types.js";
import type { DetectorCandidate } from "../types.js";
import { assessSecurityPath } from "./securityContext.js";

const SHELL_CALLEES = new Set([
  "exec",
  "execSync",
  "spawn",
  "spawnSync",
  "execFile",
  "execFileSync",
]);

function calleeName(expr: ts.Expression): string | undefined {
  if (ts.isIdentifier(expr)) return expr.text;
  if (ts.isPropertyAccessExpression(expr) && ts.isIdentifier(expr.name)) {
    return expr.name.text;
  }
  return undefined;
}

function isChildProcessImportAlias(
  sourceFile: ts.SourceFile,
  ident: string,
): boolean {
  // Lightweight: treat known names as child_process API regardless of import path.
  // Avoid flagging unrelated local helpers named exec when not from child_process —
  // require strong signal: imported from 'child_process' OR require('child_process').
  const text = sourceFile.getFullText();
  if (
    /from\s+['"]child_process['"]/.test(text) ||
    /require\(\s*['"]child_process['"]\s*\)/.test(text)
  ) {
    return SHELL_CALLEES.has(ident);
  }
  // Also accept node:child_process
  if (
    /from\s+['"]node:child_process['"]/.test(text) ||
    /require\(\s*['"]node:child_process['"]\s*\)/.test(text)
  ) {
    return SHELL_CALLEES.has(ident);
  }
  return false;
}

function argIsDynamic(arg: ts.Expression | undefined): boolean {
  if (!arg) return false;
  if (ts.isStringLiteral(arg) || ts.isNoSubstitutionTemplateLiteral(arg)) {
    return false;
  }
  // Template with substitutions is dynamic
  if (ts.isTemplateExpression(arg)) return true;
  // Binary concat
  if (
    ts.isBinaryExpression(arg) &&
    arg.operatorToken.kind === ts.SyntaxKind.PlusToken
  ) {
    return true;
  }
  // Identifier / call / property — treat as dynamic
  return true;
}

function hasShellTrue(call: ts.CallExpression): boolean {
  for (const a of call.arguments) {
    if (!ts.isObjectLiteralExpression(a)) continue;
    for (const prop of a.properties) {
      if (
        ts.isPropertyAssignment(prop) &&
        ((ts.isIdentifier(prop.name) && prop.name.text === "shell") ||
          (ts.isStringLiteral(prop.name) && prop.name.text === "shell")) &&
        prop.initializer.kind === ts.SyntaxKind.TrueKeyword
      ) {
        return true;
      }
    }
  }
  return false;
}

/**
 * unsafe_command_execution — child_process with dynamic command input.
 * Advise-only unless a future transform is proven deterministic.
 */
export function detectUnsafeCommandExecution(
  files: ParsedFile[],
  understanding?: RepositoryUnderstanding,
): DetectorCandidate[] {
  const out: DetectorCandidate[] = [];

  for (const { filePath, sourceFile } of files) {
    const ctx = assessSecurityPath(filePath, understanding);

    const visit = (node: ts.Node) => {
      if (ts.isCallExpression(node)) {
        const name = calleeName(node.expression);
        if (!name || !SHELL_CALLEES.has(name)) {
          ts.forEachChild(node, visit);
          return;
        }
        if (!isChildProcessImportAlias(sourceFile, name)) {
          ts.forEachChild(node, visit);
          return;
        }

        const first = node.arguments[0];
        const dynamic = argIsDynamic(first);
        const shell = hasShellTrue(node);

        // Static literal command without shell:true → skip (low signal)
        if (!dynamic && !shell) {
          ts.forEachChild(node, visit);
          return;
        }

        const pos = node.getStart(sourceFile);
        const reason = dynamic
          ? `child_process.${name}() with non-literal command argument`
          : `child_process.${name}() with shell:true`;

        // Tests: still report but confidence lower via context
        out.push({
          detectorId: "unsafeCommandExecution",
          filePath,
          startLine: lineOf(sourceFile, pos),
          endLine: lineOf(sourceFile, node.getEnd()),
          localKey: `shell:${name}:${lineOf(sourceFile, pos)}`,
          details: {
            security: {
              kind: "unsafe_command_execution",
              reason,
              confidenceAdjust: ctx.confidenceAdjust,
              evidenceSummary: reason,
              contextNotes: ctx.notes,
              pattern: name,
            },
          },
        });
      }
      ts.forEachChild(node, visit);
    };

    visit(sourceFile);
  }

  return out;
}
