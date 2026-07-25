import ts from "typescript";
import { lineOf, type ParsedFile } from "../parsing/index.js";
import type { RepositoryUnderstanding } from "../understanding/types.js";
import type { DetectorCandidate } from "../types.js";
import { assessSecurityPath } from "./securityContext.js";

function isEvalCallee(expr: ts.Expression): boolean {
  return ts.isIdentifier(expr) && expr.text === "eval";
}

function isFunctionConstructor(expr: ts.Expression): boolean {
  if (ts.isIdentifier(expr) && expr.text === "Function") return true;
  if (
    ts.isPropertyAccessExpression(expr) &&
    ts.isIdentifier(expr.name) &&
    expr.name.text === "Function" &&
    ts.isIdentifier(expr.expression) &&
    expr.expression.text === "globalThis"
  ) {
    return true;
  }
  return false;
}

function isStringTimedCall(call: ts.CallExpression): boolean {
  const expr = call.expression;
  let name: string | undefined;
  if (ts.isIdentifier(expr)) name = expr.text;
  if (
    ts.isPropertyAccessExpression(expr) &&
    ts.isIdentifier(expr.name)
  ) {
    name = expr.name.text;
  }
  if (name !== "setTimeout" && name !== "setInterval") return false;
  const first = call.arguments[0];
  if (!first) return false;
  return (
    ts.isStringLiteral(first) || ts.isNoSubstitutionTemplateLiteral(first)
  );
}

/**
 * dangerous_code_execution — eval / Function / string timer callbacks.
 * Advise-only. Replacing execution logic requires human judgment.
 */
export function detectDangerousCodeExecution(
  files: ParsedFile[],
  understanding?: RepositoryUnderstanding,
): DetectorCandidate[] {
  const out: DetectorCandidate[] = [];

  for (const { filePath, sourceFile } of files) {
    const ctx = assessSecurityPath(filePath, understanding);

    const visit = (node: ts.Node) => {
      if (ts.isCallExpression(node)) {
        let kind: string | undefined;
        if (isEvalCallee(node.expression)) kind = "eval";
        else if (isFunctionConstructor(node.expression)) kind = "Function";
        else if (isStringTimedCall(node)) kind = "string_timer";

        if (kind) {
          // Skip commented-looking demo strings in tests unless real eval()
          if (ctx.isTestOrFixture && kind === "string_timer") {
            ts.forEachChild(node, visit);
            return;
          }

          const pos = node.getStart(sourceFile);
          const reason =
            kind === "eval"
              ? "Direct eval() call executes arbitrary strings as code"
              : kind === "Function"
                ? "Function constructor compiles dynamic source"
                : "setTimeout/setInterval with string code argument";

          out.push({
            detectorId: "dangerousCodeExecution",
            filePath,
            startLine: lineOf(sourceFile, pos),
            endLine: lineOf(sourceFile, node.getEnd()),
            localKey: `dynexec:${kind}:${lineOf(sourceFile, pos)}`,
            details: {
              security: {
                kind: "dangerous_code_execution",
                reason,
                confidenceAdjust: ctx.confidenceAdjust,
                evidenceSummary: reason,
                contextNotes: ctx.notes,
                pattern: kind,
              },
            },
          });
        }
      }

      // new Function(...)
      if (ts.isNewExpression(node) && node.expression) {
        if (isFunctionConstructor(node.expression)) {
          const pos = node.getStart(sourceFile);
          const reason = "new Function(...) compiles dynamic source";
          out.push({
            detectorId: "dangerousCodeExecution",
            filePath,
            startLine: lineOf(sourceFile, pos),
            endLine: lineOf(sourceFile, node.getEnd()),
            localKey: `dynexec:newFunction:${lineOf(sourceFile, pos)}`,
            details: {
              security: {
                kind: "dangerous_code_execution",
                reason,
                confidenceAdjust: ctx.confidenceAdjust,
                evidenceSummary: reason,
                contextNotes: ctx.notes,
                pattern: "new Function",
              },
            },
          });
        }
      }

      ts.forEachChild(node, visit);
    };

    visit(sourceFile);
  }

  return out;
}
