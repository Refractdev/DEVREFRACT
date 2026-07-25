import ts from "typescript";
import type { ParsedFile } from "../parsing/index.js";
import type { StructuralModel } from "../structural/index.js";
import {
  buildCodeGraph,
  type CodeGraph,
  type GraphEdge,
} from "../graph/index.js";
import type {
  ModuleExport,
  SymbolImport,
  UnderstandingEdge,
  UnderstandingGraph,
} from "./types.js";

function resolveImport(
  fromFile: string,
  specifier: string,
  moduleSet: Set<string>,
): string | undefined {
  if (!specifier.startsWith(".") && !specifier.startsWith("/")) {
    return undefined;
  }
  const fromDir = fromFile.includes("/")
    ? fromFile.slice(0, fromFile.lastIndexOf("/"))
    : "";
  const parts: string[] = [];
  for (const seg of `${fromDir}/${specifier}`.replace(/\\/g, "/").split("/")) {
    if (!seg || seg === ".") continue;
    if (seg === "..") {
      parts.pop();
      continue;
    }
    parts.push(seg);
  }
  const joined = parts.join("/");

  const candidates = [
    joined,
    `${joined}.ts`,
    `${joined}.tsx`,
    `${joined}.js`,
    `${joined}.jsx`,
    `${joined}/index.ts`,
    `${joined}/index.tsx`,
  ];
  for (const c of candidates) {
    if (moduleSet.has(c)) return c;
  }
  return undefined;
}

function packageName(specifier: string): string {
  if (specifier.startsWith("@")) {
    const parts = specifier.split("/");
    return parts.length >= 2 ? `${parts[0]}/${parts[1]}` : specifier;
  }
  return specifier.split("/")[0] ?? specifier;
}

function exportRole(
  name: string,
  structural: StructuralModel,
  filePath: string,
): ModuleExport["role"] {
  const fn = structural.functions.find(
    (f) => f.filePath === filePath && f.name === name,
  );
  if (fn?.kind === "component") return "component";
  if (fn?.kind === "hook") return "hook";
  if (/^use[A-Z]/.test(name)) return "hook";
  if (/^[A-Z]/.test(name)) return "component";
  return "other";
}

function collectExports(
  files: ParsedFile[],
  structural: StructuralModel,
  moduleSet: Set<string>,
): { exports: ModuleExport[]; reExportEdges: UnderstandingEdge[] } {
  const exports: ModuleExport[] = [];
  const reExportEdges: UnderstandingEdge[] = [];

  for (const { filePath, sourceFile } of files) {
    for (const stmt of sourceFile.statements) {
      if (ts.isExportAssignment(stmt) && !stmt.isExportEquals) {
        exports.push({
          name: "default",
          filePath,
          kind: "default",
          role: "other",
        });
        continue;
      }

      if (ts.isExportDeclaration(stmt)) {
        const spec =
          stmt.moduleSpecifier && ts.isStringLiteral(stmt.moduleSpecifier)
            ? stmt.moduleSpecifier.text
            : undefined;
        const resolved = spec
          ? resolveImport(filePath, spec, moduleSet)
          : undefined;

        if (stmt.exportClause && ts.isNamedExports(stmt.exportClause)) {
          for (const el of stmt.exportClause.elements) {
            const name = el.name.text;
            exports.push({
              name,
              filePath,
              kind: spec ? "re_export" : "named",
              role: exportRole(name, structural, filePath),
            });
            if (resolved) {
              reExportEdges.push({
                kind: "re_exports",
                fromFile: filePath,
                to: resolved,
                toFile: resolved,
                toSymbol: el.propertyName?.text ?? name,
                confidence: 90,
                grade: "proven",
              });
            }
          }
        } else if (spec && resolved) {
          reExportEdges.push({
            kind: "re_exports",
            fromFile: filePath,
            to: resolved,
            toFile: resolved,
            confidence: 85,
            grade: "qualified",
          });
        }
        continue;
      }

      const mods = ts.canHaveModifiers(stmt)
        ? ts.getModifiers(stmt)
        : undefined;
      const isExport = mods?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
      if (!isExport) continue;

      if (ts.isFunctionDeclaration(stmt) && stmt.name) {
        exports.push({
          name: stmt.name.text,
          filePath,
          kind: "named",
          role: exportRole(stmt.name.text, structural, filePath),
        });
      } else if (ts.isVariableStatement(stmt)) {
        for (const d of stmt.declarationList.declarations) {
          if (ts.isIdentifier(d.name)) {
            exports.push({
              name: d.name.text,
              filePath,
              kind: "named",
              role: exportRole(d.name.text, structural, filePath),
            });
          }
        }
      } else if (ts.isClassDeclaration(stmt) && stmt.name) {
        exports.push({
          name: stmt.name.text,
          filePath,
          kind: "named",
          role: exportRole(stmt.name.text, structural, filePath),
        });
      }
    }
  }

  return { exports, reExportEdges };
}

