import ts from "typescript";
import { lineOf, type ParsedFile } from "../parsing/index.js";
import {
  addBindingNames,
  addParameterNames,
  collectFreeRefs,
} from "../parsing/freeVars.js";
import type { DetectorCandidate } from "../types.js";

const EFFECT_HOOKS = new Set(["useEffect", "useLayoutEffect"]);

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
