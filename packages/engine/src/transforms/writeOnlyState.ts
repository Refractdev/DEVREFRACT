import ts from "typescript";
import type { FileMap } from "../types.js";
import { unifiedDiff } from "./diff.js";

export type WriteOnlyTarget = {
  startLine: number;
  stateName: string;
  setterName: string;
};

export function ensureUseRefImport(source: string): string {
  const re = /import\s*\{([^}]*)\}\s*from\s*["']react["']\s*;?/;
  const m = source.match(re);
  if (m) {
    if (!/\buseRef\b/.test(m[1]!)) {
      const names = m[1]!
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      names.push("useRef");
      return source.replace(re, `import { ${names.join(", ")} } from "react";`);
    }
    return source;
  }
  return `import { useRef } from "react";\n` + source;
}

/**
 * Rewrite write-only useState → useRef + ref.current = for simple setter calls.
 */
export function applyWriteOnlyStateRewrite(
  filePath: string,
  source: string,
  targets: WriteOnlyTarget[],
): { newContent: string; patchUnified: string } | null {
  if (!targets.length) return null;

  const sourceFile = ts.createSourceFile(
    filePath,
    source,
    ts.ScriptTarget.ES2022,
    true,
    filePath.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );

  type Edit = { start: number; end: number; text: string };
  const edits: Edit[] = [];

  for (const wo of targets) {
    let declStart = -1;
    let declEnd = -1;
    let initText = "undefined";

    const visit = (node: ts.Node) => {
      if (declStart >= 0) return;
      if (ts.isVariableStatement(node)) {
        const line =
          sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile))
            .line + 1;
        if (line === wo.startLine) {
          declStart = node.getStart(sourceFile);
          declEnd = node.getEnd() + (source[node.getEnd()] === "\n" ? 1 : 0);
          const decl = node.declarationList.declarations[0];
          if (
            decl?.initializer &&
            ts.isCallExpression(decl.initializer) &&
            decl.initializer.arguments[0]
          ) {
            initText = decl.initializer.arguments[0].getText(sourceFile);
          }
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(sourceFile);
    if (declStart < 0) continue;

    const refName = `${wo.stateName}Ref`;
    const findSetters = (node: ts.Node) => {
      if (
        ts.isCallExpression(node) &&
        ts.isIdentifier(node.expression) &&
        node.expression.text === wo.setterName
      ) {
        if (node.arguments.length === 1) {
          const arg = node.arguments[0]!;
          if (ts.isArrowFunction(arg) || ts.isFunctionExpression(arg)) {
            // Functional updater: setX(prev => expr) without reading prev
            const body = arg.body;
            if (body) {
              let readsPrev = false;
              const params = arg.parameters[0];
              const prevName =
                params && ts.isIdentifier(params.name)
                  ? params.name.text
                  : undefined;
              if (prevName) {
                const walk = (n: ts.Node) => {
                  if (ts.isIdentifier(n) && n.text === prevName) readsPrev = true;
                  ts.forEachChild(n, walk);
                };
                walk(body);
              }
              if (!readsPrev) {
                const expr = ts.isBlock(body)
                  ? body.statements
                      .map((s) => s.getText(sourceFile))
                      .join(" ")
                  : body.getText(sourceFile);
                edits.push({
                  start: node.getStart(sourceFile),
                  end: node.getEnd(),
                  text: `${refName}.current = ${expr}`,
                });
              }
            }
          } else {
            edits.push({
              start: node.getStart(sourceFile),
              end: node.getEnd(),
              text: `${refName}.current = ${arg.getText(sourceFile)}`,
            });
          }
        }
      }
      ts.forEachChild(node, findSetters);
    };
    findSetters(sourceFile);

    edits.push({
      start: declStart,
      end: declEnd,
      text: `const ${refName} = useRef(${initText});\n`,
    });
  }

  if (edits.length === 0) return null;

  edits.sort((a, b) => b.start - a.start);
  let next = source;
  for (const e of edits) {
    next = next.slice(0, e.start) + e.text + next.slice(e.end);
  }
  next = ensureUseRefImport(next);

  for (const wo of targets) {
    if (new RegExp(`\\b${wo.setterName}\\b`).test(next)) return null;
  }

  if (next === source) return null;
  return {
    newContent: next,
    patchUnified: unifiedDiff(filePath, source, next),
  };
}

export function rewriteWriteOnlyFromCandidate(
  files: FileMap,
  filePath: string,
  startLine: number,
  stateName: string,
  setterName: string,
): { newContent: string; patchUnified: string } | null {
  const source = files[filePath];
  if (source === undefined) return null;
  return applyWriteOnlyStateRewrite(filePath, source, [
    { startLine, stateName, setterName },
  ]);
}
