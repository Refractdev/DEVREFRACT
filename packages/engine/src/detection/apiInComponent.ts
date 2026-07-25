import ts from "typescript";
import { lineOf, type ParsedFile } from "../parsing/index.js";
import {
  enclosingFunction,
  type StructuralModel,
} from "../structural/index.js";
import type { DetectorCandidate } from "../types.js";

const HTTP_IDENTIFIERS = new Set(["fetch", "axios"]);

function isHttpCall(node: ts.CallExpression): string | undefined {
  const expr = node.expression;
  if (ts.isIdentifier(expr) && HTTP_IDENTIFIERS.has(expr.text)) {
    return expr.text;
  }
  if (ts.isPropertyAccessExpression(expr)) {
    if (
      ts.isIdentifier(expr.expression) &&
      expr.expression.text === "axios"
    ) {
      return `axios.${expr.name.text}`;
    }
  }
  return undefined;
}

function isEffectCallee(expr: ts.Expression): boolean {
  return (
    ts.isIdentifier(expr) &&
    (expr.text === "useEffect" || expr.text === "useLayoutEffect")
  );
}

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

function depsAreStatic(depsArg: ts.Expression | undefined): boolean {
  if (!depsArg) return false;
  if (!ts.isArrayLiteralExpression(depsArg)) return false;
  return depsArg.elements.every(
    (el) =>
      ts.isIdentifier(el) ||
      (ts.isPropertyAccessExpression(el) && ts.isIdentifier(el.expression)),
  );
}

function effectHasCleanup(effectCall: ts.CallExpression): boolean {
  const cb = effectCall.arguments[0];
  if (!cb || !(ts.isArrowFunction(cb) || ts.isFunctionExpression(cb))) {
    return false;
  }
  const text = cb.getText();
  return /\breturn\s*\(/.test(text) || /\breturn\s+function\b/.test(text) || /\breturn\s+\(\)\s*=>/.test(text);
}

/**
 * HTTP in component. Extractable when fetch is in useEffect with static deps.
 */
export function detectApiInComponent(
  files: ParsedFile[],
  structural: StructuralModel,
): DetectorCandidate[] {
  const out: DetectorCandidate[] = [];

  for (const { filePath, sourceFile } of files) {
    const visit = (node: ts.Node) => {
      if (ts.isCallExpression(node)) {
        const http = isHttpCall(node);
        if (http) {
          const pos = node.getStart(sourceFile);
          const enclosing = enclosingFunction(structural, filePath, pos);
          if (enclosing?.kind === "component") {
            const effect = enclosingEffectCall(node);
            const dynamicDeps = effect
              ? !depsAreStatic(effect.arguments[1])
              : true;
            const effectText = effect?.getText(sourceFile) ?? "";
            const preservesLoading = /setLoading|setIsLoading|setPending/.test(
              effectText,
            );
            const preservesError = /setError|setErr|catch\s*\(/.test(effectText);
            const preservesCleanup = effect ? effectHasCleanup(effect) : false;
            const preservesDeps = effect
              ? depsAreStatic(effect.arguments[1])
              : false;

            const extractable = Boolean(
              effect && !dynamicDeps && preservesDeps,
            );

            out.push({
              detectorId: "apiInComponent",
              filePath,
              startLine: lineOf(sourceFile, pos),
              endLine: lineOf(sourceFile, node.getEnd()),
              localKey: http,
              details: {
                fetchInComponent: {
                  extractable,
                  componentName: enclosing.name,
                  effectStartLine: effect
                    ? lineOf(sourceFile, effect.getStart(sourceFile))
                    : undefined,
                  preservesLoading,
                  preservesError,
                  preservesCleanup,
                  preservesDeps,
                  dynamicDeps,
                },
              },
            });
          }
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(sourceFile);
  }

  return out;
}
