import ts from "typescript";
import type { DetectorCandidate, FileMap } from "../types.js";
import { createTsSourceFile } from "./ast/source.js";
import { unifiedDiff } from "./diff.js";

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

/**
 * Extract a leading contiguous block of useState hooks into use{Component}LocalState().
 * Preserves hook order and return values — structural separation only.
 */
export function transformStateExplosionHookExtract(
  files: FileMap,
  candidate: DetectorCandidate,
): { newContent: string; patchUnified: string } | null {
  const count = candidate.details?.useStateCount ?? 0;
  if (count < 5) return null;

  const source = files[candidate.filePath];
  if (source === undefined) return null;
  const sourceFile = createTsSourceFile(candidate.filePath, source);

  let componentFn: ts.FunctionLikeDeclaration | undefined;
  let componentName = "Component";
  const visitComp = (node: ts.Node) => {
    if (componentFn) return;
    const consider = (name: string, fn: ts.FunctionLikeDeclaration) => {
      const start =
        sourceFile.getLineAndCharacterOfPosition(fn.getStart(sourceFile)).line +
        1;
      const end =
        sourceFile.getLineAndCharacterOfPosition(fn.getEnd()).line + 1;
      if (candidate.startLine >= start && candidate.startLine <= end) {
        componentName = name;
        componentFn = fn;
      }
    };
    if (ts.isFunctionDeclaration(node) && node.name) {
      consider(node.name.text, node);
    } else if (
      (ts.isFunctionExpression(node) || ts.isArrowFunction(node)) &&
      ts.isVariableDeclaration(node.parent) &&
      ts.isIdentifier(node.parent.name)
    ) {
      consider(node.parent.name.text, node);
    }
    ts.forEachChild(node, visitComp);
  };
  visitComp(sourceFile);
  if (!componentFn?.body || !ts.isBlock(componentFn.body)) return null;

  const stmts = componentFn.body.statements;
  const hookStmts: ts.VariableStatement[] = [];
  const bindings: Array<{ state: string; setter: string }> = [];

  for (const stmt of stmts) {
    if (!ts.isVariableStatement(stmt)) break;
    const decl = stmt.declarationList.declarations[0];
    if (
      !decl ||
      !ts.isArrayBindingPattern(decl.name) ||
      !decl.initializer ||
      !ts.isCallExpression(decl.initializer) ||
      !isUseStateCallee(decl.initializer.expression)
    ) {
      break;
    }
    const els = decl.name.elements;
    if (
      els.length < 2 ||
      !ts.isBindingElement(els[0]!) ||
      !ts.isIdentifier(els[0]!.name) ||
      !ts.isBindingElement(els[1]!) ||
      !ts.isIdentifier(els[1]!.name)
    ) {
      break;
    }
    hookStmts.push(stmt);
    bindings.push({
      state: els[0]!.name.text,
      setter: els[1]!.name.text,
    });
  }

  if (hookStmts.length < 5) return null;

  const hookName = `use${componentName}LocalState`;
  if (source.includes(hookName)) return null;

  const hookBody = hookStmts.map((s) => s.getText(sourceFile)).join("\n  ");
  const returnFields = bindings
    .flatMap((b) => [b.state, b.setter])
    .join(", ");
  const destructure = bindings
    .flatMap((b) => [b.state, b.setter])
    .join(", ");

  const hookFn = `
function ${hookName}() {
  ${hookBody}
  return { ${returnFields} };
}
`;

  const firstStart = hookStmts[0]!.getStart(sourceFile);
  const lastEnd = hookStmts[hookStmts.length - 1]!.getEnd();
  const replaceCall = `const { ${destructure} } = ${hookName}();`;

  let next =
    source.slice(0, firstStart) + replaceCall + source.slice(lastEnd);

  // Insert hook function before the component
  const compStart = componentFn.getStart(sourceFile);
  // Adjust if we edited before component — firstStart is inside component so offsets after lastEnd shifted.
  // Insert relative to original: place hook before original component start in original source, then re-apply.
  next =
    source.slice(0, compStart) +
    hookFn +
    source.slice(compStart, firstStart) +
    replaceCall +
    source.slice(lastEnd);

  if (next === source) return null;
  return {
    newContent: next,
    patchUnified: unifiedDiff(candidate.filePath, source, next),
  };
}
