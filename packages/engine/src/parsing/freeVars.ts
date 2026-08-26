import ts from "typescript";

export const VALUE_BUILTINS = new Set([
  "undefined",
  "null",
  "true",
  "false",
  "NaN",
  "Infinity",
  "console",
  "window",
  "document",
  "Math",
  "JSON",
  "Object",
  "Array",
  "String",
  "Number",
  "Boolean",
  "Error",
  "Promise",
  "Set",
  "Map",
  "Date",
  "RegExp",
  "parseInt",
  "parseFloat",
  "isNaN",
  "setTimeout",
  "clearTimeout",
  "setInterval",
  "clearInterval",
  "fetch",
  "axios",
  "AbortController",
  "URL",
  "URLSearchParams",
  "React",
]);

/** React setState setters and similar — not required as extracted params. */
export function isIgnoredReactiveName(name: string): boolean {
  return /^set[A-Z]/.test(name) || name === "dispatch";
}

export function addBindingNames(name: ts.BindingName, into: Set<string>): void {
  if (ts.isIdentifier(name)) {
    into.add(name.text);
  } else if (ts.isObjectBindingPattern(name) || ts.isArrayBindingPattern(name)) {
    for (const el of name.elements) {
      if (ts.isBindingElement(el)) {
        addBindingNames(el.name, into);
      }
    }
  }
}

export function addParameterNames(
  params: readonly ts.ParameterDeclaration[],
  into: Set<string>,
): void {
  for (const p of params) {
    addBindingNames(p.name, into);
  }
}

function isTypeOnlyNode(node: ts.Node): boolean {
  return (
    ts.isTypeNode(node) ||
    ts.isTypeElement(node) ||
    ts.isTypeParameterDeclaration(node) ||
    ts.isTypeAliasDeclaration(node) ||
    ts.isInterfaceDeclaration(node)
  );
}

/**
 * Collect free value-space identifiers in a node.
 * Skips type-space, object keys, property names (`JSON.stringify` → JSON only),
 * and builtins including `JSON`.
 */
export function collectFreeRefs(
  body: ts.Node,
  rootIgnore: Set<string> = new Set(),
): Set<string> {
  const refs = new Set<string>();

  type Scope = Set<string>;
  const scopes: Scope[] = [new Set(rootIgnore)];

  const isIgnored = (name: string): boolean => {
    if (VALUE_BUILTINS.has(name) || isIgnoredReactiveName(name)) return true;
    for (let i = scopes.length - 1; i >= 0; i--) {
      if (scopes[i]!.has(name)) return true;
    }
    return false;
  };

  const visit = (node: ts.Node): void => {
    if (isTypeOnlyNode(node)) return;

    if (ts.isAsExpression(node) || ts.isTypeAssertionExpression(node)) {
      visit(node.expression);
      return;
    }
    if (ts.isSatisfiesExpression(node)) {
      visit(node.expression);
      return;
    }
    if (ts.isNonNullExpression(node)) {
      visit(node.expression);
      return;
    }

    if (
      ts.isFunctionDeclaration(node) ||
      ts.isFunctionExpression(node) ||
      ts.isArrowFunction(node)
    ) {
      const childScope = new Set<string>();
      addParameterNames(node.parameters, childScope);
      if (ts.isFunctionDeclaration(node) && node.name) {
        childScope.add(node.name.text);
      }
      scopes.push(childScope);
      if (node.body) visit(node.body);
      scopes.pop();
      return;
    }

    if (ts.isVariableDeclaration(node)) {
      addBindingNames(node.name, scopes[scopes.length - 1]!);
      if (node.initializer) visit(node.initializer);
      return;
    }

    if (ts.isPropertyAccessExpression(node)) {
      visit(node.expression);
      return;
    }

    if (ts.isElementAccessExpression(node)) {
      visit(node.expression);
      if (node.argumentExpression) visit(node.argumentExpression);
      return;
    }

    if (ts.isPropertyAssignment(node)) {
      visit(node.initializer);
      return;
    }

    if (ts.isShorthandPropertyAssignment(node)) {
      if (!isIgnored(node.name.text)) refs.add(node.name.text);
      return;
    }

    if (ts.isIdentifier(node)) {
      const parent = node.parent;
      if (
        (ts.isVariableDeclaration(parent) && parent.name === node) ||
        (ts.isParameter(parent) && parent.name === node) ||
        (ts.isFunctionDeclaration(parent) && parent.name === node) ||
        (ts.isBindingElement(parent) && parent.name === node)
      ) {
        return;
      }
      if (!isIgnored(node.text)) {
        refs.add(node.text);
      }
      return;
    }

    ts.forEachChild(node, visit);
  };

  visit(body);
  return refs;
}

