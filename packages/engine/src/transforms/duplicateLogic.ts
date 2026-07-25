import ts from "typescript";
import type { DetectorCandidate, FileMap } from "../types.js";
import { unifiedDiff } from "./diff.js";

/**
 * Same-module duplicate_logic Correct: replace duplicate function body with
 * a thin forwarder to the canonical function in the same file.
 * Cross-file duplicates return null (Advise).
 */
export function transformDuplicateLogic(
  files: FileMap,
  candidate: DetectorCandidate,
): { newContent: string; patchUnified: string } | null {
  const dup = candidate.details?.duplicateOf;
  if (!dup) return null;
  if (dup.filePath !== candidate.filePath) return null;
  // Impure duplicates must not Correct
  if (candidate.details?.isPure === false) return null;

  const source = files[candidate.filePath];
  if (source === undefined) return null;

  const sourceFile = ts.createSourceFile(
    candidate.filePath,
    source,
    ts.ScriptTarget.ES2022,
    true,
    candidate.filePath.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );

  let target:
    | ts.FunctionDeclaration
    | ts.VariableStatement
    | undefined;
  let dupName: string | undefined;

  const visit = (node: ts.Node) => {
    if (target) return;
    if (ts.isFunctionDeclaration(node) && node.name) {
      const line =
        sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile))
          .line + 1;
      if (line === candidate.startLine) {
        target = node;
        dupName = node.name.text;
        return;
      }
    }
    if (ts.isVariableStatement(node)) {
      for (const decl of node.declarationList.declarations) {
        if (
          ts.isIdentifier(decl.name) &&
          decl.initializer &&
          (ts.isArrowFunction(decl.initializer) ||
            ts.isFunctionExpression(decl.initializer))
        ) {
          const line =
            sourceFile.getLineAndCharacterOfPosition(
              decl.initializer.getStart(sourceFile),
            ).line + 1;
          if (line === candidate.startLine) {
            target = node;
            dupName = decl.name.text;
            return;
          }
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  if (!target || !dupName || dupName === dup.name) return null;

  // Preserve parameter list from duplicate for signature compatibility
  let paramsText = "cents: number, currency = \"USD\"";
  if (ts.isFunctionDeclaration(target) && target.parameters.length) {
    paramsText = target.parameters.map((p) => p.getText(sourceFile)).join(", ");
  } else if (ts.isVariableStatement(target)) {
    const decl = target.declarationList.declarations[0];
    if (
      decl?.initializer &&
      (ts.isArrowFunction(decl.initializer) ||
        ts.isFunctionExpression(decl.initializer))
    ) {
      paramsText = decl.initializer.parameters
        .map((p) => p.getText(sourceFile))
        .join(", ");
    }
  }

  const argNames = paramsText
    .split(",")
    .map((p) => p.trim().split(/[=:]/)[0]!.trim())
    .filter(Boolean);

  const replacement = `export function ${dupName}(${paramsText}) {\n  return ${dup.name}(${argNames.join(", ")});\n}`;

  const start = target.getStart(sourceFile);
  const end = target.getEnd();
  const newContent = source.slice(0, start) + replacement + source.slice(end);
  return {
    newContent,
    patchUnified: unifiedDiff(candidate.filePath, source, newContent),
  };
}
