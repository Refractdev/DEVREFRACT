import ts from "typescript";
import type { DetectorCandidate, FileMap } from "../types.js";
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

/**
 * Extract nested pure domain helpers from a flagged UI component into domain/.
 * Moves nested function declarations and const arrow / function-expression helpers.
 * Does not invent logic or extract inline-only math.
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

  // Component covering the candidate start line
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

  type Nested = {
    name: string;
    /** AST node spanning the full statement to remove */
    removeNode: ts.Node;
    /** Text exported into domain module */
    exportText: string;
  };
  const nested: Nested[] = [];

  for (const stmt of componentFn.body.statements) {
    if (ts.isFunctionDeclaration(stmt) && stmt.name && stmt.body) {
      if (qualifies(stmt)) {
        const text = stmt.getText(sourceFile).trim();
        nested.push({
          name: stmt.name.text,
          removeNode: stmt,
          exportText: /^export\s/.test(text) ? text : `export ${text}`,
        });
      }
      continue;
    }

    // const helper = (...) => { ... } / function (...) { ... }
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

      const name = decl.name.text;
      const params = init.parameters.map((p) => p.getText(sourceFile)).join(", ");
      const typeParams = init.typeParameters
        ? `<${init.typeParameters.map((t) => t.getText(sourceFile)).join(", ")}>`
        : "";
      const returnType = init.type
        ? `: ${init.type.getText(sourceFile)}`
        : "";
      let bodyText: string;
      if (ts.isBlock(init.body)) {
        bodyText = init.body.getText(sourceFile);
      } else {
        bodyText = `{ return ${init.body.getText(sourceFile)}; }`;
      }
      nested.push({
        name,
        removeNode: stmt,
        exportText: `export function ${name}${typeParams}(${params})${returnType} ${bodyText}`,
      });
    }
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
        const base = node.name.text.replace(/^on/, "") || `Handler${handlerIdx}`;
        const name = `extract${base.charAt(0).toUpperCase()}${base.slice(1)}`;
        handlerIdx += 1;
        const params = expr.parameters.map((p) => p.getText(sourceFile)).join(", ");
        const returnType = expr.type ? `: ${expr.type.getText(sourceFile)}` : "";
        let bodyText: string;
        if (ts.isBlock(expr.body)) {
          bodyText = expr.body.getText(sourceFile);
        } else {
          bodyText = `{ return ${expr.body.getText(sourceFile)}; }`;
        }
        handlers.push({
          name,
          attrNode: node,
          exportText: `export function ${name}(${params})${returnType} ${bodyText}`,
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

  const logicContent = `/** Extracted by Refract — UI domain logic boundary */
${[...nested.map((n) => n.exportText), ...handlers.map((h) => h.exportText)].join("\n\n")}
`;

  // Remove nested declarations (reverse order) and add import
  let next = source;
  const sorted = [...nested].sort(
    (a, b) =>
      b.removeNode.getStart(sourceFile) - a.removeNode.getStart(sourceFile),
  );
  for (const n of sorted) {
    const start = n.removeNode.getStart(sourceFile);
    let end = n.removeNode.getEnd();
    if (next[end] === "\n") end += 1;
    next = next.slice(0, start) + next.slice(end);
  }

  const sortedHandlers = [...handlers].sort(
    (a, b) =>
      b.attrNode.getStart(sourceFile) - a.attrNode.getStart(sourceFile),
  );
  for (const h of sortedHandlers) {
    const start = h.attrNode.getStart(sourceFile);
    const end = h.attrNode.getEnd();
    const newAttr = `${h.attrNode.name.getText(sourceFile)}={${h.name}}`;
    next = next.slice(0, start) + newAttr + next.slice(end);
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
