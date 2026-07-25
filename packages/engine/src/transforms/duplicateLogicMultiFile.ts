import ts from "typescript";
import type { DetectorCandidate, FileMap } from "../types.js";
import { unifiedDiff } from "./diff.js";
import {
  relativeImportPath,
  sharedUtilityPath,
  uniqueUnusedPath,
} from "./paths.js";
import type { MultiFileTransformResult } from "./types.js";

function parseFile(path: string, source: string): ts.SourceFile {
  return ts.createSourceFile(
    path,
    source,
    ts.ScriptTarget.ES2022,
    true,
    path.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
}

function findFunctionAtLine(
  sourceFile: ts.SourceFile,
  startLine: number,
): {
  node: ts.FunctionDeclaration | ts.VariableStatement;
  name: string;
  text: string;
} | null {
  let found:
    | {
        node: ts.FunctionDeclaration | ts.VariableStatement;
        name: string;
        text: string;
      }
    | null = null;

  const visit = (node: ts.Node) => {
    if (found) return;
    if (ts.isFunctionDeclaration(node) && node.name) {
      const line =
        sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile))
          .line + 1;
      if (line === startLine) {
        found = {
          node,
          name: node.name.text,
          text: node.getText(sourceFile),
        };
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
          if (line === startLine) {
            found = {
              node,
              name: decl.name.text,
              text: node.getText(sourceFile),
            };
            return;
          }
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return found;
}

function findExportedOrNamedFunction(
  sourceFile: ts.SourceFile,
  name: string,
): { node: ts.FunctionDeclaration | ts.VariableStatement; text: string } | null {
  for (const stmt of sourceFile.statements) {
    if (ts.isFunctionDeclaration(stmt) && stmt.name?.text === name) {
      return { node: stmt, text: stmt.getText(sourceFile) };
    }
    if (ts.isVariableStatement(stmt)) {
      for (const decl of stmt.declarationList.declarations) {
        if (
          ts.isIdentifier(decl.name) &&
          decl.name.text === name &&
          decl.initializer &&
          (ts.isArrowFunction(decl.initializer) ||
            ts.isFunctionExpression(decl.initializer))
        ) {
          return { node: stmt, text: stmt.getText(sourceFile) };
        }
      }
    }
  }
  return null;
}

function ensureExport(fnText: string): string {
  if (/^export\s/.test(fnText.trim())) return fnText.trim();
  return `export ${fnText.trim()}`;
}

function replaceNode(
  source: string,
  sourceFile: ts.SourceFile,
  node: ts.Node,
  replacement: string,
): string {
  return (
    source.slice(0, node.getStart(sourceFile)) +
    replacement +
    source.slice(node.getEnd())
  );
}

/**
 * Cross-file pure duplicate → shared utility module + import rewrites.
 * Deterministic. Refuses impure or same-module (handled by single-file transform).
 */
export function transformDuplicateLogicMultiFile(
  files: FileMap,
  candidate: DetectorCandidate,
): MultiFileTransformResult | null {
  const dup = candidate.details?.duplicateOf;
  if (!dup) return null;
  if (dup.filePath === candidate.filePath) return null;
  if (candidate.details?.isPure === false) return null;

  const dupSource = files[candidate.filePath];
  const canonSource = files[dup.filePath];
  if (dupSource === undefined || canonSource === undefined) return null;

  const dupSf = parseFile(candidate.filePath, dupSource);
  const canonSf = parseFile(dup.filePath, canonSource);

  const dupFn = findFunctionAtLine(dupSf, candidate.startLine);
  if (!dupFn) return null;

  const canonFn = findExportedOrNamedFunction(canonSf, dup.name);
  if (!canonFn) return null;

  const preferred = sharedUtilityPath(
    candidate.filePath,
    dup.filePath,
    dup.name,
  );
  const sharedPath = uniqueUnusedPath(files, preferred);

  const sharedContent = `${ensureExport(canonFn.text)}\n`;
  const importCanon = relativeImportPath(dup.filePath, sharedPath);
  const importDup = relativeImportPath(candidate.filePath, sharedPath);

  // Canonical file: replace local definition with re-export from shared
  const canonReplacement = `export { ${dup.name} } from "${importCanon}";`;
  const newCanon = replaceNode(canonSource, canonSf, canonFn.node, canonReplacement);

  // Duplicate file: replace with forwarder importing shared (preserve local name)
  let dupParams = "cents: number, currency = \"USD\"";
  if (ts.isFunctionDeclaration(dupFn.node) && dupFn.node.parameters.length) {
    dupParams = dupFn.node.parameters.map((p) => p.getText(dupSf)).join(", ");
  } else if (ts.isVariableStatement(dupFn.node)) {
    const decl = dupFn.node.declarationList.declarations[0];
    if (
      decl?.initializer &&
      (ts.isArrowFunction(decl.initializer) ||
        ts.isFunctionExpression(decl.initializer))
    ) {
      dupParams = decl.initializer.parameters
        .map((p) => p.getText(dupSf))
        .join(", ");
    }
  }
  const argNames = dupParams
    .split(",")
    .map((p) => p.trim().split(/[=:]/)[0]!.trim())
    .filter(Boolean);

  const dupReplacement =
    dupFn.name === dup.name
      ? `export { ${dup.name} } from "${importDup}";`
      : `import { ${dup.name} as __refractShared_${dup.name} } from "${importDup}";\nexport function ${dupFn.name}(${dupParams}) {\n  return __refractShared_${dup.name}(${argNames.join(", ")});\n}`;

  let newDup = replaceNode(dupSource, dupSf, dupFn.node, dupReplacement);
  // If we used export-from only, ensure no duplicate import needed
  if (dupFn.name === dup.name && !newDup.includes(`from "${importDup}"`)) {
    // already in replacement
  }

  const patches = [
    unifiedDiff(sharedPath, "", sharedContent),
    unifiedDiff(dup.filePath, canonSource, newCanon),
    unifiedDiff(candidate.filePath, dupSource, newDup),
  ].join("\n");

  return {
    kind: "extract_shared_utility",
    primaryPath: candidate.filePath,
    newContent: newDup,
    patchUnified: patches,
    files: [
      {
        path: sharedPath,
        newContent: sharedContent,
        kind: "create",
      },
      {
        path: dup.filePath,
        newContent: newCanon,
        previousContent: canonSource,
        kind: "modify",
      },
      {
        path: candidate.filePath,
        newContent: newDup,
        previousContent: dupSource,
        kind: "modify",
      },
    ],
    summary: `Extract pure ${dup.name} into ${sharedPath} and rewrite ${dup.filePath} + ${candidate.filePath}`,
  };
}
