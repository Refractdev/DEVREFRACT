import ts from "typescript";
import { lineOf, type ParsedFile } from "../parsing/index.js";
import type { DetectorCandidate } from "../types.js";

const EFFECT_HOOKS = new Set(["useEffect", "useLayoutEffect"]);

function isEffectCallee(expr: ts.Expression): string | undefined {
  if (ts.isIdentifier(expr) && EFFECT_HOOKS.has(expr.text)) {
    return expr.text;
  }
  if (
    ts.isPropertyAccessExpression(expr) &&
    ts.isIdentifier(expr.name) &&
    EFFECT_HOOKS.has(expr.name.text)
  ) {
    return expr.name.text;
  }
  return undefined;
}

function bodyHasReturnCleanup(body: ts.ConciseBody): boolean {
  if (ts.isBlock(body)) {
    for (const stmt of body.statements) {
      if (ts.isReturnStatement(stmt) && stmt.expression) return true;
    }
    return false;
  }
  // Concise body that is itself a cleanup arrow is unusual; treat as has cleanup
  return false;
}

type TimerBinding = {
  kind: "setInterval" | "setTimeout";
  bindingName: string;
};

function findTimerBinding(body: ts.ConciseBody): TimerBinding | null {
  let found: TimerBinding | null = null;
  const visit = (node: ts.Node) => {
    if (found) return;
    if (ts.isVariableDeclaration(node) && node.initializer) {
      const init = node.initializer;
      if (ts.isCallExpression(init) && ts.isIdentifier(init.expression)) {
        const fn = init.expression.text;
        if (
          (fn === "setInterval" || fn === "setTimeout") &&
          ts.isIdentifier(node.name)
        ) {
          found = {
            kind: fn,
            bindingName: node.name.text,
          };
          return;
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(body);
  return found;
}

/**
 * Internal detector: effect with timer and no cleanup return (Correct when transformable).
 */
export function detectEffectLeak(files: ParsedFile[]): DetectorCandidate[] {
  const out: DetectorCandidate[] = [];

  for (const { filePath, sourceFile } of files) {
    const visit = (node: ts.Node) => {
      if (ts.isCallExpression(node)) {
        const hookName = isEffectCallee(node.expression);
        if (hookName && node.arguments.length >= 1) {
          const callback = node.arguments[0]!;
          if (
            ts.isArrowFunction(callback) ||
            ts.isFunctionExpression(callback)
          ) {
            if (!bodyHasReturnCleanup(callback.body)) {
              const timer = findTimerBinding(callback.body);
              if (timer) {
                out.push({
                  detectorId: "effectLeak",
                  filePath,
                  startLine: lineOf(sourceFile, node.getStart(sourceFile)),
                  endLine: lineOf(sourceFile, node.getEnd()),
                  localKey: `${hookName}:${timer.kind}:${timer.bindingName}`,
                  details: { effectLeak: timer },
                });
              }
            }
          }
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(sourceFile);
  }

  return out;
}
