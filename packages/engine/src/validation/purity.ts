import ts from "typescript";

const SIDE_EFFECT_CALLS = new Set([
  "fetch",
  "axios",
  "console",
  "setTimeout",
  "setInterval",
  "require",
  "eval",
  "alert",
  "localStorage",
  "sessionStorage",
  "document",
  "window",
]);

/**
 * Pure-function heuristic for duplicate_logic Correct eligibility.
 * Refuses bodies with I/O, timers, DOM, or assignments to non-locals.
 */
export function analyzeFunctionPurity(
  body: ts.Node,
  sourceFile: ts.SourceFile,
  paramNames: Set<string>,
): { pure: boolean; reasons: string[] } {
  const reasons: string[] = [];
  const locals = new Set<string>(paramNames);

  const visit = (node: ts.Node): void => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name)) {
      locals.add(node.name.text);
    }
    if (ts.isCallExpression(node)) {
      const expr = node.expression;
      if (ts.isIdentifier(expr) && SIDE_EFFECT_CALLS.has(expr.text)) {
        reasons.push(`side-effect call: ${expr.text}`);
      }
      if (
        ts.isPropertyAccessExpression(expr) &&
        ts.isIdentifier(expr.expression) &&
        SIDE_EFFECT_CALLS.has(expr.expression.text)
      ) {
        reasons.push(`side-effect call: ${expr.expression.text}.${expr.name.text}`);
      }
    }
    if (ts.isNewExpression(node) && ts.isIdentifier(node.expression)) {
      if (node.expression.text === "XMLHttpRequest" || node.expression.text === "WebSocket") {
        reasons.push(`side-effect new: ${node.expression.text}`);
      }
    }
    if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.EqualsToken) {
      if (ts.isIdentifier(node.left) && !locals.has(node.left.text)) {
        reasons.push(`assignment to non-local: ${node.left.text}`);
      }
    }
    if (
      ts.isPropertyAccessExpression(node) &&
      ts.isIdentifier(node.expression) &&
      (node.expression.text === "Math" && node.name.text === "random")
    ) {
      reasons.push("non-deterministic Math.random");
    }
    if (
      ts.isPropertyAccessExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === "Date" &&
      node.name.text === "now"
    ) {
      reasons.push("non-deterministic Date.now");
    }
    ts.forEachChild(node, visit);
  };

  visit(body);
  void sourceFile;
  return { pure: reasons.length === 0, reasons };
}

export function paramNamesFromSignature(
  params: readonly ts.ParameterDeclaration[],
): Set<string> {
  const names = new Set<string>();
  for (const p of params) {
    if (ts.isIdentifier(p.name)) names.add(p.name.text);
    else if (ts.isObjectBindingPattern(p.name) || ts.isArrayBindingPattern(p.name)) {
      for (const el of p.name.elements) {
        if (ts.isBindingElement(el) && ts.isIdentifier(el.name)) {
          names.add(el.name.text);
        }
      }
    }
  }
  return names;
}
