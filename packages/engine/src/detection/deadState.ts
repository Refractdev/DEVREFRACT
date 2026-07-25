import ts from "typescript";
import { lineOf, type ParsedFile } from "../parsing/index.js";
import type { DetectorCandidate } from "../types.js";

/**
 * Dead useState: state value identifier never read outside the declaration.
 * Correct when setter is also unused (transform removes the line).
 */
export function detectDeadState(files: ParsedFile[]): DetectorCandidate[] {
  const out: DetectorCandidate[] = [];

  for (const { filePath, sourceFile } of files) {
    const visit = (node: ts.Node) => {
      if (ts.isVariableDeclaration(node) && ts.isArrayBindingPattern(node.name)) {
        const init = node.initializer;
        if (
          init &&
          ts.isCallExpression(init) &&
          ((ts.isIdentifier(init.expression) &&
            init.expression.text === "useState") ||
            (ts.isPropertyAccessExpression(init.expression) &&
              init.expression.name.text === "useState"))
        ) {
          const els = node.name.elements;
          if (
            els.length >= 2 &&
            ts.isBindingElement(els[0]!) &&
            ts.isIdentifier(els[0]!.name) &&
            ts.isBindingElement(els[1]!) &&
            ts.isIdentifier(els[1]!.name)
          ) {
            const stateName = els[0]!.name.text;
            const setterName = els[1]!.name.text;
            let stateReads = 0;
            let setterReads = 0;

            const isVoidOnly = (id: ts.Identifier): boolean => {
              const p = id.parent;
              return (
                ts.isVoidExpression(p) &&
                ts.isExpressionStatement(p.parent)
              );
            };

            const walk = (n: ts.Node) => {
              if (n === node || n === node.name) {
                // Skip the declaration binding names themselves
                if (n === node) {
                  if (node.initializer) walk(node.initializer);
                }
                return;
              }
              if (ts.isIdentifier(n)) {
                if (n.text === stateName && !isVoidOnly(n)) stateReads++;
                if (n.text === setterName) setterReads++;
              }
              ts.forEachChild(n, walk);
            };
            walk(sourceFile);

            if (stateReads === 0) {
              out.push({
                detectorId: "deadState",
                filePath,
                startLine: lineOf(sourceFile, node.getStart(sourceFile)),
                endLine: lineOf(sourceFile, node.getEnd()),
                localKey: `${stateName}:${setterName}`,
                details: {
                  deadState: {
                    stateName,
                    setterName,
                    setterUnused: setterReads === 0,
                  },
                },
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
