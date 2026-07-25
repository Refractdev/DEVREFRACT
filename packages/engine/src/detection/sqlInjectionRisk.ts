import ts from "typescript";
import { lineOf, type ParsedFile } from "../parsing/index.js";
import type { RepositoryUnderstanding } from "../understanding/types.js";
import type { DetectorCandidate } from "../types.js";
import { assessSecurityPath } from "./securityContext.js";

const SQL_HEAD =
  /^\s*(SELECT|INSERT|UPDATE|DELETE|REPLACE|WITH)\b/i;

function looksLikeSql(text: string): boolean {
  return SQL_HEAD.test(text.trim());
}

function isSafeOrmTagged(node: ts.Node): boolean {
  // Prisma: prisma.$queryRaw`...` / $executeRaw`...` are parameterized
  // Unsafe variants: $queryRawUnsafe / $executeRawUnsafe
  if (!ts.isTaggedTemplateExpression(node)) return false;
  const tag = node.tag.getText();
  if (/\$(query|execute)RawUnsafe\b/.test(tag)) return false;
  if (/\$(query|execute)Raw\b/.test(tag)) return true;
  // knex.raw with bindings is harder; skip pure tagged sql` from known libs
  if (/\.sql\b/.test(tag) || tag === "sql") return true;
  return false;
}

function concatLooksSql(expr: ts.BinaryExpression): boolean {
  const text = expr.getText();
  return /\b(SELECT|INSERT|UPDATE|DELETE)\b/i.test(text);
}

function templateLooksSql(expr: ts.TemplateExpression): boolean {
  const head = expr.head.text;
  if (looksLikeSql(head)) return true;
  // also check full text
  return /\b(SELECT|INSERT|UPDATE|DELETE)\b/i.test(expr.getText());
}

/**
 * sql_injection_risk — string-built SQL with dynamic parts.
 * Skips ORM safe tagged templates and literal-only SQL.
 * Advise-first.
 */
export function detectSqlInjectionRisk(
  files: ParsedFile[],
  understanding?: RepositoryUnderstanding,
): DetectorCandidate[] {
  const out: DetectorCandidate[] = [];

  for (const { filePath, sourceFile } of files) {
    const ctx = assessSecurityPath(filePath, understanding);

    const visit = (node: ts.Node) => {
      // Skip safe ORM tagged templates entirely
      if (ts.isTaggedTemplateExpression(node) && isSafeOrmTagged(node)) {
        return; // do not descend into safe tag body for false positives
      }

      // Unsafe Prisma
      if (ts.isCallExpression(node)) {
        const callee = node.expression.getText();
        if (/\$(query|execute)RawUnsafe\b/.test(callee)) {
          const first = node.arguments[0];
          const dynamic =
            first &&
            !(
              ts.isStringLiteral(first) ||
              ts.isNoSubstitutionTemplateLiteral(first)
            );
          if (dynamic || !first) {
            const pos = node.getStart(sourceFile);
            const reason = `${callee} with dynamic SQL argument`;
            out.push({
              detectorId: "sqlInjectionRisk",
              filePath,
              startLine: lineOf(sourceFile, pos),
              endLine: lineOf(sourceFile, node.getEnd()),
              localKey: `sql:unsafe:${lineOf(sourceFile, pos)}`,
              details: {
                security: {
                  kind: "sql_injection_risk",
                  reason,
                  confidenceAdjust: ctx.confidenceAdjust + (ctx.isDataAccessLike ? 2 : 0),
                  evidenceSummary: reason,
                  contextNotes: ctx.notes,
                  pattern: "raw_unsafe",
                },
              },
            });
          }
        }
      }

      // Template with substitutions that look like SQL
      if (ts.isTemplateExpression(node) && templateLooksSql(node)) {
        // Parent may be tagged safe — already returned above for those
        if (
          node.parent &&
          ts.isTaggedTemplateExpression(node.parent) &&
          isSafeOrmTagged(node.parent)
        ) {
          ts.forEachChild(node, visit);
          return;
        }
        const pos = node.getStart(sourceFile);
        const reason =
          "SQL-like template string with interpolated expressions";
        out.push({
          detectorId: "sqlInjectionRisk",
          filePath,
          startLine: lineOf(sourceFile, pos),
          endLine: lineOf(sourceFile, node.getEnd()),
          localKey: `sql:tmpl:${lineOf(sourceFile, pos)}`,
          details: {
            security: {
              kind: "sql_injection_risk",
              reason,
              confidenceAdjust: ctx.confidenceAdjust + (ctx.isDataAccessLike ? 2 : 0),
              evidenceSummary: reason,
              contextNotes: ctx.notes,
              pattern: "template_interpolation",
            },
          },
        });
      }

      // String concat building SQL
      if (
        ts.isBinaryExpression(node) &&
        node.operatorToken.kind === ts.SyntaxKind.PlusToken &&
        concatLooksSql(node)
      ) {
        // Only flag if at least one side is non-literal
        const leftLit =
          ts.isStringLiteral(node.left) ||
          ts.isNoSubstitutionTemplateLiteral(node.left);
        const rightLit =
          ts.isStringLiteral(node.right) ||
          ts.isNoSubstitutionTemplateLiteral(node.right);
        if (leftLit && rightLit) {
          ts.forEachChild(node, visit);
          return;
        }
        // Prefer outermost concat — skip if parent is also + SQL concat
        if (
          node.parent &&
          ts.isBinaryExpression(node.parent) &&
          node.parent.operatorToken.kind === ts.SyntaxKind.PlusToken &&
          concatLooksSql(node.parent)
        ) {
          ts.forEachChild(node, visit);
          return;
        }

        const pos = node.getStart(sourceFile);
        const reason = "SQL query built via string concatenation with dynamic values";
        out.push({
          detectorId: "sqlInjectionRisk",
          filePath,
          startLine: lineOf(sourceFile, pos),
          endLine: lineOf(sourceFile, node.getEnd()),
          localKey: `sql:concat:${lineOf(sourceFile, pos)}`,
          details: {
            security: {
              kind: "sql_injection_risk",
              reason,
              confidenceAdjust: ctx.confidenceAdjust + (ctx.isDataAccessLike ? 2 : 0),
              evidenceSummary: reason,
              contextNotes: ctx.notes,
              pattern: "string_concat",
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
