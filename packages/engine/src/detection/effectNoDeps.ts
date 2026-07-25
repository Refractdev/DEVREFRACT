import ts from "typescript";
import { lineOf, type ParsedFile } from "../parsing/index.js";
import type { DetectorCandidate } from "../types.js";

const EFFECT_HOOKS = new Set(["useEffect", "useLayoutEffect"]);

const BUILTINS = new Set([
  "undefined",
  "null",
  "true",
  "false",
  "NaN",
  "Infinity",
  "console",
  "window",
  "document",
  "Math",
  "JSON",
  "Object",
  "Array",
  "String",
  "Number",
  "Boolean",
  "Error",
  "Promise",
  "Set",
  "Map",
  "Date",
  "RegExp",
  "parseInt",
  "parseFloat",
  "isNaN",
  "setTimeout",
  "clearTimeout",
  "setInterval",
  "clearInterval",
  "fetch",
  "AbortController",
  "URL",
  "URLSearchParams",
  "React",
]);

/** React setState setters and similar — not required in dep arrays for our Signature. */
function isIgnoredReactiveName(name: string): boolean {
  return /^set[A-Z]/.test(name) || name === "dispatch";
}

function addBindingNames(name: ts.BindingName, into: Set<string>): void {
  if (ts.isIdentifier(name)) {
    into.add(name.text);
  } else if (ts.isObjectBindingPattern(name) || ts.isArrayBindingPattern(name)) {
    for (const el of name.elements) {
      if (ts.isBindingElement(el)) {
        addBindingNames(el.name, into);
      }
    }
  }
}

function addParameterNames(
  params: readonly ts.ParameterDeclaration[],
  into: Set<string>,
): void {
  for (const p of params) {
    addBindingNames(p.name, into);
  }
}

/** Skip TypeScript type-space nodes so type property names are never free refs. */
function isTypeOnlyNode(node: ts.Node): boolean {
  return (
    ts.isTypeNode(node) ||
    ts.isTypeElement(node) ||
    ts.isTypeParameterDeclaration(node) ||
    ts.isTypeAliasDeclaration(node) ||
    ts.isInterfaceDeclaration(node)
  );
}

/**
 * Collect free identifiers in an effect callback that likely need dependency listing.
 * Tracks nested scopes (params + locals) so `.then((data) => …)` does not false-positive.
 * Never walks type assertions / type literals (trust: no `name` from `as { name?: string }`).
 */
function collectFreeRefs(body: ts.ConciseBody, rootIgnore: Set<string>): Set<string> {
  const refs = new Set<string>();

  type Scope = Set<string>;
  const scopes: Scope[] = [new Set(rootIgnore)];

  const isIgnored = (name: string): boolean => {
    if (BUILTINS.has(name) || isIgnoredReactiveName(name)) return true;
    for (let i = scopes.length - 1; i >= 0; i--) {
      if (scopes[i]!.has(name)) return true;
    }
    return false;
  };

  const visit = (node: ts.Node): void => {
    if (isTypeOnlyNode(node)) return;

    // as / assertion / satisfies — walk expression only, never the type
    if (ts.isAsExpression(node) || ts.isTypeAssertionExpression(node)) {
      visit(node.expression);
      return;
    }
    if (ts.isSatisfiesExpression(node)) {
      visit(node.expression);
      return;
    }
    if (ts.isNonNullExpression(node)) {
      visit(node.expression);
      return;
    }

    if (
      ts.isFunctionDeclaration(node) ||
      ts.isFunctionExpression(node) ||
      ts.isArrowFunction(node)
    ) {
      const childScope = new Set<string>();
      addParameterNames(node.parameters, childScope);
      if (ts.isFunctionDeclaration(node) && node.name) {
        childScope.add(node.name.text);
      }
      scopes.push(childScope);
      if (node.body) visit(node.body);
      scopes.pop();
      return;
    }

    if (ts.isVariableDeclaration(node)) {
      addBindingNames(node.name, scopes[scopes.length - 1]!);
      if (node.initializer) visit(node.initializer);
      // do not visit type annotation
      return;
    }

    if (ts.isPropertyAccessExpression(node)) {
      visit(node.expression);
      return;
    }

    if (ts.isPropertyAssignment(node)) {
      visit(node.initializer);
      return;
    }

    if (ts.isShorthandPropertyAssignment(node)) {
      if (!isIgnored(node.name.text)) refs.add(node.name.text);
      return;
    }

    if (ts.isIdentifier(node)) {
      const parent = node.parent;
      if (
        (ts.isVariableDeclaration(parent) && parent.name === node) ||
        (ts.isParameter(parent) && parent.name === node) ||
        (ts.isFunctionDeclaration(parent) && parent.name === node) ||
        (ts.isBindingElement(parent) && parent.name === node)
      ) {
        return;
      }
      if (!isIgnored(node.text)) {
        refs.add(node.text);
      }
      return;
    }

    ts.forEachChild(node, visit);
  };

  visit(body);
  return refs;
}

