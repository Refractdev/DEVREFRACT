import ts from "typescript";
import { lineOf, type ParsedFile } from "../parsing/index.js";
import type { RepositoryUnderstanding } from "../understanding/types.js";
import type { DetectorCandidate } from "../types.js";
import { assessSecurityPath } from "./securityContext.js";

const SECURITY_ID_NAME =
  /(?:token|secret|password|passwd|session|auth|uuid|nonce|otp|api[_-]?key|access[_-]?key|csrf|jwt|credential)/i;

const WEAK_HASH = /^(md5|sha1)$/i;

function enclosingBindingName(node: ts.Node): string | undefined {
  let cur: ts.Node | undefined = node;
  while (cur) {
    if (ts.isVariableDeclaration(cur) && ts.isIdentifier(cur.name)) {
      return cur.name.text;
    }
    if (ts.isPropertyAssignment(cur)) {
      if (ts.isIdentifier(cur.name)) return cur.name.text;
      if (ts.isStringLiteral(cur.name)) return cur.name.text;
    }
    if (
      ts.isBinaryExpression(cur) &&
      cur.operatorToken.kind === ts.SyntaxKind.EqualsToken &&
      ts.isIdentifier(cur.left)
    ) {
      return cur.left.text;
    }
    if (ts.isReturnStatement(cur)) {
      // look at function name
      let fn: ts.Node | undefined = cur.parent;
      while (fn) {
        if (ts.isFunctionDeclaration(fn) && fn.name) return fn.name.text;
        if (ts.isVariableDeclaration(fn) && ts.isIdentifier(fn.name)) {
          return fn.name.text;
        }
        fn = fn.parent;
      }
    }
    cur = cur.parent;
  }
  return undefined;
}

function isMathRandom(call: ts.CallExpression): boolean {
  const expr = call.expression;
  return (
    ts.isPropertyAccessExpression(expr) &&
    ts.isIdentifier(expr.expression) &&
    expr.expression.text === "Math" &&
    ts.isIdentifier(expr.name) &&
    expr.name.text === "random"
  );
}

function isCreateHashWeak(call: ts.CallExpression): string | undefined {
  const expr = call.expression;
  // crypto.createHash('md5') or require('crypto').createHash('sha1')
  let isCreateHash = false;
  if (ts.isPropertyAccessExpression(expr) && ts.isIdentifier(expr.name)) {
    isCreateHash = expr.name.text === "createHash";
  } else if (ts.isIdentifier(expr) && expr.text === "createHash") {
    isCreateHash = true;
  }
  if (!isCreateHash) return undefined;
  const first = call.arguments[0];
  if (
    first &&
    (ts.isStringLiteral(first) || ts.isNoSubstitutionTemplateLiteral(first)) &&
    WEAK_HASH.test(first.text)
  ) {
    return first.text.toLowerCase();
  }
  return undefined;
}

/**
 * weak_cryptography — Math.random for security identifiers, weak hashes.
 * Advise-only. Does not auto-rewrite Math.random → crypto.randomUUID
 * without proven identifier context (and even then Prefer Advise in Phase F).
 */
export function detectWeakCryptography(
  files: ParsedFile[],
  understanding?: RepositoryUnderstanding,
): DetectorCandidate[] {
  const out: DetectorCandidate[] = [];

  for (const { filePath, sourceFile } of files) {
    const ctx = assessSecurityPath(filePath, understanding);

    const visit = (node: ts.Node) => {
      if (ts.isCallExpression(node)) {
        if (isMathRandom(node)) {
          const binding = enclosingBindingName(node);
          // Only flag when binding/context looks security-sensitive
          if (binding && SECURITY_ID_NAME.test(binding)) {
            const pos = node.getStart(sourceFile);
            const reason = `Math.random() used to derive security-sensitive value "${binding}"`;
            out.push({
              detectorId: "weakCryptography",
              filePath,
              startLine: lineOf(sourceFile, pos),
              endLine: lineOf(sourceFile, node.getEnd()),
              localKey: `weak:math:${binding}:${lineOf(sourceFile, pos)}`,
              details: {
                security: {
                  kind: "weak_cryptography",
                  reason,
                  confidenceAdjust: ctx.confidenceAdjust,
                  evidenceSummary: reason,
                  contextNotes: [
                    ...ctx.notes,
                    "Automatic rewrite to crypto APIs refused — semantics not proven",
                  ],
                  pattern: "Math.random",
                  bindingName: binding,
                },
              },
            });
          }
        }

        const weak = isCreateHashWeak(node);
        if (weak) {
          const binding = enclosingBindingName(node);
          // Flag password/token hashing with md5/sha1; also bare createHash in auth paths
          const sensitive =
            (binding && SECURITY_ID_NAME.test(binding)) ||
            ctx.isConfigLike ||
            /password|auth|credential|hash/i.test(binding ?? "");
          if (sensitive || SECURITY_ID_NAME.test(filePath)) {
            const pos = node.getStart(sourceFile);
            const reason = `Weak hash algorithm "${weak}" used in security-sensitive context`;
            out.push({
              detectorId: "weakCryptography",
              filePath,
              startLine: lineOf(sourceFile, pos),
              endLine: lineOf(sourceFile, node.getEnd()),
              localKey: `weak:hash:${weak}:${lineOf(sourceFile, pos)}`,
              details: {
                security: {
                  kind: "weak_cryptography",
                  reason,
                  confidenceAdjust: ctx.confidenceAdjust,
                  evidenceSummary: reason,
                  contextNotes: ctx.notes,
                  pattern: `createHash(${weak})`,
                  bindingName: binding,
                },
              },
            });
          }
        }
      }
      ts.forEachChild(node, visit);
    };

    visit(sourceFile);
  }

  return out;
}
