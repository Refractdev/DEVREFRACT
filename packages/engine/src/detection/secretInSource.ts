import ts from "typescript";
import { lineOf, type ParsedFile } from "../parsing/index.js";
import type { RepositoryUnderstanding } from "../understanding/types.js";
import type { DetectorCandidate } from "../types.js";
import {
  assessSecurityPath,
  looksLikePlaceholder,
  roughEntropyScore,
} from "./securityContext.js";

const SECRET_NAME =
  /(?:api[_-]?key|apikey|access[_-]?key|secret[_-]?key|client[_-]?secret|auth[_-]?token|access[_-]?token|refresh[_-]?token|private[_-]?key|passwd|password|secret|token|bearer)/i;

const PEM_BEGIN = /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/;

const AWS_ACCESS_KEY = /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/;
const GITHUB_PAT = /\bgh[pousr]_[A-Za-z0-9_]{20,}\b/;
const STRIPE_KEY = /\bsk_(?:live|test)_[A-Za-z0-9]{16,}\b/;

function bindingName(node: ts.Node): string | undefined {
  if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name)) {
    return node.name.text;
  }
  if (ts.isPropertyAssignment(node)) {
    if (ts.isIdentifier(node.name)) return node.name.text;
    if (ts.isStringLiteral(node.name)) return node.name.text;
  }
  if (ts.isBinaryExpression(node) && ts.isIdentifier(node.left)) {
    return node.left.text;
  }
  return undefined;
}

function stringLiteralValue(node: ts.Expression): string | undefined {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
    return node.text;
  }
  return undefined;
}

function isEnvReference(expr: ts.Expression): boolean {
  const text = expr.getText();
  return (
    /process\.env/.test(text) ||
    /import\.meta\.env/.test(text) ||
    /Deno\.env/.test(text)
  );
}

function isHardcodedSecretValue(value: string, nameHint?: string): boolean {
  if (looksLikePlaceholder(value)) return false;
  if (value.length < 8) return false;

  if (PEM_BEGIN.test(value)) return true;
  if (AWS_ACCESS_KEY.test(value)) return true;
  if (GITHUB_PAT.test(value)) return true;
  if (STRIPE_KEY.test(value)) return true;

  const nameLooksSecret = nameHint ? SECRET_NAME.test(nameHint) : false;
  const entropy = roughEntropyScore(value);

  // Require secret-like binding OR very strong pattern + high entropy
  if (nameLooksSecret && entropy >= 40 && value.length >= 12) return true;
  if (nameLooksSecret && value.length >= 16 && /[A-Za-z0-9]/.test(value)) {
    return true;
  }
  // Known provider prefixes without needing a name
  if (
    /^(sk_live_|sk_test_|rk_live_|rk_test_|AIza)/.test(value) &&
    value.length >= 20
  ) {
    return true;
  }
  return false;
}

function evidenceFor(value: string, nameHint?: string): string {
  if (PEM_BEGIN.test(value)) return "PEM private key block in source";
  if (AWS_ACCESS_KEY.test(value)) return "AWS access key id pattern";
  if (GITHUB_PAT.test(value)) return "GitHub token prefix pattern";
  if (STRIPE_KEY.test(value)) return "Stripe secret key prefix pattern";
  if (nameHint && SECRET_NAME.test(nameHint)) {
    return `Literal assigned to secret-like name "${nameHint}"`;
  }
  return "High-entropy literal matching secret pattern";
}

/**
 * secret_in_source — hardcoded credentials / API keys / private keys.
 * Advise-only. Never auto-rotate or delete secrets.
 * Skips env references, placeholders, and (usually) weak test fixtures.
 */
export function detectSecretInSource(
  files: ParsedFile[],
  understanding?: RepositoryUnderstanding,
): DetectorCandidate[] {
  const out: DetectorCandidate[] = [];

  for (const { filePath, sourceFile } of files) {
    const ctx = assessSecurityPath(filePath, understanding);

    // Test fixtures with weak placeholders already filtered; skip PEM-less
    // low-signal paths entirely when clearly fixtures and no provider patterns.
    const visit = (node: ts.Node) => {
      let lit: string | undefined;
      let name: string | undefined;
      let target: ts.Node | undefined;

      if (ts.isVariableDeclaration(node) && node.initializer) {
        if (isEnvReference(node.initializer)) {
          ts.forEachChild(node, visit);
          return;
        }
        lit = stringLiteralValue(node.initializer);
        name = bindingName(node);
        target = node.initializer;
      } else if (ts.isPropertyAssignment(node)) {
        if (isEnvReference(node.initializer)) {
          ts.forEachChild(node, visit);
          return;
        }
        lit = stringLiteralValue(node.initializer);
        name = bindingName(node);
        target = node.initializer;
      } else if (
        ts.isBinaryExpression(node) &&
        node.operatorToken.kind === ts.SyntaxKind.EqualsToken
      ) {
        if (isEnvReference(node.right)) {
          ts.forEachChild(node, visit);
          return;
        }
        lit = stringLiteralValue(node.right);
        name = bindingName(node);
        target = node.right;
      }

      if (lit !== undefined && target && isHardcodedSecretValue(lit, name)) {
        // In pure test fixtures, only keep strong provider patterns
        if (
          ctx.isTestOrFixture &&
          !PEM_BEGIN.test(lit) &&
          !AWS_ACCESS_KEY.test(lit) &&
          !GITHUB_PAT.test(lit) &&
          !STRIPE_KEY.test(lit)
        ) {
          ts.forEachChild(node, visit);
          return;
        }

        const pos = target.getStart(sourceFile);
        const reason = evidenceFor(lit, name);
        out.push({
          detectorId: "secretInSource",
          filePath,
          startLine: lineOf(sourceFile, pos),
          endLine: lineOf(sourceFile, target.getEnd()),
          localKey: `secret:${name ?? "lit"}:${lineOf(sourceFile, pos)}`,
          details: {
            security: {
              kind: "secret_in_source",
              reason,
              confidenceAdjust: ctx.confidenceAdjust,
              evidenceSummary: reason,
              contextNotes: ctx.notes,
              bindingName: name,
            },
          },
        });
      }

      ts.forEachChild(node, visit);
    };

    visit(sourceFile);
  }

  return out;
}
