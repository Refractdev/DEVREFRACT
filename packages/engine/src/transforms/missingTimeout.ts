import ts from "typescript";
import type { DetectorCandidate, FileMap } from "../types.js";
import { unifiedDiff } from "./diff.js";
import { createTsSourceFile } from "./ast/source.js";
import { findHttpAtLine } from "./ast/http.js";
import {
  findCleanupReturn,
  findEnclosingEffect,
  isEffectCallee,
} from "./ast/effects.js";

/**
 * Inject AbortController + signal into effect-local fetch/axios.
 * Merges `controller.abort()` into an existing cleanup return when present;
 * otherwise appends a new cleanup return.
 */
export function transformMissingTimeout(
  files: FileMap,
  candidate: DetectorCandidate,
): { newContent: string; patchUnified: string } | null {
  const info = candidate.details?.missingTimeout;
  if (!info || info.hasAbortController || info.hasCleanupAbort) return null;

  const source = files[candidate.filePath];
  if (source === undefined) return null;

  const sourceFile = createTsSourceFile(candidate.filePath, source);

  const httpCall = findHttpAtLine(sourceFile, candidate.startLine);
  if (!httpCall) return null;

  const effectCall = findEnclosingEffect(httpCall);
  if (!effectCall) return null;

  const cb = effectCall.arguments[0];
  if (!cb || !(ts.isArrowFunction(cb) || ts.isFunctionExpression(cb))) {
    return null;
  }
  if (!cb.body || !ts.isBlock(cb.body)) return null;

  const bodyText = cb.body.getText(sourceFile);
  if (/AbortController|\.abort\s*\(/.test(bodyText)) return null;

  // Build signal-augmented call replacement
  const isFetch =
    ts.isIdentifier(httpCall.expression) && httpCall.expression.text === "fetch";
  let callReplacement: string;
  if (isFetch) {
    const url = httpCall.arguments[0]?.getText(sourceFile);
    if (!url) return null;
    const init = httpCall.arguments[1];
    if (!init) {
      callReplacement = `fetch(${url}, { signal: controller.signal })`;
    } else if (ts.isObjectLiteralExpression(init)) {
      const props = init.properties.map((p) => p.getText(sourceFile));
      if (props.some((p) => /^\s*signal\s*:/.test(p))) return null;
      callReplacement = `fetch(${url}, { ${props.join(", ")}${props.length ? ", " : ""}signal: controller.signal })`;
    } else if (ts.isIdentifier(init)) {
      callReplacement = `fetch(${url}, { ...${init.getText(sourceFile)}, signal: controller.signal })`;
    } else {
      return null;
    }
  } else {
    const args = httpCall.arguments.map((a) => a.getText(sourceFile));
    if (args.length === 0) return null;
    if (args.length === 1) {
      callReplacement = `${httpCall.expression.getText(sourceFile)}(${args[0]}, { signal: controller.signal })`;
    } else if (args.length >= 2) {
      const second = httpCall.arguments[1]!;
      if (ts.isObjectLiteralExpression(second)) {
        const props = second.properties.map((p) => p.getText(sourceFile));
        if (props.some((p) => /^\s*signal\s*:/.test(p))) return null;
        callReplacement = `${httpCall.expression.getText(sourceFile)}(${args[0]}, { ${props.join(", ")}${props.length ? ", " : ""}signal: controller.signal })`;
      } else if (ts.isIdentifier(second)) {
        callReplacement = `${httpCall.expression.getText(sourceFile)}(${args[0]}, { ...${args[1]}, signal: controller.signal })`;
      } else {
        return null;
      }
    } else {
      return null;
    }
  }

  // Replace HTTP call first (positions still valid)
  let next =
    source.slice(0, httpCall.getStart(sourceFile)) +
    callReplacement +
    source.slice(httpCall.getEnd());

  // Re-parse to insert controller + cleanup with stable structure
  const sf2 = ts.createSourceFile(
    candidate.filePath,
    next,
    ts.ScriptTarget.ES2022,
    true,
    candidate.filePath.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );

  let effect2: ts.CallExpression | undefined;
  const findEffect = (node: ts.Node) => {
    if (effect2) return;
    if (
      ts.isCallExpression(node) &&
      isEffectCallee(node.expression) &&
      node.arguments[0] &&
      (ts.isArrowFunction(node.arguments[0]) ||
        ts.isFunctionExpression(node.arguments[0]))
    ) {
      const body = node.arguments[0].body;
      if (body && ts.isBlock(body) && /controller\.signal/.test(body.getText(sf2))) {
        effect2 = node;
        return;
      }
    }
    ts.forEachChild(node, findEffect);
  };
  findEffect(sf2);
  if (!effect2) return null;

  const cb2 = effect2.arguments[0] as ts.ArrowFunction | ts.FunctionExpression;
  if (!cb2.body || !ts.isBlock(cb2.body)) return null;

  const stmts = cb2.body.statements;
  if (stmts.length === 0) return null;

  const blockStart = cb2.body.getStart(sf2);
  const openBrace = next.indexOf("{", blockStart);
  if (openBrace < 0) return null;

  const indent =
    next.slice(openBrace + 1).match(/^\n([ \t]*)/)?.[1] ?? "  ";

  const cleanup2 = findCleanupReturn(cb2.body, sf2);

  if (cleanup2?.expression) {
    const cleanupFn = cleanup2.expression;
    if (ts.isArrowFunction(cleanupFn) || ts.isFunctionExpression(cleanupFn)) {
      if (cleanupFn.body && ts.isBlock(cleanupFn.body)) {
        // Append abort before closing brace of cleanup block
        const closeBrace = cleanupFn.body.getEnd() - 1;
        const cleanupIndent =
          next.slice(0, closeBrace).match(/\n([ \t]*)[^\n]*$/)?.[1] ?? indent;
        const abortLine = `\n${cleanupIndent}controller.abort();`;
        next =
          next.slice(0, closeBrace) + abortLine + next.slice(closeBrace);
      } else if (cleanupFn.body) {
        // Expression-body cleanup: wrap into block with prior expr + abort
        const exprText = cleanupFn.body.getText(sf2);
        const arrowStart = cleanupFn.getStart(sf2);
        // Find `=>` after params
        const arrowIdx = next.indexOf("=>", arrowStart);
        if (arrowIdx < 0) return null;
        const replacement = `=> {\n${indent}  ${exprText};\n${indent}  controller.abort();\n${indent}}`;
        const exprEnd = cleanupFn.body.getEnd();
        next =
          next.slice(0, arrowIdx) + replacement + next.slice(exprEnd);
      } else {
        return null;
      }
    } else {
      return null;
    }
  } else {
    // No existing cleanup — append new return
    const closeBrace = cb2.body.getEnd() - 1;
    const cleanupLine = `\n${indent}return () => controller.abort();`;
    next =
      next.slice(0, closeBrace) + cleanupLine + next.slice(closeBrace);
  }

  // Insert controller after opening brace (do last so earlier offsets stay valid… wait —
  // we already mutated next for cleanup. Re-find openBrace on updated string.)
  const sf3 = ts.createSourceFile(
    candidate.filePath,
    next,
    ts.ScriptTarget.ES2022,
    true,
    candidate.filePath.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  let effect3: ts.CallExpression | undefined;
  const findEffect3 = (node: ts.Node) => {
    if (effect3) return;
    if (
      ts.isCallExpression(node) &&
      isEffectCallee(node.expression) &&
      node.arguments[0] &&
      (ts.isArrowFunction(node.arguments[0]) ||
        ts.isFunctionExpression(node.arguments[0]))
    ) {
      const body = node.arguments[0].body;
      if (
        body &&
        ts.isBlock(body) &&
        /controller\.signal/.test(body.getText(sf3)) &&
        !/new AbortController/.test(body.getText(sf3))
      ) {
        effect3 = node;
        return;
      }
    }
    ts.forEachChild(node, findEffect3);
  };
  findEffect3(sf3);
  if (!effect3) return null;
  const cb3 = effect3.arguments[0] as ts.ArrowFunction | ts.FunctionExpression;
  if (!cb3.body || !ts.isBlock(cb3.body)) return null;
  const open3 = next.indexOf("{", cb3.body.getStart(sf3));
  if (open3 < 0) return null;
  const indent3 =
    next.slice(open3 + 1).match(/^\n([ \t]*)/)?.[1] ?? "  ";
  next =
    next.slice(0, open3 + 1) +
    `\n${indent3}const controller = new AbortController();` +
    next.slice(open3 + 1);

  if (next === source) return null;
  if (!next.includes("AbortController") || !next.includes("controller.abort")) {
    return null;
  }

  return {
    newContent: next,
    patchUnified: unifiedDiff(candidate.filePath, source, next),
  };
}
