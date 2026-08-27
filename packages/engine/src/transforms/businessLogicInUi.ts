import ts from "typescript";
import type { DetectorCandidate, FileMap } from "../types.js";
import {
  addBindingNames,
  addParameterNames,
  collectFreeRefs,
  paramTypeAnnotation,
} from "../parsing/freeVars.js";
import { unifiedDiff } from "./diff.js";
import { relativeImportPath, uniqueUnusedPath } from "./paths.js";
import type { MultiFileTransformResult } from "./types.js";

function countArithAndBranches(node: ts.Node): {
  arith: number;
  branches: number;
} {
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
  walk(node);
  return { arith, branches };
}

function isPureEnough(fn: ts.FunctionLikeDeclaration): boolean {
  if (!fn.body) return false;
  let impure = false;
  const walk = (n: ts.Node) => {
    if (impure) return;
    if (ts.isCallExpression(n)) {
      const t = n.expression.getText();
      if (
        /^(set[A-Z]|fetch|axios|console\.|localStorage|sessionStorage|window\.|document\.)/.test(
          t,
        ) ||
        t === "fetch" ||
        t === "axios"
      ) {
        impure = true;
        return;
      }
    }
    if (ts.isJsxElement(n) || ts.isJsxSelfClosingElement(n) || ts.isJsxFragment(n)) {
      impure = true;
      return;
    }
    ts.forEachChild(n, walk);
  };
  walk(fn.body);
  return !impure;
}

function qualifies(fn: ts.FunctionLikeDeclaration): boolean {
  const { arith, branches } = countArithAndBranches(fn);
  return arith >= 2 && branches >= 1 && isPureEnough(fn);
}

function collectComponentBindings(fn: ts.FunctionLikeDeclaration): Set<string> {
  const into = new Set<string>();
  addParameterNames(fn.parameters, into);
  if (!fn.body || !ts.isBlock(fn.body)) return into;
  for (const stmt of fn.body.statements) {
    if (ts.isVariableStatement(stmt)) {
      for (const d of stmt.declarationList.declarations) {
        addBindingNames(d.name, into);
      }
    }
    if (ts.isFunctionDeclaration(stmt) && stmt.name) {
      into.add(stmt.name.text);
    }
  }
  return into;
}

function rebuildFunctionExport(
  fn: ts.FunctionLikeDeclaration,
  name: string,
  extraParams: Array<{ name: string; type: string }>,
  sourceFile: ts.SourceFile,
): string {
  const existing = fn.parameters.map((p) => p.getText(sourceFile));
  const extras = extraParams.map((p) => `${p.name}: ${p.type}`);
  const params = [...existing, ...extras].join(", ");
  const typeParams = fn.typeParameters
    ? `<${fn.typeParameters.map((t) => t.getText(sourceFile)).join(", ")}>`
    : "";
  const returnType = fn.type ? `: ${fn.type.getText(sourceFile)}` : "";
  if (!fn.body) return `export function ${name}() {}`;
  const bodyText = ts.isBlock(fn.body)
    ? fn.body.getText(sourceFile)
    : `{ return ${fn.body.getText(sourceFile)}; }`;
  return `export function ${name}${typeParams}(${params})${returnType} ${bodyText}`;
}

