import ts from "typescript";
import type { FileMap } from "../types.js";
import { filterResolvableDeps } from "../detection/effectNoDeps.js";
import { unifiedDiff } from "./diff.js";

/**
 * Deterministic effect_deps_gap Correct: ensure dependency array includes missingDeps.
 * Returns null if any proposed dep is not a resolvable value binding (trust gate).
 */
export function transformEffectDepsGap(
  files: FileMap,
  filePath: string,
  startLine: number,
  missingDeps: string[],
): { newContent: string; patchUnified: string } | null {
  if (missingDeps.length === 0) return null;
  const source = files[filePath];
  if (source === undefined) return null;

  const sourceFile = ts.createSourceFile(
    filePath,
    source,
    ts.ScriptTarget.ES2022,
    true,
    filePath.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );

  let target: ts.CallExpression | undefined;
  const visit = (node: ts.Node) => {
    if (target) return;
    if (ts.isCallExpression(node)) {
      const line =
        sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile))
          .line + 1;
      if (line === startLine) {
        target = node;
        return;
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  if (!target) return null;

  const call = target;
  const callPos = call.getStart(sourceFile);
  const safeDeps = filterResolvableDeps(sourceFile, callPos, missingDeps);
  if (safeDeps.length !== missingDeps.length || safeDeps.length === 0) {
    return null;
  }

  const depsArg = call.arguments[1];
  const start = callPos;
  const end = call.getEnd();
  const originalCall = source.slice(start, end);

  let newCall: string;
  if (!depsArg) {
    const closeParen = originalCall.lastIndexOf(")");
    if (closeParen < 0) return null;
    const depsLiteral = `[${safeDeps.join(", ")}]`;
    newCall =
      originalCall.slice(0, closeParen) +
      `, ${depsLiteral}` +
      originalCall.slice(closeParen);
  } else if (ts.isArrayLiteralExpression(depsArg)) {
    const existing = depsArg.elements
      .filter(ts.isIdentifier)
      .map((e) => e.text);
    const merged = [...new Set([...existing, ...safeDeps])].sort();
    const depsStart = depsArg.getStart(sourceFile) - start;
    const depsEnd = depsArg.getEnd() - start;
    newCall =
      originalCall.slice(0, depsStart) +
      `[${merged.join(", ")}]` +
      originalCall.slice(depsEnd);
  } else if (ts.isIdentifier(depsArg)) {
    let arrayLit: ts.ArrayLiteralExpression | undefined;
    const findBinding = (node: ts.Node) => {
      if (arrayLit) return;
      if (
        ts.isVariableDeclaration(node) &&
        ts.isIdentifier(node.name) &&
        node.name.text === depsArg.text &&
        node.initializer &&
        ts.isArrayLiteralExpression(node.initializer)
      ) {
        arrayLit = node.initializer;
      }
      ts.forEachChild(node, findBinding);
    };
    findBinding(sourceFile);
    if (!arrayLit) return null;
    const existing = arrayLit.elements
      .filter(ts.isIdentifier)
      .map((e) => e.text);
    const merged = [...new Set([...existing, ...safeDeps])].sort();
    const depsStart = depsArg.getStart(sourceFile) - start;
    const depsEnd = depsArg.getEnd() - start;
    newCall =
      originalCall.slice(0, depsStart) +
      `[${merged.join(", ")}]` +
      originalCall.slice(depsEnd);
  } else {
    return null;
  }

  const newContent = source.slice(0, start) + newCall + source.slice(end);
  const patchUnified = unifiedDiff(filePath, source, newContent);
  return { newContent, patchUnified };
}
