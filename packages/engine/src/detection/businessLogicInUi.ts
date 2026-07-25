import ts from "typescript";
import { lineOf, type ParsedFile } from "../parsing/index.js";
import type { StructuralModel } from "../structural/index.js";
import type { DetectorCandidate } from "../types.js";

/**
 * Heuristic: component body with substantial arithmetic + branching = domain logic in UI.
 */
export function detectBusinessLogicInUi(
  files: ParsedFile[],
  structural: StructuralModel,
): DetectorCandidate[] {
  const out: DetectorCandidate[] = [];
  const components = new Set(
    structural.functions
      .filter((f) => f.kind === "component")
      .map((f) => `${f.filePath}::${f.name}`),
  );

  for (const { filePath, sourceFile } of files) {
    if (/\/(domain|services)\//i.test(filePath)) continue;

    const consider = (name: string, fn: ts.FunctionLikeDeclaration) => {
      if (!fn.body || !components.has(`${filePath}::${name}`)) return;
      let arith = 0;
      let branches = 0;

      const walk = (n: ts.Node) => {
        if (
          ts.isBinaryExpression(n) &&
          (n.operatorToken.kind === ts.SyntaxKind.AsteriskToken ||
            n.operatorToken.kind === ts.SyntaxKind.SlashToken ||
            n.operatorToken.kind === ts.SyntaxKind.PlusToken ||
            n.operatorToken.kind === ts.SyntaxKind.MinusToken ||
            n.operatorToken.kind === ts.SyntaxKind.PercentToken)
        ) {
          arith++;
        }
        if (
          ts.isIfStatement(n) ||
          ts.isConditionalExpression(n) ||
          ts.isSwitchStatement(n)
        ) {
          branches++;
        }
        ts.forEachChild(n, walk);
      };
      walk(fn.body);

      if (arith >= 4 && branches >= 2) {
        out.push({
          detectorId: "businessLogicInUi",
          filePath,
          startLine: lineOf(sourceFile, fn.getStart(sourceFile)),
          endLine: lineOf(sourceFile, fn.getEnd()),
          localKey: `${name}:arith${arith}:br${branches}`,
        });
      }
    };

    const visit = (node: ts.Node) => {
      if (ts.isFunctionDeclaration(node) && node.name) {
        consider(node.name.text, node);
      } else if (ts.isFunctionExpression(node) || ts.isArrowFunction(node)) {
        const parent = node.parent;
        if (ts.isVariableDeclaration(parent) && ts.isIdentifier(parent.name)) {
          consider(parent.name.text, node);
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(sourceFile);
  }

  return out;
}
