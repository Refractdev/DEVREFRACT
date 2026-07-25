import ts from "typescript";
import { lineOf, type ParsedFile } from "../parsing/index.js";
import {
  enclosingFunction,
  type StructuralModel,
} from "../structural/index.js";
import type { DetectorCandidate } from "../types.js";

function hasAbortOrTimeout(call: ts.CallExpression): boolean {
  const opts = call.arguments[1];
  if (!opts) return false;
  const text = opts.getText();
  return (
    /signal\s*:/.test(text) ||
    /AbortSignal/.test(text) ||
    /timeout\s*:/.test(text)
  );
}

function isEffectCallee(expr: ts.Expression): boolean {
  if (ts.isIdentifier(expr)) {
    return expr.text === "useEffect" || expr.text === "useLayoutEffect";
  }
  if (ts.isPropertyAccessExpression(expr) && ts.isIdentifier(expr.name)) {
    return expr.name.text === "useEffect" || expr.name.text === "useLayoutEffect";
  }
  return false;
}

/** True if node is inside a useEffect/useLayoutEffect callback. */
function enclosingEffectCall(
  node: ts.Node,
): ts.CallExpression | undefined {
  let cur: ts.Node | undefined = node;
  while (cur) {
    if (
      (ts.isArrowFunction(cur) || ts.isFunctionExpression(cur)) &&
      cur.parent &&
      ts.isCallExpression(cur.parent) &&
      isEffectCallee(cur.parent.expression) &&
      cur.parent.arguments[0] === cur
    ) {
      return cur.parent;
    }
    cur = cur.parent;
  }
  return undefined;
}

function effectHasAbortCleanup(effectCall: ts.CallExpression): boolean {
  const cb = effectCall.arguments[0];
  if (!cb || !(ts.isArrowFunction(cb) || ts.isFunctionExpression(cb))) {
    return false;
  }
  const text = cb.getText();
  return (
    /AbortController/.test(text) ||
    /\.abort\s*\(/.test(text) ||
    /clearTimeout/.test(text)
  );
}

/**
 * missing_timeout — high-signal only:
 * fetch/axios inside useEffect/useLayoutEffect without AbortSignal/timeout
 * and without abort-style cleanup. Event-handler fetches are ignored (noise).
 * Catalog Correct when AbortController wiring is local and Evidence-proven.
 */
export function detectMissingTimeout(
  files: ParsedFile[],
  structural: StructuralModel,
): DetectorCandidate[] {
  const out: DetectorCandidate[] = [];

  for (const { filePath, sourceFile } of files) {
    const visit = (node: ts.Node) => {
      if (ts.isCallExpression(node)) {
        const expr = node.expression;
        let http = false;
        if (ts.isIdentifier(expr) && expr.text === "fetch") http = true;
        if (
          ts.isPropertyAccessExpression(expr) &&
          ts.isIdentifier(expr.expression) &&
          expr.expression.text === "axios"
        ) {
          http = true;
        }
        if (!http || hasAbortOrTimeout(node)) {
          ts.forEachChild(node, visit);
          return;
        }

        const effect = enclosingEffectCall(node);
        if (!effect) {
          // Not in lifecycle effect — skip (onclick / render-time / helpers)
          ts.forEachChild(node, visit);
          return;
        }

        if (effectHasAbortCleanup(effect)) {
          ts.forEachChild(node, visit);
          return;
        }

        const pos = node.getStart(sourceFile);
        const enclosing = enclosingFunction(structural, filePath, pos);
        if (enclosing?.kind === "component" || enclosing?.kind === "hook") {
          out.push({
            detectorId: "missingTimeout",
            filePath,
            startLine: lineOf(sourceFile, pos),
            endLine: lineOf(sourceFile, node.getEnd()),
            localKey: `effect-fetch:${lineOf(sourceFile, effect.getStart(sourceFile))}`,
            details: {
              missingTimeout: {
                lifecycle: "useEffect",
                hasAbortController: false,
                hasCleanupAbort: false,
                requestSnippet: node.getText(sourceFile).slice(0, 120),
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
