/** Dynamic code execution */
export function runExpr(expr: string): unknown {
  return eval(expr);
}

export function makeFn(body: string): Function {
  return new Function("x", body);
}
