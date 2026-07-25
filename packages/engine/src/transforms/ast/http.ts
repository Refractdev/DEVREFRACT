import ts from "typescript";
import { lineOf } from "./source.js";

export function isHttpClientCall(node: ts.CallExpression): boolean {
  if (ts.isIdentifier(node.expression) && node.expression.text === "fetch") {
    return true;
  }
  if (ts.isIdentifier(node.expression) && node.expression.text === "axios") {
    return true;
  }
  if (
    ts.isPropertyAccessExpression(node.expression) &&
    ts.isIdentifier(node.expression.expression) &&
    node.expression.expression.text === "axios"
  ) {
    return true;
  }
  return false;
}

export function findHttpAtLine(
  sourceFile: ts.SourceFile,
  line: number,
): ts.CallExpression | undefined {
  let found: ts.CallExpression | undefined;
  const visit = (node: ts.Node) => {
    if (found) return;
    if (ts.isCallExpression(node) && isHttpClientCall(node)) {
      if (lineOf(sourceFile, node.getStart(sourceFile)) === line) {
        found = node;
        return;
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return found;
}
