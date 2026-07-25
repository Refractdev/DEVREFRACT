import ts from "typescript";
import type { ParsedFile } from "../parsing/index.js";
import type { StructuralModel } from "../structural/index.js";

export type GraphEdgeKind =
  | "imports"
  | "calls"
  | "uses_hook"
  | "component_uses";

export type ModuleLayer = "ui" | "hook" | "api" | "util" | "other";

export interface GraphEdge {
  kind: GraphEdgeKind;
  fromFile: string;
  to: string;
}

export interface CodeGraph {
  modules: string[];
  edges: GraphEdge[];
  /** path → ownership layer heuristic */
  layers: Record<string, ModuleLayer>;
}

export function inferModuleLayer(filePath: string): ModuleLayer {
  const p = filePath.replace(/\\/g, "/").toLowerCase();
  if (
    p.includes("/hooks/") ||
    /(^|\/)use[a-z0-9].*\.tsx?$/.test(p.split("/").pop() ?? "")
  ) {
    return "hook";
  }
  if (p.includes("/api/") || p.includes("/services/") || p.includes("/domain/")) {
    return "api";
  }
  if (p.includes("/utils/") || p.includes("/lib/") || p.includes("/helpers/")) {
    return "util";
  }
  if (
    p.includes("/components/") ||
    p.includes("/pages/") ||
    p.includes("/views/") ||
    p.endsWith("/app.tsx") ||
    p.endsWith("/app.ts")
  ) {
    return "ui";
  }
  return "other";
}

function normalizePath(path: string): string {
  const parts: string[] = [];
  for (const seg of path.replace(/\\/g, "/").split("/")) {
    if (!seg || seg === ".") continue;
    if (seg === "..") {
      parts.pop();
      continue;
    }
    parts.push(seg);
  }
  return parts.join("/");
}

function resolveImport(
  fromFile: string,
  specifier: string,
  moduleSet: Set<string>,
): string | undefined {
  if (!specifier.startsWith(".") && !specifier.startsWith("/")) {
    return specifier;
  }
  const fromDir = fromFile.includes("/")
    ? fromFile.slice(0, fromFile.lastIndexOf("/"))
    : "";
  const joined = normalizePath(
    fromDir ? `${fromDir}/${specifier}` : specifier,
  );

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
  return joined;
}

function localImportMap(
  sourceFile: ts.SourceFile,
  filePath: string,
  moduleSet: Set<string>,
): Map<string, string> {
  const map = new Map<string, string>();
  for (const stmt of sourceFile.statements) {
    if (
      !ts.isImportDeclaration(stmt) ||
      !ts.isStringLiteral(stmt.moduleSpecifier)
    ) {
      continue;
    }
    const resolved = resolveImport(
      filePath,
      stmt.moduleSpecifier.text,
      moduleSet,
    );
    if (!resolved || !stmt.importClause) continue;
    const clause = stmt.importClause;
    if (clause.name) map.set(clause.name.text, resolved);
    const bindings = clause.namedBindings;
    if (bindings && ts.isNamedImports(bindings)) {
      for (const el of bindings.elements) {
        map.set(el.name.text, resolved);
      }
    } else if (bindings && ts.isNamespaceImport(bindings)) {
      map.set(bindings.name.text, resolved);
    }
  }
  return map;
}

/**
 * Lightweight code graph for detector / blast-radius reasoning.
 * Relative imports resolve to in-repo paths when possible; unresolved relatives
 * keep the best-effort joined path (detectors may still use path heuristics).
 */
export function buildCodeGraph(
  files: ParsedFile[],
  structural: StructuralModel,
): CodeGraph {
  const modules = files.map((f) => f.filePath).sort();
  const moduleSet = new Set(modules);
  const edges: GraphEdge[] = [];
  const layers: Record<string, ModuleLayer> = {};
  for (const m of modules) {
    layers[m] = inferModuleLayer(m);
  }

  const componentsByFile = new Map<string, Set<string>>();
  for (const f of structural.functions) {
    if (f.kind !== "component") continue;
    let set = componentsByFile.get(f.filePath);
    if (!set) {
      set = new Set();
      componentsByFile.set(f.filePath, set);
    }
    set.add(f.name);
  }

  for (const { filePath, sourceFile } of files) {
    const imports = localImportMap(sourceFile, filePath, moduleSet);

    const visit = (node: ts.Node) => {
      if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
        const resolved = resolveImport(
          filePath,
          node.moduleSpecifier.text,
          moduleSet,
        );
        if (resolved) {
          edges.push({ kind: "imports", fromFile: filePath, to: resolved });
        }
      }

      if (ts.isCallExpression(node)) {
        const callee = node.expression;
        let name: string | undefined;
        if (ts.isIdentifier(callee)) {
          name = callee.text;
        } else if (
          ts.isPropertyAccessExpression(callee) &&
          ts.isIdentifier(callee.name)
        ) {
          name = callee.name.text;
        }

        if (name) {
          edges.push({ kind: "calls", fromFile: filePath, to: name });
          if (/^use[A-Z]/.test(name)) {
            edges.push({ kind: "uses_hook", fromFile: filePath, to: name });
          }
        }
      }

      if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
        const tag = node.tagName;
        if (ts.isIdentifier(tag) && /^[A-Z]/.test(tag.text)) {
          const local = tag.text;
          const targetFile = imports.get(local);
          const to =
            targetFile ??
            (componentsByFile.get(filePath)?.has(local)
              ? `${filePath}#${local}`
              : local);
          edges.push({
            kind: "component_uses",
            fromFile: filePath,
            to,
          });
        }
      }

      ts.forEachChild(node, visit);
    };
    visit(sourceFile);
  }

  return { modules, edges, layers };
}