function collectSymbolImports(
  files: ParsedFile[],
  moduleSet: Set<string>,
): SymbolImport[] {
  const out: SymbolImport[] = [];
  for (const { filePath, sourceFile } of files) {
    for (const stmt of sourceFile.statements) {
      if (
        !ts.isImportDeclaration(stmt) ||
        !ts.isStringLiteral(stmt.moduleSpecifier)
      ) {
        continue;
      }
      const specifier = stmt.moduleSpecifier.text;
      const resolved = resolveImport(filePath, specifier, moduleSet);
      const external = resolved ? undefined : packageName(specifier);
      const clause = stmt.importClause;
      if (!clause) continue;

      if (clause.name) {
        out.push({
          fromFile: filePath,
          localName: clause.name.text,
          importedName: "default",
          resolvedPath: resolved,
          externalPackage: external,
          grade: resolved ? "proven" : external ? "qualified" : "unknown",
        });
      }
      const bindings = clause.namedBindings;
      if (bindings && ts.isNamedImports(bindings)) {
        for (const el of bindings.elements) {
          out.push({
            fromFile: filePath,
            localName: el.name.text,
            importedName: el.propertyName?.text ?? el.name.text,
            resolvedPath: resolved,
            externalPackage: external,
            grade: resolved ? "proven" : external ? "qualified" : "unknown",
          });
        }
      } else if (bindings && ts.isNamespaceImport(bindings)) {
        out.push({
          fromFile: filePath,
          localName: bindings.name.text,
          importedName: "*",
          resolvedPath: resolved,
          externalPackage: external,
          grade: resolved ? "proven" : external ? "qualified" : "unknown",
        });
      }
    }
  }
  return out;
}

function enrichEdges(
  codeGraph: CodeGraph,
  moduleSet: Set<string>,
  reExportEdges: UnderstandingEdge[],
): UnderstandingEdge[] {
  const edges: UnderstandingEdge[] = [];

  for (const e of codeGraph.edges) {
    const inRepo = moduleSet.has(e.to);
    const external = !e.to.startsWith(".") && !e.to.includes("/")
      ? undefined
      : !inRepo && !e.to.includes("#") && !e.to.startsWith("/")
        ? e.to
        : undefined;

    let toFile: string | undefined;
    let grade: UnderstandingEdge["grade"] = "qualified";
    let confidence = 70;

    if (e.kind === "imports") {
      if (inRepo) {
        toFile = e.to;
        grade = "proven";
        confidence = 95;
      } else if (e.to.startsWith(".") || e.to.includes("/")) {
        // unresolved relative
        grade = "unknown";
        confidence = 20;
      } else {
        grade = "qualified";
        confidence = 80;
      }
    } else if (e.kind === "component_uses") {
      if (e.to.includes("#") || inRepo) {
        toFile = e.to.includes("#") ? e.to.split("#")[0] : e.to;
        grade = "proven";
        confidence = 90;
      } else {
        grade = "qualified";
        confidence = 60;
      }
    } else {
      grade = "qualified";
      confidence = 65;
    }

    edges.push({
      kind: e.kind,
      fromFile: e.fromFile,
      to: e.to,
      toFile,
      confidence,
      grade,
      ...(external ? {} : {}),
    });
  }

  edges.push(...reExportEdges);
  return edges;
}

function buildImportedBy(edges: GraphEdge[], modules: string[]): Record<string, string[]> {
  const moduleSet = new Set(modules);
  const map: Record<string, Set<string>> = {};
  for (const e of edges) {
    if (e.kind !== "imports") continue;
    if (!moduleSet.has(e.to)) continue;
    if (!map[e.to]) map[e.to] = new Set();
    map[e.to]!.add(e.fromFile);
  }
  const out: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(map)) {
    out[k] = [...v].sort();
  }
  return out;
}

/**
 * Graph v2: exports, symbol imports, reverse edges, graded Understanding edges.
 */
export function buildUnderstandingGraph(
  files: ParsedFile[],
  structural: StructuralModel,
  codeGraph?: CodeGraph,
): UnderstandingGraph {
  const cg = codeGraph ?? buildCodeGraph(files, structural);
  const moduleSet = new Set(cg.modules);
  const { exports, reExportEdges } = collectExports(files, structural, moduleSet);
  const symbolImports = collectSymbolImports(files, moduleSet);
  const edges = enrichEdges(cg, moduleSet, reExportEdges);
  const importedBy = buildImportedBy(cg.edges, cg.modules);

  return {
    codeGraph: cg,
    modules: cg.modules,
    edges,
    exports,
    symbolImports,
    importedBy,
    layers: cg.layers,
  };
}
