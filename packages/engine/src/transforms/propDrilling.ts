import ts from "typescript";
import type { DetectorCandidate, FileMap } from "../types.js";
import { unifiedDiff } from "./diff.js";
import { createTsSourceFile } from "./ast/source.js";
import { relativeImportPath } from "./paths.js";
import type { MultiFileTransformResult } from "./types.js";

function resolveImportPath(
  fromFile: string,
  specifier: string,
  files: FileMap,
): string | undefined {
  if (!specifier.startsWith(".")) return undefined;
  const dir = fromFile.replace(/\\/g, "/").split("/").slice(0, -1);
  const parts = specifier.replace(/^\.\//, "").split("/");
  const joined = [...dir, ...parts].reduce<string[]>((acc, part) => {
    if (part === "..") acc.pop();
    else if (part !== ".") acc.push(part);
    return acc;
  }, []);
  const base = joined.join("/");
  for (const candidate of [
    base,
    `${base}.tsx`,
    `${base}.ts`,
    `${base}/index.tsx`,
    `${base}/index.ts`,
  ]) {
    if (files[candidate] !== undefined) return candidate;
  }
  return undefined;
}

function findChildImportPath(
  sourceFile: ts.SourceFile,
  tagName: string,
  parentPath: string,
  files: FileMap,
): string | undefined {
  for (const stmt of sourceFile.statements) {
    if (!ts.isImportDeclaration(stmt) || !stmt.importClause) continue;
    const spec = stmt.moduleSpecifier;
    if (!ts.isStringLiteral(spec)) continue;
    let importsTag = false;
    if (stmt.importClause.namedBindings) {
      if (ts.isNamedImports(stmt.importClause.namedBindings)) {
        for (const el of stmt.importClause.namedBindings.elements) {
          const name = el.propertyName?.text ?? el.name.text;
          if (name === tagName) importsTag = true;
        }
      }
    }
    if (!importsTag) continue;
    return resolveImportPath(parentPath, spec.text, files);
  }
  return undefined;
}

function patchChildForContext(
  childPath: string,
  childSource: string,
  tagName: string,
  parentPath: string,
  ctxName: string,
  propsFromContext: string[],
): string | null {
  if (propsFromContext.length === 0) return null;
  const sf = createTsSourceFile(childPath, childSource);
  let fn: ts.FunctionLikeDeclaration | undefined;
  const visit = (node: ts.Node) => {
    if (fn) return;
    if (ts.isFunctionDeclaration(node) && node.name?.text === tagName) {
      fn = node;
    } else if (
      (ts.isFunctionExpression(node) || ts.isArrowFunction(node)) &&
      ts.isVariableDeclaration(node.parent) &&
      ts.isIdentifier(node.parent.name) &&
      node.parent.name.text === tagName
    ) {
      fn = node;
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  if (!fn?.body || !ts.isBlock(fn.body)) return null;

  const ctxImport = relativeImportPath(childPath, parentPath);
  const destructure = `const { ${propsFromContext.join(", ")} } = useContext(${ctxName})!;`;
  const fnStart = fn.getStart(sf);
  const bodyStart = fn.body.getStart(sf);
  let head = childSource.slice(fnStart, bodyStart);
  const param = fn.parameters[0];
  if (param && ts.isObjectBindingPattern(param.name)) {
    const keptEls = param.name.elements.filter((el) => {
      if (!ts.isBindingElement(el) || !ts.isIdentifier(el.name)) return true;
      return !propsFromContext.includes(el.name.text);
    });
    if (keptEls.length === 0) {
      head = head.replace(/\(\s*\{[\s\S]*?\}\s*:\s*\{[\s\S]*?\}\s*\)/m, "()");
    } else {
      const keptNames = keptEls
        .filter(
          (el): el is ts.BindingElement & { name: ts.Identifier } =>
            ts.isBindingElement(el) && ts.isIdentifier(el.name),
        )
        .map((el) => el.name.text);
      const typeFields = keptNames.map((n) => `${n}: unknown`).join("; ");
      const binding = keptNames.join(", ");
      head = head.replace(
        /\(\s*\{[\s\S]*?\}\s*:\s*\{[\s\S]*?\}\s*\)/m,
        `({ ${binding} }: { ${typeFields} })`,
      );
    }
  } else {
    head = head.replace(/\(\s*\{[\s\S]*?\}\s*:\s*\{[\s\S]*?\}\s*\)/m, "()");
  }

  let body = childSource.slice(bodyStart);
  const open = body.indexOf("{") + 1;
  body = body.slice(0, open) + `\n  ${destructure}\n` + body.slice(open);
  let next = childSource.slice(0, fnStart) + head + body;

  if (!next.includes(`from "${ctxImport}"`)) {
    const ctxLine = `import { ${ctxName} } from "${ctxImport}";\n`;
    const reactLine = next.includes("useContext")
      ? ""
      : `import { useContext } from "react";\n`;
    next = reactLine + ctxLine + next;
  } else if (!next.includes("useContext")) {
    next = next.replace(
      /import\s*\{([^}]*)\}\s*from\s*["']react["']/,
      (_m, inner) => {
        const names = inner
          .split(",")
          .map((s: string) => s.trim())
          .filter(Boolean);
        if (!names.includes("useContext")) names.push("useContext");
        return `import { ${names.join(", ")} } from "react"`;
      },
    );
    if (!next.includes("useContext")) {
      next = `import { useContext } from "react";\n` + next;
    }
  }

  if (next === childSource) return null;
  return next;
}

function ensureReactContextImport(source: string, ctxBlock: string): string {
  let next = source;
  if (!/React\.createContext|from\s+["']react["']/.test(next)) {
    next = `import React from "react";\n` + next;
  } else if (/from\s+["']react["']/.test(next) && !/\bReact\b/.test(next.split("\n").find((l) => /from\s+["']react["']/.test(l)) ?? "")) {
    if (!/import\s+React\b/.test(next) && !/import\s*\*\s*as\s*React/.test(next)) {
      next = next.replace(
        /import\s*\{([^}]*)\}\s*from\s*["']react["']/,
        (_m, inner) => {
          const names = inner
            .split(",")
            .map((s: string) => s.trim())
            .filter(Boolean);
          if (!names.includes("React")) names.unshift("React");
          return `import { ${names.join(", ")} } from "react"`;
        },
      );
      if (!/React\.createContext/.test(next) && !/import\s+React\b/.test(next)) {
        next = `import React from "react";\n` + next;
      }
    }
  }
  if (!next.includes("createContext")) {
    const insertAt = next.search(/\n(?:export|function|const)/);
    if (insertAt > 0) {
      next = next.slice(0, insertAt) + ctxBlock + next.slice(insertAt);
    } else {
      next = ctxBlock + next;
    }
  }
  return next;
}

/**
 * Bounded prop_drilling Correct:
 * - single child receiving all forwarded props, OR
 * - multiple PascalCase children sharing ≥3 forwarded props (intersection)
 * Introduces Context provider; children consume via useContext.
 */
export function transformPropDrilling(
  files: FileMap,
  candidate: DetectorCandidate,
): MultiFileTransformResult | null {
  const forwarded = candidate.details?.forwardedProps;
  if (!forwarded || forwarded.length < 3) return null;

  const source = files[candidate.filePath];
  if (source === undefined) return null;

  const sourceFile = createTsSourceFile(candidate.filePath, source);
  let componentFn: ts.FunctionLikeDeclaration | undefined;
  let componentName = "Component";

  const visitComp = (node: ts.Node) => {
    if (componentFn) return;
    const consider = (name: string, fn: ts.FunctionLikeDeclaration) => {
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
    ts.forEachChild(node, visitComp);
  };
  visitComp(sourceFile);
  if (!componentFn?.body || !ts.isBlock(componentFn.body)) return null;

  type ChildTarget = {
    tagName: string;
    attrs: ts.JsxAttributes;
    element: ts.JsxElement | ts.JsxSelfClosingElement;
    propNames: string[];
  };
  const targets: ChildTarget[] = [];

  const walkJsx = (node: ts.Node) => {
    if (ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) {
      const attrs = node.attributes;
      const names: string[] = [];
      let hasSpread = false;
      for (const p of attrs.properties) {
        if (ts.isJsxSpreadAttribute(p)) {
          hasSpread = true;
          break;
        }
        if (ts.isJsxAttribute(p) && ts.isIdentifier(p.name)) {
          names.push(p.name.text);
        }
      }
      if (!hasSpread) {
        const tag = node.tagName.getText(sourceFile);
        if (/^[A-Z]/.test(tag)) {
          const matched = forwarded.filter((f) => names.includes(f));
          if (matched.length >= 3) {
            const element = ts.isJsxOpeningElement(node) ? node.parent : node;
            if (
              ts.isJsxElement(element) ||
              ts.isJsxSelfClosingElement(element)
            ) {
              targets.push({
                tagName: tag,
                attrs,
                element,
                propNames: matched,
              });
            }
          }
        }
      }
    }
    ts.forEachChild(node, walkJsx);
  };
  walkJsx(componentFn.body);
  if (targets.length === 0) return null;

  // Intersection of forwarded props across all drill children (≥3)
  let ctxProps = [...forwarded];
  if (targets.length > 1) {
    ctxProps = forwarded.filter((f) =>
      targets.every((t) => t.propNames.includes(f)),
    );
    if (ctxProps.length < 3) return null;
  } else if (!forwarded.every((f) => targets[0]!.propNames.includes(f))) {
    // Single child must receive all forwarded for classic path; else use its matched set if ≥3
    ctxProps = targets[0]!.propNames;
    if (ctxProps.length < 3) return null;
  }

  const ctxName = `${componentName}Context`;
  const typeName = `${componentName}ContextValue`;
  const typeFields = ctxProps.map((p) => `${p}: unknown`).join("; ");
  const contextBlock = `
export type ${typeName} = { ${typeFields} };
export const ${ctxName} = React.createContext<${typeName} | null>(null);
`;

  type Span = { start: number; end: number; text: string };
  const spans: Span[] = [];
  for (const t of targets) {
    const keptAttrs = t.attrs.properties.filter((p) => {
      if (ts.isJsxAttribute(p) && ts.isIdentifier(p.name)) {
        return !ctxProps.includes(p.name.text);
      }
      return true;
    });
    const attrText =
      keptAttrs.length > 0
        ? " " + keptAttrs.map((p) => p.getText(sourceFile)).join(" ")
        : "";
    let replacement: string;
    if (ts.isJsxSelfClosingElement(t.element)) {
      replacement = `<${t.tagName}${attrText} />`;
    } else {
      const el = t.element as ts.JsxElement;
      const openEnd = el.openingElement.getEnd();
      const closeStart = el.closingElement.getStart(sourceFile);
      replacement = `<${t.tagName}${attrText}>${source.slice(openEnd, closeStart)}</${t.tagName}>`;
    }
    spans.push({
      start: t.element.getStart(sourceFile),
      end: t.element.getEnd(),
      text: replacement,
    });
  }
  spans.sort((a, b) => b.start - a.start);
  let next = source;
  for (const s of spans) {
    next = next.slice(0, s.start) + s.text + next.slice(s.end);
  }

  const sf2 = createTsSourceFile(candidate.filePath, next);
  const tagSet = new Set(targets.map((t) => t.tagName));
  const foundEls: ts.Node[] = [];
  const walk2 = (node: ts.Node) => {
    if (ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) {
      const tag = node.tagName.getText(sf2);
      if (tagSet.has(tag)) {
        const el = ts.isJsxOpeningElement(node) ? node.parent : node;
        if (ts.isJsxElement(el) || ts.isJsxSelfClosingElement(el)) {
          foundEls.push(el);
        }
      }
    }
    ts.forEachChild(node, walk2);
  };
  // Only walk the component again
  let comp2: ts.FunctionLikeDeclaration | undefined;
  const findComp = (node: ts.Node) => {
    if (comp2) return;
    if (ts.isFunctionDeclaration(node) && node.name?.text === componentName) {
      comp2 = node;
    } else if (
      (ts.isFunctionExpression(node) || ts.isArrowFunction(node)) &&
      ts.isVariableDeclaration(node.parent) &&
      ts.isIdentifier(node.parent.name) &&
      node.parent.name.text === componentName
    ) {
      comp2 = node;
    }
    ts.forEachChild(node, findComp);
  };
  findComp(sf2);
  if (comp2?.body) walk2(comp2.body);
  if (foundEls.length === 0) return null;

  const wrapStart = Math.min(...foundEls.map((e) => e.getStart(sf2)));
  const wrapEnd = Math.max(...foundEls.map((e) => e.getEnd()));
  const inner = next.slice(wrapStart, wrapEnd);
  const wrapped = `<${ctxName}.Provider value={{ ${ctxProps.join(", ")} }}>${inner}</${ctxName}.Provider>`;
  next = next.slice(0, wrapStart) + wrapped + next.slice(wrapEnd);
  next = ensureReactContextImport(next, contextBlock);

  const fileEntries: MultiFileTransformResult["files"] = [
    {
      path: candidate.filePath,
      newContent: next,
      previousContent: source,
      kind: "modify",
    },
  ];
  const patches = [unifiedDiff(candidate.filePath, source, next)];

  for (const t of targets) {
    const childPath = findChildImportPath(
      sourceFile,
      t.tagName,
      candidate.filePath,
      files,
    );
    if (!childPath || files[childPath] === undefined) continue;
    const childProps = ctxProps.filter((p) => t.propNames.includes(p));
    const patchedChild = patchChildForContext(
      childPath,
      files[childPath]!,
      t.tagName,
      candidate.filePath,
      ctxName,
      childProps,
    );
    if (!patchedChild) return null;
    // Avoid duplicate child patches
    if (fileEntries.some((f) => f.path === childPath)) continue;
    fileEntries.push({
      path: childPath,
      newContent: patchedChild,
      previousContent: files[childPath],
      kind: "modify",
    });
    patches.push(unifiedDiff(childPath, files[childPath]!, patchedChild));
  }

  if (next === source) return null;
  return {
    kind: "multi_file_correct",
    primaryPath: candidate.filePath,
    newContent: next,
    patchUnified: patches.join("\n"),
    files: fileEntries,
    summary: `Introduce ${ctxName} for drilled props (${ctxProps.join(", ")})`,
  };
}
