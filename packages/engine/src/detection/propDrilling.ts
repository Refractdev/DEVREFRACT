import ts from "typescript";
import { lineOf, type ParsedFile } from "../parsing/index.js";
import type { StructuralModel } from "../structural/index.js";
import type { DetectorCandidate } from "../types.js";

const FORWARD_MIN = 3;

function propNamesFromParams(params: readonly ts.ParameterDeclaration[]): string[] {
  const names: string[] = [];
  for (const p of params) {
    if (ts.isIdentifier(p.name)) names.push(p.name.text);
    else if (ts.isObjectBindingPattern(p.name)) {
      for (const el of p.name.elements) {
        if (ts.isBindingElement(el) && ts.isIdentifier(el.name)) {
          names.push(el.name.text);
        }
      }
    }
  }
  return names;
}

function isBindingName(n: ts.Identifier): boolean {
  const parent = n.parent;
  if (ts.isParameter(parent) && parent.name === n) return true;
  if (ts.isVariableDeclaration(parent) && parent.name === n) return true;
  if (ts.isFunctionDeclaration(parent) && parent.name === n) return true;
  if (ts.isBindingElement(parent) && parent.name === n) return true;
  return false;
}

function jsxTagName(attr: ts.JsxAttribute, sourceFile: ts.SourceFile): string | undefined {
  const attrs = attr.parent;
  if (!attrs || !ts.isJsxAttributes(attrs)) return undefined;
  const open = attrs.parent;
  if (ts.isJsxOpeningElement(open) || ts.isJsxSelfClosingElement(open)) {
    return open.tagName.getText(sourceFile);
  }
  return undefined;
}

/**
 * Classic drill forward: PascalCaseChild prop={prop} (attr name matches id).
 * Ignores DOM tags and Provider value={{ ... }} object fields.
 */
function isClassicComponentForward(
  id: ts.Identifier,
  sourceFile: ts.SourceFile,
): boolean {
  let cur: ts.Node | undefined = id.parent;
  while (cur && !ts.isJsxAttribute(cur)) {
    if (ts.isJsxSpreadAttribute(cur)) return false;
    cur = cur.parent;
  }
  if (!cur || !ts.isJsxAttribute(cur) || !ts.isIdentifier(cur.name)) {
    return false;
  }
  if (cur.name.text !== id.text) return false;
  const tag = jsxTagName(cur, sourceFile);
  if (!tag || !/^[A-Z]/.test(tag.split(".").pop() ?? tag)) return false;
  if (tag.endsWith(".Provider") || cur.name.text === "value") {
    // value={x} on Provider is not prop drilling forward of x
    if (cur.name.text === "value") return false;
  }
  return true;
}

function isInsideJsxAttribute(node: ts.Node): boolean {
  let cur: ts.Node | undefined = node;
  while (cur) {
    if (ts.isJsxAttribute(cur)) return true;
    cur = cur.parent;
  }
  return false;
}

/**
 * Prop drilling: component receives ≥3 props and only forwards them
 * to PascalCase children as matching JSX attrs (prop={prop}).
 */
export function detectPropDrilling(
  files: ParsedFile[],
  structural: StructuralModel,
): DetectorCandidate[] {
  const out: DetectorCandidate[] = [];
  const componentKeys = new Set(
    structural.functions
      .filter((f) => f.kind === "component")
      .map((f) => `${f.filePath}::${f.name}`),
  );

  for (const { filePath, sourceFile } of files) {
    const consider = (
      name: string,
      fnNode: ts.FunctionLikeDeclaration,
    ) => {
      if (!fnNode.body || !componentKeys.has(`${filePath}::${name}`)) return;
      const props = propNamesFromParams(fnNode.parameters);
      if (props.length < FORWARD_MIN) return;

      const forwardIds = new Set<string>();
      const otherIds = new Set<string>();

      const walk = (n: ts.Node) => {
        if (ts.isIdentifier(n) && !isBindingName(n)) {
          if (isClassicComponentForward(n, sourceFile)) {
            forwardIds.add(n.text);
          } else if (isInsideJsxAttribute(n)) {
            // e.g. value={{ user }} on Provider, or DOM attrs — not drill forward
          } else {
            otherIds.add(n.text);
          }
        }
        ts.forEachChild(n, walk);
      };
      walk(fnNode.body);

      const forwarded = props.filter(
        (p) => forwardIds.has(p) && !otherIds.has(p),
      );
      if (forwarded.length >= FORWARD_MIN) {
        out.push({
          detectorId: "propDrilling",
          filePath,
          startLine: lineOf(sourceFile, fnNode.getStart(sourceFile)),
          endLine: lineOf(sourceFile, fnNode.getEnd()),
          localKey: `${name}:${forwarded.sort().join(",")}`,
          details: { forwardedProps: forwarded },
        });
      }
    };

    const visit = (node: ts.Node) => {
      if (ts.isFunctionDeclaration(node) && node.name) {
        consider(node.name.text, node);
      } else if (ts.isFunctionExpression(node) || ts.isArrowFunction(node)) {
        const parent = node.parent;
        if (ts.isVariableDeclaration(parent) && ts.isIdentifier(parent.name)) {
          consider(parent.name.text, node);
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(sourceFile);
  }

  return out;
}
