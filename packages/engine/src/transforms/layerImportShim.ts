import ts from "typescript";
import type { DetectorCandidate, FileMap } from "../types.js";
import { unifiedDiff } from "./diff.js";
import { createTsSourceFile } from "./ast/source.js";
import { relativeImportPath, uniqueUnusedPath } from "./paths.js";
import type { MultiFileTransformResult } from "./types.js";

function namedImportsFromModule(
  source: string,
  filePath: string,
  modulePath: string,
): string[] {
  const sf = createTsSourceFile(filePath, source);
  const want = relativeImportPath(filePath, modulePath).replace(
    /\.(tsx?|jsx?)$/,
    "",
  );
  const names: string[] = [];
  for (const stmt of sf.statements) {
    if (!ts.isImportDeclaration(stmt) || !stmt.importClause) continue;
    if (!ts.isStringLiteral(stmt.moduleSpecifier)) continue;
    const spec = stmt.moduleSpecifier.text.replace(/\.(tsx?|jsx?)$/, "");
    const normWant = want.replace(/^\.\//, "");
    if (spec !== want && spec !== normWant && !spec.endsWith(normWant)) {
      // Also match by resolving equality loosely
      const esc = want.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      if (!new RegExp(esc).test(spec) && spec !== modulePath) continue;
    }
    if (
      stmt.importClause.namedBindings &&
      ts.isNamedImports(stmt.importClause.namedBindings)
    ) {
      for (const el of stmt.importClause.namedBindings.elements) {
        names.push(el.name.text);
      }
    }
  }
  return [...new Set(names)].sort();
}

/**
 * Layer violation Correct:
 * 1) Prefer rewrite import onto an existing services/domain module
 * 2) Else create a thin re-export facade under services/ (no invented business logic)
 */
export function transformLayerImportShim(
  files: FileMap,
  candidate: DetectorCandidate,
): MultiFileTransformResult | { newContent: string; patchUnified: string } | null {
  const match = candidate.localKey.match(/^import:(.+)$/);
  if (!match) return null;
  const badTarget = match[1]!;

  const source = files[candidate.filePath];
  if (source === undefined) return null;
  if (files[badTarget] === undefined && !Object.keys(files).some((p) => p.startsWith(badTarget))) {
    // badTarget may be graph path without extension
  }

  const dir = candidate.filePath
    .replace(/\\/g, "/")
    .split("/")
    .slice(0, -1)
    .join("/");

  const alternatives = Object.keys(files)
    .filter(
      (p) =>
        p !== badTarget &&
        (p.includes("/services/") || p.includes("/domain/")) &&
        (p.startsWith(dir) ||
          dir.startsWith(p.split("/").slice(0, -1).join("/"))),
    )
    .sort((a, b) => {
      const aApi = a.endsWith("Api.ts") || a.endsWith("Api.tsx") ? 0 : 1;
      const bApi = b.endsWith("Api.ts") || b.endsWith("Api.tsx") ? 0 : 1;
      return aApi - bApi || a.localeCompare(b);
    });

  if (alternatives[0]) {
    const replacement = alternatives[0];
    const oldSpec = relativeImportPath(candidate.filePath, badTarget);
    const newSpec = relativeImportPath(candidate.filePath, replacement);
    const esc = oldSpec.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(
      `(from\\s+)(["'])${esc}(?:\\.(?:ts|tsx|js|jsx))?\\2`,
      "g",
    );
    const next = source.replace(re, `$1$2${newSpec}$2`);
    if (next === source) return null;
    return {
      newContent: next,
      patchUnified: unifiedDiff(candidate.filePath, source, next),
    };
  }

  // Create facade: services/{Stem}Boundary.ts re-exporting named imports from API
  const resolvedBad =
    Object.keys(files).find(
      (p) =>
        p === badTarget ||
        p === `${badTarget}.ts` ||
        p === `${badTarget}.tsx` ||
        p.endsWith(`/${badTarget}`) ||
        p.endsWith(`/${badTarget}.ts`),
    ) ?? badTarget;

  const names = namedImportsFromModule(source, candidate.filePath, resolvedBad);
  if (names.length === 0) {
    // Try matching import specifier textually from graph key
    const sf = createTsSourceFile(candidate.filePath, source);
    for (const stmt of sf.statements) {
      if (
        ts.isImportDeclaration(stmt) &&
        stmt.importClause?.namedBindings &&
        ts.isNamedImports(stmt.importClause.namedBindings) &&
        ts.isStringLiteral(stmt.moduleSpecifier)
      ) {
        const spec = stmt.moduleSpecifier.text;
        if (
          spec.includes("api/") ||
          resolvedBad.includes(spec.replace(/^\.\.\//, "").replace(/^\.\//, ""))
        ) {
          for (const el of stmt.importClause.namedBindings.elements) {
            names.push(el.name.text);
          }
        }
      }
    }
  }
  const uniqueNames = [...new Set(names)].sort();
  if (uniqueNames.length === 0) return null;

  const stem =
    candidate.filePath
      .split("/")
      .pop()
      ?.replace(/\.(tsx?|jsx?)$/, "") ?? "Module";
  const preferred = `${dir}/services/${stem}Boundary.ts`;
  const facadePath = uniqueUnusedPath(files, preferred);
  const reexportFrom = relativeImportPath(facadePath, resolvedBad);
  const facadeContent = `/** Extracted by Refract — UI/API boundary facade */
export { ${uniqueNames.join(", ")} } from "${reexportFrom}";
`;

  const oldSpec = relativeImportPath(candidate.filePath, resolvedBad);
  const newSpec = relativeImportPath(candidate.filePath, facadePath);
  const esc = oldSpec.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(
    `(from\\s+)(["'])${esc}(?:\\.(?:ts|tsx|js|jsx))?\\2`,
    "g",
  );
  let next = source.replace(re, `$1$2${newSpec}$2`);
  if (next === source) {
    // Fallback: rewrite any import that ends with /api/client
    next = source.replace(
      /(from\s+)(["'])([^"']*api\/client)\2/g,
      `$1$2${newSpec}$2`,
    );
  }
  if (next === source) return null;

  const patches = [
    unifiedDiff(facadePath, "", facadeContent),
    unifiedDiff(candidate.filePath, source, next),
  ].join("\n");

  return {
    kind: "multi_file_correct",
    primaryPath: candidate.filePath,
    newContent: next,
    patchUnified: patches,
    files: [
      { path: facadePath, newContent: facadeContent, kind: "create" },
      {
        path: candidate.filePath,
        newContent: next,
        previousContent: source,
        kind: "modify",
      },
    ],
    summary: `Create ${facadePath} facade and rewrite UI import off ${resolvedBad}`,
  };
}
