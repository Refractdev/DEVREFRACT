import ts from "typescript";

export function isEffectCallee(expr: ts.Expression): boolean {
  if (ts.isIdentifier(expr)) {
    return expr.text === "useEffect" || expr.text === "useLayoutEffect";
  }
  if (
    ts.isPropertyAccessExpression(expr) &&
    ts.isIdentifier(expr.expression) &&
    expr.expression.text === "React" &&
    ts.isIdentifier(expr.name) &&
    (expr.name.text === "useEffect" || expr.name.text === "useLayoutEffect")
  ) {
    return true;
  }
  return false;
}

export function findEnclosingEffect(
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

export function findCleanupReturn(
  body: ts.Block,
  sourceFile: ts.SourceFile,
): ts.ReturnStatement | undefined {
  for (const stmt of body.statements) {
    if (!ts.isReturnStatement(stmt) || !stmt.expression) continue;
    const expr = stmt.expression;
    if (ts.isArrowFunction(expr) || ts.isFunctionExpression(expr)) {
      if (expr.parameters.length === 0) return stmt;
    }
    const text = stmt.getText(sourceFile);
    if (/\breturn\s+function\s*\(/.test(text) || /\breturn\s*\(\s*\)\s*=>/.test(text)) {
      return stmt;
    }
  }
  return undefined;
}