function identifierUsagesAreCallable(
  root: ts.Node,
  name: string,
  skip: ts.Node,
): { ok: boolean; calls: ts.CallExpression[] } {
  const calls: ts.CallExpression[] = [];
  let ok = true;
  const visit = (node: ts.Node) => {
    if (node === skip) return;
    if (ts.isIdentifier(node) && node.text === name) {
      const p = node.parent;
      if (ts.isCallExpression(p) && p.expression === node) {
        calls.push(p);
      } else if (
        (ts.isFunctionDeclaration(p) && p.name === node) ||
        (ts.isVariableDeclaration(p) && p.name === node) ||
        (ts.isBindingElement(p) && p.name === node)
      ) {
        // declaration of the helper
      } else {
        ok = false;
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(root);
  return { ok, calls };
}

function resolveRelativeModule(fromFile: string, spec: string): string {
  if (!spec.startsWith(".")) return spec;
  const fromDir = fromFile.replace(/\\/g, "/").split("/").slice(0, -1);
  for (const p of spec.split("/")) {
    if (p === "." || p === "") continue;
    if (p === "..") fromDir.pop();
    else fromDir.push(p);
  }
  return fromDir.join("/");
}

function typeNamesUsed(typeTexts: string[]): Set<string> {
  const names = new Set<string>();
  for (const t of typeTexts) {
    for (const m of t.matchAll(/\b[A-Z][A-Za-z0-9_]*\b/g)) {
      if (
        m[0] !== "Promise" &&
        m[0] !== "Array" &&
        m[0] !== "Record" &&
        m[0] !== "Partial" &&
        m[0] !== "Readonly"
      ) {
        names.add(m[0]);
      }
    }
  }
  return names;
}

function collectTypeImportLines(
  sourceFile: ts.SourceFile,
  fromFile: string,
  toFile: string,
  typeNames: Set<string>,
): string[] {
  const lines: string[] = [];
  for (const stmt of sourceFile.statements) {
    if (!ts.isImportDeclaration(stmt) || !stmt.importClause) continue;
    const named = stmt.importClause.namedBindings;
    if (!named || !ts.isNamedImports(named)) continue;
    const picked = named.elements.filter((el) => {
      const n = el.propertyName?.text ?? el.name.text;
      return typeNames.has(n);
    });
    if (picked.length === 0) continue;
    if (!ts.isStringLiteral(stmt.moduleSpecifier)) continue;
    const spec = stmt.moduleSpecifier.text;
    const resolved = resolveRelativeModule(fromFile, spec);
    const newSpec = spec.startsWith(".")
      ? relativeImportPath(toFile, `${resolved}.ts`)
      : spec;
    const typeOnly = Boolean(stmt.importClause.isTypeOnly);
    const names = picked.map((el) => {
      const n = el.name.text;
      const elType = !typeOnly && el.isTypeOnly ? "type " : "";
      return el.propertyName
        ? `${elType}${el.propertyName.text} as ${n}`
        : `${elType}${n}`;
    });
    lines.push(
      typeOnly
        ? `import type { ${names.join(", ")} } from "${newSpec}";`
        : `import { ${names.join(", ")} } from "${newSpec}";`,
    );
  }
  return lines;
}

function extraParamsForFn(
  fn: ts.FunctionLikeDeclaration,
  componentBindings: Set<string>,
  siblingNames: Set<string>,
  sourceFile: ts.SourceFile,
): { extra: Array<{ name: string; type: string }> } | null {
  const ignore = new Set(siblingNames);
  const free = collectFreeRefs(fn, ignore);
  const leftover: string[] = [];
  const extraNames: string[] = [];
  for (const n of [...free].sort()) {
    if (siblingNames.has(n)) continue;
    if (componentBindings.has(n)) extraNames.push(n);
    else leftover.push(n);
  }
  if (leftover.length > 0) return null;
  const atPos = fn.getStart(sourceFile);
  return {
    extra: extraNames.map((name) => ({
      name,
      type: paramTypeAnnotation(sourceFile, name, atPos),
    })),
  };
}

/**
 * Extract nested pure domain helpers from a flagged UI component into domain/.
 * Closures over component bindings become parameters + rewritten call sites.
 * If a helper closes over non-component names (or is passed as a callback),
 * that helper is skipped — never copy a nested zero-arg closure verbatim.
 */
export function transformBusinessLogicInUi(
  files: FileMap,
  candidate: DetectorCandidate,
): MultiFileTransformResult | null {
  const source = files[candidate.filePath];
  if (source === undefined) return null;

  const sourceFile = ts.createSourceFile(
    candidate.filePath,
    source,
    ts.ScriptTarget.ES2022,
    true,
    candidate.filePath.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );

  let componentName: string | undefined;
  let componentFn: ts.FunctionLikeDeclaration | undefined;

  const visit = (node: ts.Node) => {
    if (componentFn) return;
    const consider = (name: string, fn: ts.FunctionLikeDeclaration) => {
      if (!fn.body || !ts.isBlock(fn.body)) return;
      const start =
        sourceFile.getLineAndCharacterOfPosition(fn.getStart(sourceFile)).line +
        1;
      const end =
        sourceFile.getLineAndCharacterOfPosition(fn.getEnd()).line + 1;
      if (candidate.startLine >= start && candidate.startLine <= end) {
        componentName = name;
        componentFn = fn;
      }
    };
    if (ts.isFunctionDeclaration(node) && node.name) {
      consider(node.name.text, node);
    } else if (
      (ts.isFunctionExpression(node) || ts.isArrowFunction(node)) &&
      ts.isVariableDeclaration(node.parent) &&
      ts.isIdentifier(node.parent.name)
    ) {
      consider(node.parent.name.text, node);
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  if (!componentFn?.body || !ts.isBlock(componentFn.body) || !componentName) {
    return null;
  }

  const componentBindings = collectComponentBindings(componentFn);

  type Nested = {
    name: string;
    removeNode: ts.Node;
    exportText: string;
    extraNames: string[];
    calls: ts.CallExpression[];
  };
  const candidates: Array<{
    name: string;
    removeNode: ts.Node;
    fn: ts.FunctionLikeDeclaration;
  }> = [];

  for (const stmt of componentFn.body.statements) {
    if (ts.isFunctionDeclaration(stmt) && stmt.name && stmt.body) {
      if (qualifies(stmt)) {
        candidates.push({ name: stmt.name.text, removeNode: stmt, fn: stmt });
      }
      continue;
    }

    if (ts.isVariableStatement(stmt) && stmt.declarationList.declarations.length === 1) {
      const decl = stmt.declarationList.declarations[0]!;
      if (!ts.isIdentifier(decl.name) || !decl.initializer) continue;
      const init = decl.initializer;
      if (
        !(ts.isArrowFunction(init) || ts.isFunctionExpression(init)) ||
        !init.body
      ) {
        continue;
      }
      if (!qualifies(init)) continue;
      candidates.push({ name: decl.name.text, removeNode: stmt, fn: init });
    }
  }

  const siblingNames = new Set(candidates.map((c) => c.name));
  const nested: Nested[] = [];

  for (const c of candidates) {
    const lifted = extraParamsForFn(
      c.fn,
      componentBindings,
      siblingNames,
      sourceFile,
    );
    if (!lifted) continue;

    const usages = identifierUsagesAreCallable(
      componentFn.body,
      c.name,
      c.removeNode,
    );
    if (lifted.extra.length > 0 && !usages.ok) continue;

    nested.push({
      name: c.name,
      removeNode: c.removeNode,
      exportText: rebuildFunctionExport(c.fn, c.name, lifted.extra, sourceFile),
      extraNames: lifted.extra.map((e) => e.name),
      calls: usages.calls,
    });
  }

  type HandlerExtract = {
    name: string;
    attrNode: ts.JsxAttribute;
    exportText: string;
  };
  const handlers: HandlerExtract[] = [];
  let handlerIdx = 0;
  const walkHandlers = (node: ts.Node) => {
    if (
      ts.isJsxAttribute(node) &&
      ts.isIdentifier(node.name) &&
      node.initializer &&
      ts.isJsxExpression(node.initializer) &&
      node.initializer.expression
    ) {
      const expr = node.initializer.expression;
      if (
        (ts.isArrowFunction(expr) || ts.isFunctionExpression(expr)) &&
        expr.body &&
        qualifies(expr)
      ) {
        const lifted = extraParamsForFn(
          expr,
          componentBindings,
          siblingNames,
          sourceFile,
        );
        // Inline handlers that close over component state cannot be
        // referenced as `onX={fn}` after lifting — refuse rather than copy.
        if (!lifted || lifted.extra.length > 0) {
          ts.forEachChild(node, walkHandlers);
          return;
        }
        const base = node.name.text.replace(/^on/, "") || `Handler${handlerIdx}`;
        const name = `extract${base.charAt(0).toUpperCase()}${base.slice(1)}`;
        handlerIdx += 1;
        handlers.push({
          name,
          attrNode: node,
          exportText: rebuildFunctionExport(expr, name, [], sourceFile),
        });
      }
    }
    ts.forEachChild(node, walkHandlers);
  };
  walkHandlers(componentFn.body);

  if (nested.length === 0 && handlers.length === 0) return null;

  const dir = candidate.filePath
    .replace(/\\/g, "/")
    .split("/")
    .slice(0, -1)
    .join("/");
  const preferred = `${dir}/domain/${componentName}Logic.ts`;
  const logicPath = uniqueUnusedPath(files, preferred);

  const extraTypes: string[] = [];
  for (const n of nested) {
    for (const m of n.exportText.matchAll(/:\s*([^,)=]+)/g)) {
      extraTypes.push(m[1]!.trim());
    }
  }
  const importLines = collectTypeImportLines(
    sourceFile,
    candidate.filePath,
    logicPath,
    typeNamesUsed(extraTypes),
  );

  const logicParts = [
    ...importLines,
    ...nested.map((n) => n.exportText),
    ...handlers.map((h) => h.exportText),
  ];
  const logicContent = `/** Extracted by Refract — UI domain logic boundary */
${logicParts.join("\n\n")}
`;

  type Edit = { start: number; end: number; text: string };
  const edits: Edit[] = [];

  for (const n of nested) {
    for (const call of n.calls) {
      if (n.extraNames.length === 0) continue;
      const existing = call.arguments.map((a) => a.getText(sourceFile));
      const args = [...existing, ...n.extraNames].join(", ");
      edits.push({
        start: call.getStart(sourceFile),
        end: call.getEnd(),
        text: `${n.name}(${args})`,
      });
    }
    let end = n.removeNode.getEnd();
    if (source[end] === "\n") end += 1;
    edits.push({
      start: n.removeNode.getStart(sourceFile),
      end,
      text: "",
    });
  }

  for (const h of handlers) {
    edits.push({
      start: h.attrNode.getStart(sourceFile),
      end: h.attrNode.getEnd(),
      text: `${h.attrNode.name.getText(sourceFile)}={${h.name}}`,
    });
  }

  edits.sort((a, b) => b.start - a.start);
  let next = source;
  for (const e of edits) {
    next = next.slice(0, e.start) + e.text + next.slice(e.end);
  }

  const names = [...nested.map((n) => n.name), ...handlers.map((h) => h.name)].sort();
  const importSpec = relativeImportPath(candidate.filePath, logicPath);
  const importLine = `import { ${names.join(", ")} } from "${importSpec}";\n`;
  if (!next.includes(`from "${importSpec}"`)) {
    next = importLine + next;
  }

  const patches = [
    unifiedDiff(logicPath, "", logicContent),
    unifiedDiff(candidate.filePath, source, next),
  ].join("\n");

  return {
    kind: "multi_file_correct",
    primaryPath: candidate.filePath,
    newContent: next,
    patchUnified: patches,
    files: [
      {
        path: logicPath,
        newContent: logicContent,
        kind: "create",
      },
      {
        path: candidate.filePath,
        newContent: next,
        previousContent: source,
        kind: "modify",
      },
    ],
    summary: `Extract domain helpers from ${componentName} into ${logicPath}`,
  };
}
