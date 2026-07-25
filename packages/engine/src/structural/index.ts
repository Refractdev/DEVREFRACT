import ts from "typescript";
import type { ParsedFile } from "../parsing/index.js";
import { lineOf } from "../parsing/index.js";

export type FunctionKind = "component" | "hook" | "other";

export interface StructuralFunction {
  kind: FunctionKind;
  name: string;
  filePath: string;
  /** Absolute start/end of the function body (or whole node if no body) */
  startLine: number;
  endLine: number;
  /** Node span for containment checks */
  nodeStart: number;
  nodeEnd: number;
  bodyStart: number;
  bodyEnd: number;
}

export interface StructuralModel {
  functions: StructuralFunction[];
}

function isPascalCase(name: string): boolean {
  return /^[A-Z][A-Za-z0-9]*$/.test(name);
}

function isHookName(name: string): boolean {
  return /^use[A-Z0-9]/.test(name);
}

function containsJsx(node: ts.Node): boolean {
  let found = false;
  const visit = (n: ts.Node) => {
    if (found) return;
    if (
      ts.isJsxElement(n) ||
      ts.isJsxSelfClosingElement(n) ||
      ts.isJsxFragment(n)
    ) {
      found = true;
      return;
    }
    ts.forEachChild(n, visit);
  };
  visit(node);
  return found;
}

function classifyFunction(
  name: string | undefined,
  body: ts.ConciseBody | undefined,
): FunctionKind {
  if (!name) return "other";
  if (isHookName(name)) return "hook";
  if (isPascalCase(name) && body && containsJsx(body)) return "component";
  return "other";
}

function recordFunction(
  filePath: string,
  sourceFile: ts.SourceFile,
  name: string | undefined,
  node: ts.Node,
  body: ts.ConciseBody | undefined,
  out: StructuralFunction[],
): void {
  const kind = classifyFunction(name, body);
  if (kind === "other" || !name) return;

  const bodyStart = body ? body.getStart(sourceFile) : node.getStart(sourceFile);
  const bodyEnd = body ? body.getEnd() : node.getEnd();

  out.push({
    kind,
    name,
    filePath,
    startLine: lineOf(sourceFile, node.getStart(sourceFile)),
    endLine: lineOf(sourceFile, node.getEnd()),
    nodeStart: node.getStart(sourceFile),
    nodeEnd: node.getEnd(),
    bodyStart,
    bodyEnd,
  });
}

/**
 * Rediscover components and hooks from the parse forest (analysis-time).
 */
export function buildStructuralModel(files: ParsedFile[]): StructuralModel {
  const functions: StructuralFunction[] = [];

  for (const { filePath, sourceFile } of files) {
    const visit = (node: ts.Node) => {
      if (ts.isFunctionDeclaration(node) && node.name) {
        recordFunction(
          filePath,
          sourceFile,
          node.name.text,
          node,
          node.body,
          functions,
        );
      } else if (ts.isFunctionExpression(node) || ts.isArrowFunction(node)) {
        // const Foo = () => <div/>
        const parent = node.parent;
        if (ts.isVariableDeclaration(parent) && ts.isIdentifier(parent.name)) {
          recordFunction(
            filePath,
            sourceFile,
            parent.name.text,
            node,
            node.body,
            functions,
          );
        }
      } else if (
        ts.isVariableDeclaration(node) &&
        ts.isIdentifier(node.name) &&
        node.initializer &&
        (ts.isFunctionExpression(node.initializer) ||
          ts.isArrowFunction(node.initializer))
      ) {
        // Handled via FunctionExpression branch when visiting children;
        // skip duplicate — children visit will see the function.
      }

      ts.forEachChild(node, visit);
    };

    visit(sourceFile);
  }

  return { functions };
}

/** Innermost structural function whose body contains `pos`. */
export function enclosingFunction(
  model: StructuralModel,
  filePath: string,
  pos: number,
): StructuralFunction | undefined {
  const candidates = model.functions
    .filter(
      (f) =>
        f.filePath === filePath && pos >= f.bodyStart && pos < f.bodyEnd,
    )
    .sort(
      (a, b) => a.bodyEnd - a.bodyStart - (b.bodyEnd - b.bodyStart),
    );
  return candidates[0];
}