function typeFromTypeNode(type: ts.TypeNode | undefined, sourceFile: ts.SourceFile): string | undefined {
  if (!type) return undefined;
  const text = type.getText(sourceFile).trim();
  return text.length > 0 ? text : undefined;
}

function typeFromObjectTypeLiteral(
  type: ts.TypeNode,
  name: string,
  sourceFile: ts.SourceFile,
): string | undefined {
  if (!ts.isTypeLiteralNode(type)) return undefined;
  for (const member of type.members) {
    if (
      ts.isPropertySignature(member) &&
      member.name &&
      ts.isIdentifier(member.name) &&
      member.name.text === name
    ) {
      return typeFromTypeNode(member.type, sourceFile);
    }
  }
  return undefined;
}

function typeFromUseState(
  initializer: ts.Expression | undefined,
  sourceFile: ts.SourceFile,
): { typeText?: string; initIdent?: string } {
  if (!initializer || !ts.isCallExpression(initializer)) return {};
  const callee = initializer.expression;
  const isUseState =
    (ts.isIdentifier(callee) && callee.text === "useState") ||
    (ts.isPropertyAccessExpression(callee) &&
      ts.isIdentifier(callee.name) &&
      callee.name.text === "useState");
  if (!isUseState) return {};
  const typeText = initializer.typeArguments?.[0]
    ? typeFromTypeNode(initializer.typeArguments[0], sourceFile)
    : undefined;
  const arg = initializer.arguments[0];
  const initIdent = arg && ts.isIdentifier(arg) ? arg.text : undefined;
  return { typeText, initIdent };
}

function moduleConstType(
  sourceFile: ts.SourceFile,
  name: string,
): string | undefined {
  for (const stmt of sourceFile.statements) {
    if (!ts.isVariableStatement(stmt)) continue;
    for (const decl of stmt.declarationList.declarations) {
      if (ts.isIdentifier(decl.name) && decl.name.text === name) {
        return typeFromTypeNode(decl.type, sourceFile);
      }
    }
  }
  return undefined;
}

/**
 * Best-effort TypeScript type text for a value binding visible at `atPos`.
 * Used so extracted params are `Cart | null` rather than `JSON: string`.
 */
export function inferIdentifierTypeText(
  sourceFile: ts.SourceFile,
  name: string,
  atPos: number,
): string | undefined {
  let found: string | undefined;

  const considerBinding = (
    binding: ts.BindingName,
    type: ts.TypeNode | undefined,
    initializer?: ts.Expression,
  ) => {
    if (ts.isIdentifier(binding) && binding.text === name) {
      const annotated = typeFromTypeNode(type, sourceFile);
      if (annotated) {
        found = annotated;
        return;
      }
      const fromState = typeFromUseState(initializer, sourceFile);
      if (fromState.typeText) {
        found = fromState.typeText;
        return;
      }
      if (fromState.initIdent) {
        const aliased = moduleConstType(sourceFile, fromState.initIdent);
        if (aliased) found = aliased;
      }
      return;
    }
    if (ts.isObjectBindingPattern(binding) || ts.isArrayBindingPattern(binding)) {
      const fromState = typeFromUseState(initializer, sourceFile);
      for (const el of binding.elements) {
        if (!ts.isBindingElement(el)) continue;
        if (ts.isIdentifier(el.name) && el.name.text === name) {
          if (ts.isObjectBindingPattern(binding) && type) {
            const prop = typeFromObjectTypeLiteral(type, name, sourceFile);
            if (prop) {
              found = prop;
              return;
            }
          }
          if (fromState.typeText) {
            found = fromState.typeText;
            return;
          }
          if (fromState.initIdent) {
            const aliased = moduleConstType(sourceFile, fromState.initIdent);
            if (aliased) found = aliased;
          }
        }
      }
    }
  };

  const visit = (node: ts.Node): void => {
    const start = node.getStart(sourceFile);
    const end = node.getEnd();
    const contains = atPos >= start && atPos <= end;

    if (
      (ts.isFunctionDeclaration(node) ||
        ts.isFunctionExpression(node) ||
        ts.isArrowFunction(node) ||
        ts.isMethodDeclaration(node)) &&
      contains
    ) {
      for (const p of node.parameters) {
        considerBinding(p.name, p.type);
      }
    }

    if (
      ts.isVariableStatement(node) &&
      node.getStart(sourceFile) <= atPos
    ) {
      for (const d of node.declarationList.declarations) {
        considerBinding(d.name, d.type, d.initializer);
      }
    }

    if (!contains && node !== sourceFile) return;
    ts.forEachChild(node, visit);
  };

  visit(sourceFile);
  return found;
}

export function paramTypeAnnotation(
  sourceFile: ts.SourceFile,
  name: string,
  atPos: number,
): string {
  return inferIdentifierTypeText(sourceFile, name, atPos) ?? "unknown";
}