/**
 * Value-space bindings visible at `pos` (enclosing functions + block vars declared before pos).
 * Used to drop free refs that are not real runtime dependencies.
 */
export function collectValueBindingsAt(
  sourceFile: ts.SourceFile,
  pos: number,
): Set<string> {
  const bindings = new Set<string>();

  const visit = (node: ts.Node): void => {
    if (pos < node.getStart(sourceFile) || pos > node.getEnd()) return;

    if (
      ts.isFunctionDeclaration(node) ||
      ts.isFunctionExpression(node) ||
      ts.isArrowFunction(node) ||
      ts.isMethodDeclaration(node)
    ) {
      addParameterNames(node.parameters, bindings);
      if (ts.isFunctionDeclaration(node) && node.name) {
        bindings.add(node.name.text);
      }
    }

    if (ts.isVariableDeclarationList(node)) {
      for (const decl of node.declarations) {
        if (decl.getStart(sourceFile) < pos) {
          addBindingNames(decl.name, bindings);
        }
      }
    }

    // Destructuring from props in function params already covered; also catch
    // const Foo = ({ userId }: Props) => ...
    if (ts.isParameter(node) && node.getStart(sourceFile) < pos) {
      addBindingNames(node.name, bindings);
    }

    ts.forEachChild(node, visit);
  };

  visit(sourceFile);
  return bindings;
}

/**
 * Filter candidate deps to identifiers that resolve in value scope at the effect call.
 */
export function filterResolvableDeps(
  sourceFile: ts.SourceFile,
  effectCallPos: number,
  candidates: string[],
): string[] {
  const bindings = collectValueBindingsAt(sourceFile, effectCallPos);
  return candidates.filter((name) => bindings.has(name));
}

function depArrayNames(deps: ts.Expression | undefined): Set<string> | null {
  if (!deps) return null;
  if (!ts.isArrayLiteralExpression(deps)) return new Set();
  const names = new Set<string>();
  for (const el of deps.elements) {
    if (ts.isIdentifier(el)) {
      names.add(el.text);
    } else if (ts.isPropertyAccessExpression(el)) {
      let cur: ts.Expression = el;
      while (ts.isPropertyAccessExpression(cur)) {
        cur = cur.expression;
      }
      if (ts.isIdentifier(cur)) names.add(cur.text);
    }
  }
  return names;
}

function isEffectCallee(expr: ts.Expression): string | undefined {
  if (ts.isIdentifier(expr) && EFFECT_HOOKS.has(expr.text)) {
    return expr.text;
  }
  if (
    ts.isPropertyAccessExpression(expr) &&
    ts.isIdentifier(expr.name) &&
    EFFECT_HOOKS.has(expr.name.text)
  ) {
    return expr.name.text;
  }
  return undefined;
}

/**
 * Internal detector: effect dependency gaps (AI-debt structural pattern).
 */
export function detectEffectNoDeps(files: ParsedFile[]): DetectorCandidate[] {
  const out: DetectorCandidate[] = [];

  for (const { filePath, sourceFile } of files) {
    const visit = (node: ts.Node) => {
      if (ts.isCallExpression(node)) {
        const hookName = isEffectCallee(node.expression);
        if (hookName && node.arguments.length >= 1) {
          const callback = node.arguments[0]!;
          const depsArg = node.arguments[1];

          if (
            ts.isArrowFunction(callback) ||
            ts.isFunctionExpression(callback)
          ) {
            const rootIgnore = new Set<string>([hookName]);
            addParameterNames(callback.parameters, rootIgnore);
            const refs = collectFreeRefs(callback.body, rootIgnore);
            const callPos = node.getStart(sourceFile);
            const resolvable = filterResolvableDeps(
              sourceFile,
              callPos,
              [...refs],
            );
            const deps = depArrayNames(depsArg);

            const missingDeps: string[] = [];
            if (deps === null) {
              missingDeps.push(...resolvable.sort());
            } else {
              for (const ref of resolvable.sort()) {
                if (!deps.has(ref)) missingDeps.push(ref);
              }
            }

            if (missingDeps.length > 0) {
              out.push({
                detectorId: "effectNoDeps",
                filePath,
                startLine: lineOf(sourceFile, callPos),
                endLine: lineOf(sourceFile, node.getEnd()),
                localKey: hookName,
                details: { missingDeps },
              });
            }
          }
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(sourceFile);
  }

  return out;
}
