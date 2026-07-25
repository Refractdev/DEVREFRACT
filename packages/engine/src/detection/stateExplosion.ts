import ts from "typescript";
import { lineOf, type ParsedFile } from "../parsing/index.js";
import type { DetectorCandidate } from "../types.js";

const STATE_EXPLOSION_THRESHOLD = 5;

function isUseStateCallee(expr: ts.Expression): boolean {
  if (ts.isIdentifier(expr) && expr.text === "useState") return true;
  if (
    ts.isPropertyAccessExpression(expr) &&
    ts.isIdentifier(expr.name) &&
    expr.name.text === "useState"
  ) {
    return true;
  }
  return false;
}

function countUseStateInFunction(fn: ts.FunctionLikeDeclaration): number {
  let count = 0;
  if (!fn.body) return 0;
  const visit = (node: ts.Node) => {
    if (ts.isCallExpression(node) && isUseStateCallee(node.expression)) {
      count++;
    }
    if (
      node !== fn &&
      (ts.isFunctionDeclaration(node) ||
        ts.isFunctionExpression(node) ||
        ts.isArrowFunction(node))
    ) {
      return;
    }
    ts.forEachChild(node, visit);
  };
  visit(fn.body);
  return count;
}

type StateHookInfo = {
  startLine: number;
  stateName: string;
  setterName: string;
  stateReads: number;
  setterReads: number;
};

function collectStateHooks(
  sourceFile: ts.SourceFile,
  fn: ts.FunctionLikeDeclaration,
): StateHookInfo[] {
  const out: StateHookInfo[] = [];
  if (!fn.body) return out;

  const visit = (node: ts.Node) => {
    if (
      node !== fn &&
      (ts.isFunctionDeclaration(node) ||
        ts.isFunctionExpression(node) ||
        ts.isArrowFunction(node))
    ) {
      return;
    }
    if (ts.isVariableDeclaration(node) && ts.isArrayBindingPattern(node.name)) {
      const init = node.initializer;
      if (
        init &&
        ts.isCallExpression(init) &&
        isUseStateCallee(init.expression)
      ) {
        const els = node.name.elements;
        if (
          els.length >= 2 &&
          ts.isBindingElement(els[0]!) &&
          ts.isIdentifier(els[0]!.name) &&
          ts.isBindingElement(els[1]!) &&
          ts.isIdentifier(els[1]!.name)
        ) {
          const stateName = els[0]!.name.text;
          const setterName = els[1]!.name.text;
          let stateReads = 0;
          let setterReads = 0;
          const isVoidOnly = (id: ts.Identifier): boolean => {
            const p = id.parent;
            return ts.isVoidExpression(p) && ts.isExpressionStatement(p.parent);
          };
          const walk = (n: ts.Node) => {
            if (n === node || n === node.name) {
              if (n === node && node.initializer) walk(node.initializer);
              return;
            }
            if (ts.isIdentifier(n)) {
              // Align with dead_state: void stateName; is not a real read
              if (n.text === stateName && !isVoidOnly(n)) stateReads++;
              if (n.text === setterName) setterReads++;
            }
            ts.forEachChild(n, walk);
          };
          walk(fn.body!);
          out.push({
            startLine: lineOf(sourceFile, node.getStart(sourceFile)),
            stateName,
            setterName,
            stateReads,
            setterReads,
          });
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(fn.body);
  return out;
}

/**
 * Too many useState hooks in one component.
 * When fully unused hooks exist inside, Correct can remove them mechanically.
 * Write-only hooks (unread state, used setter) can become useRef.
 */
export function detectStateExplosion(files: ParsedFile[]): DetectorCandidate[] {
  const out: DetectorCandidate[] = [];

  for (const { filePath, sourceFile } of files) {
    const visit = (node: ts.Node) => {
      if (
        ts.isFunctionDeclaration(node) ||
        ts.isFunctionExpression(node) ||
        ts.isArrowFunction(node)
      ) {
        const count = countUseStateInFunction(node);
        if (count >= STATE_EXPLOSION_THRESHOLD) {
          let name = "anonymous";
          if (ts.isFunctionDeclaration(node) && node.name) {
            name = node.name.text;
          } else if (
            ts.isVariableDeclaration(node.parent) &&
            ts.isIdentifier(node.parent.name)
          ) {
            name = node.parent.name.text;
          }
          // Custom hooks (use*) are the intended home for state clusters — not explosion
          if (/^use[A-Z]/.test(name)) {
            ts.forEachChild(node, visit);
            return;
          }
          const hooks = collectStateHooks(sourceFile, node);
          const removableDeadStates = hooks
            .filter((h) => h.stateReads === 0 && h.setterReads === 0)
            .map(({ startLine, stateName, setterName }) => ({
              startLine,
              stateName,
              setterName,
            }));
          const writeOnlyStates = hooks
            .filter((h) => h.stateReads === 0 && h.setterReads > 0)
            .map(({ startLine, stateName, setterName }) => ({
              startLine,
              stateName,
              setterName,
            }));
          out.push({
            detectorId: "stateExplosion",
            filePath,
            startLine: lineOf(sourceFile, node.getStart(sourceFile)),
            endLine: lineOf(sourceFile, node.getEnd()),
            localKey: `${name}:${count}`,
            details: {
              useStateCount: count,
              removableDeadStates,
              writeOnlyStates,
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
