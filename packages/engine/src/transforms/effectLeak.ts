import ts from "typescript";
import type { DetectorCandidate, FileMap } from "../types.js";
import { unifiedDiff } from "./diff.js";
import { createTsSourceFile } from "./ast/source.js";
import { findCleanupReturn, isEffectCallee } from "./ast/effects.js";

/**
 * Deterministic effect_leak Correct: add cleanup for setInterval/setTimeout
 * when the effect body has no return and binds a timer id.
 */
export function transformEffectLeak(
  files: FileMap,
  candidate: DetectorCandidate,
): { newContent: string; patchUnified: string } | null {
  const leak = candidate.details?.effectLeak;
  if (!leak) return null;
  const source = files[candidate.filePath];
  if (source === undefined) return null;

  const sourceFile = createTsSourceFile(candidate.filePath, source);
  let effectCall: ts.CallExpression | undefined;

  const visit = (node: ts.Node) => {
    if (effectCall) return;
    if (ts.isCallExpression(node) && isEffectCallee(node.expression)) {
      const line =
        sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile))
          .line + 1;
      if (line === candidate.startLine) effectCall = node;
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  if (!effectCall) return null;

  const cb = effectCall.arguments[0];
  if (!cb || !(ts.isArrowFunction(cb) || ts.isFunctionExpression(cb))) {
    return null;
  }
  if (!cb.body || !ts.isBlock(cb.body)) return null;
  if (findCleanupReturn(cb.body, sourceFile)) return null;

  const clearFn =
    leak.kind === "setInterval" ? "clearInterval" : "clearTimeout";
  const closeBrace = cb.body.getEnd() - 1;
  const indent =
    source.slice(0, closeBrace).match(/\n([ \t]*)[^\n]*$/)?.[1] ?? "    ";
  const cleanupLine = `\n${indent}return () => ${clearFn}(${leak.bindingName});`;

  const newContent =
    source.slice(0, closeBrace) + cleanupLine + source.slice(closeBrace);
  if (newContent === source) return null;
  return {
    newContent,
    patchUnified: unifiedDiff(candidate.filePath, source, newContent),
  };
}
