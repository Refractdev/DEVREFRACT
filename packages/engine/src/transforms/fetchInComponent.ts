import ts from "typescript";
import type { DetectorCandidate, FileMap } from "../types.js";
import { unifiedDiff } from "./diff.js";

/**
 * Conservative fetch_in_component Correct:
 * Only when fetch is inside useEffect in a component — extract a same-file hook
 * that owns the related useState + effect, and call it from the component.
 *
 * Pattern required (single effect, single primary state setter from fetch):
 *   const [x, setX] = useState(...)
 *   useEffect(() => { fetch(...).then(... setX ...) }, deps)
 *
 * Returns null when confidence is insufficient.
 */
export function transformFetchInComponent(
  files: FileMap,
  candidate: DetectorCandidate,
): { newContent: string; patchUnified: string } | null {
  const info = candidate.details?.fetchInComponent;
  if (!info?.extractable || !info.componentName || !info.effectStartLine) {
    return null;
  }

  const source = files[candidate.filePath];
  if (source === undefined) return null;

  const sourceFile = ts.createSourceFile(
    candidate.filePath,
    source,
    ts.ScriptTarget.ES2022,
    true,
    candidate.filePath.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );

  // Find component function
  let componentFn: ts.FunctionLikeDeclaration | undefined;
  let componentName = info.componentName;

  const findComponent = (node: ts.Node) => {
    if (componentFn) return;
    if (ts.isFunctionDeclaration(node) && node.name?.text === componentName) {
      componentFn = node;
      return;
    }
    if (
      (ts.isFunctionExpression(node) || ts.isArrowFunction(node)) &&
      ts.isVariableDeclaration(node.parent) &&
      ts.isIdentifier(node.parent.name) &&
      node.parent.name.text === componentName
    ) {
      componentFn = node;
      return;
    }
    ts.forEachChild(node, findComponent);
  };
  findComponent(sourceFile);
  if (!componentFn?.body || !ts.isBlock(componentFn.body)) return null;

  // Find useEffect at effectStartLine
  let effectCall: ts.CallExpression | undefined;
  const findEffect = (node: ts.Node) => {
    if (effectCall) return;
    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      (node.expression.text === "useEffect" ||
        node.expression.text === "useLayoutEffect")
    ) {
      const line =
        sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile))
          .line + 1;
      if (line === info.effectStartLine) {
        effectCall = node;
        return;
      }
    }
    ts.forEachChild(node, findEffect);
  };
  findEffect(componentFn.body);
  if (!effectCall) return null;

  // Ensure fetch is inside this effect
  const effectText = effectCall.getText(sourceFile);
  if (!/\bfetch\s*\(/.test(effectText) && !/\baxios\b/.test(effectText)) {
    return null;
  }

  // Collect useState declarations in component that appear referenced in effect
  const stateDecls: ts.VariableStatement[] = [];
  for (const stmt of componentFn.body.statements) {
    if (!ts.isVariableStatement(stmt)) continue;
    for (const decl of stmt.declarationList.declarations) {
      if (
        decl.initializer &&
        ts.isCallExpression(decl.initializer) &&
        ts.isIdentifier(decl.initializer.expression) &&
        decl.initializer.expression.text === "useState" &&
        ts.isArrayBindingPattern(decl.name) &&
        decl.name.elements.length >= 2 &&
        ts.isBindingElement(decl.name.elements[1]!) &&
        ts.isIdentifier(decl.name.elements[1]!.name)
      ) {
        const setter = decl.name.elements[1]!.name.text;
        if (effectText.includes(setter)) {
          stateDecls.push(stmt);
        }
      }
    }
  }

  if (stateDecls.length === 0 || stateDecls.length > 3) return null;

  // Refuse dynamic dependency arrays
  const depsArg = effectCall.arguments[1];
  if (
    !depsArg ||
    !ts.isArrayLiteralExpression(depsArg) ||
    !depsArg.elements.every(
      (el) =>
        ts.isIdentifier(el) ||
        (ts.isPropertyAccessExpression(el) && ts.isIdentifier(el.expression)),
    )
  ) {
    return null;
  }

  // Component params → hook args
  const params = componentFn.parameters
    .map((p) => p.getText(sourceFile))
    .join(", ");
  const paramNames: string[] = [];
  for (const p of componentFn.parameters) {
    if (ts.isIdentifier(p.name)) paramNames.push(p.name.text);
    else if (ts.isObjectBindingPattern(p.name)) {
      for (const el of p.name.elements) {
        if (ts.isBindingElement(el) && ts.isIdentifier(el.name)) {
          paramNames.push(el.name.text);
        }
      }
    }
  }

  const hookName = `use${componentName}Data`;
  // Refuse if hook already exists
  if (source.includes(`function ${hookName}`) || source.includes(`const ${hookName}`)) {
    return null;
  }

  const stateBlock = stateDecls.map((s) => s.getText(sourceFile)).join("\n  ");
  const effectBlock = effectCall.getText(sourceFile);

  // Return object of state values
  const stateNames: string[] = [];
  for (const stmt of stateDecls) {
    const decl = stmt.declarationList.declarations[0]!;
    if (
      ts.isArrayBindingPattern(decl.name) &&
      ts.isBindingElement(decl.name.elements[0]!) &&
      ts.isIdentifier(decl.name.elements[0]!.name)
    ) {
      stateNames.push(decl.name.elements[0]!.name.text);
    }
  }

  const hookReturn =
    stateNames.length === 1
      ? `return ${stateNames[0]};`
      : `return { ${stateNames.join(", ")} };`;

  const hookSource = `
function ${hookName}(${params}) {
  ${stateBlock}
  ${effectBlock};
  ${hookReturn}
}
`.trimStart();

  // Remove state decls + effect from component; insert hook call
  const bodyStart = componentFn.body.getStart(sourceFile);
  const bodyEnd = componentFn.body.getEnd();
  const bodyText = source.slice(bodyStart, bodyEnd);

  let newBody = bodyText;
  // Remove state statements (full statement text)
  for (const stmt of stateDecls) {
    const t = stmt.getText(sourceFile);
    newBody = newBody.replace(t, "");
  }
  // Remove effect — may be ExpressionStatement wrapping call
  const effectParent = effectCall.parent;
  const effectStmtText = ts.isExpressionStatement(effectParent)
    ? effectParent.getText(sourceFile)
    : effectCall.getText(sourceFile);
  newBody = newBody.replace(effectStmtText, "");

  const hookCall =
    stateNames.length === 1
      ? `const ${stateNames[0]} = ${hookName}(${paramNames.join(", ")});`
      : `const { ${stateNames.join(", ")} } = ${hookName}(${paramNames.join(", ")});`;

  // Insert after opening brace
  const openIdx = newBody.indexOf("{");
  if (openIdx < 0) return null;
  newBody =
    newBody.slice(0, openIdx + 1) +
    `\n  ${hookCall}\n` +
    newBody.slice(openIdx + 1);

  // Clean extra blank lines
  newBody = newBody.replace(/\n{3,}/g, "\n\n");

  const componentStart = componentFn.getStart(sourceFile);
  const withBody =
    source.slice(0, bodyStart) + newBody + source.slice(bodyEnd);

  const hookInsertPos = componentStart;
  const newContent =
    withBody.slice(0, hookInsertPos) +
    hookSource +
    "\n\n" +
    withBody.slice(hookInsertPos);

  // Ensure useEffect import exists
  let finalContent = newContent;
  if (!/useEffect/.test(finalContent.split("\n").slice(0, 15).join("\n"))) {
    if (/from ["']react["']/.test(finalContent)) {
      finalContent = finalContent.replace(
        /import\s*\{([^}]*)\}\s*from\s*["']react["']/,
        (_m, inner: string) => {
          const parts = inner.split(",").map((s: string) => s.trim()).filter(Boolean);
          if (!parts.includes("useEffect")) parts.push("useEffect");
          return `import { ${parts.join(", ")} } from "react"`;
        },
      );
    } else {
      finalContent = `import { useEffect, useState } from "react";\n` + finalContent;
    }
  }

  return {
    newContent: finalContent,
    patchUnified: unifiedDiff(candidate.filePath, source, finalContent),
  };
}
