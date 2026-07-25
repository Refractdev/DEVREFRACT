import ts from "typescript";
import { lineOf, type ParsedFile } from "../parsing/index.js";
import type { DetectorCandidate } from "../types.js";

/**
 * App/root shell exports without ErrorBoundary usage in the same file.
 */
export function detectMissingErrorBoundary(
  files: ParsedFile[],
): DetectorCandidate[] {
  const out: DetectorCandidate[] = [];

  for (const { filePath, sourceFile } of files) {
    const base = filePath.split("/").pop()?.toLowerCase() ?? "";
    if (base !== "app.tsx" && base !== "app.jsx" && base !== "app.ts") {
      continue;
    }

    let hasBoundary = false;
    let appStart = 0;
    let appEnd = 0;
    let foundApp = false;

    const visit = (node: ts.Node) => {
      if (ts.isIdentifier(node) && /ErrorBoundary/i.test(node.text)) {
        hasBoundary = true;
      }
      if (ts.isFunctionDeclaration(node) && node.name?.text === "App") {
        foundApp = true;
        appStart = node.getStart(sourceFile);
        appEnd = node.getEnd();
      }
      if (
        (ts.isFunctionExpression(node) || ts.isArrowFunction(node)) &&
        ts.isVariableDeclaration(node.parent) &&
        ts.isIdentifier(node.parent.name) &&
        node.parent.name.text === "App"
      ) {
        foundApp = true;
        appStart = node.getStart(sourceFile);
        appEnd = node.getEnd();
      }
      ts.forEachChild(node, visit);
    };
    visit(sourceFile);

    if (foundApp && !hasBoundary) {
      out.push({
        detectorId: "missingErrorBoundary",
        filePath,
        startLine: lineOf(sourceFile, appStart),
        endLine: lineOf(sourceFile, appEnd),
        localKey: "App",
      });
    }
  }

  return out;
}
