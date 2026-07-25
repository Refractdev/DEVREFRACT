import { createHash } from "node:crypto";
import ts from "typescript";
import { lineOf, type ParsedFile } from "../parsing/index.js";
import type { DetectorCandidate } from "../types.js";
import {
  analyzeFunctionPurity,
  paramNamesFromSignature,
} from "../validation/purity.js";

function normalizeBody(node: ts.Node, sourceFile: ts.SourceFile): string {
  const text = node.getText(sourceFile);
  return text.replace(/\s+/g, " ").trim();
}

function functionEntries(
  sourceFile: ts.SourceFile,
): Array<{
  name: string;
  body: ts.Node;
  start: number;
  end: number;
  params: readonly ts.ParameterDeclaration[];
}> {
  const out: Array<{
    name: string;
    body: ts.Node;
    start: number;
    end: number;
    params: readonly ts.ParameterDeclaration[];
  }> = [];

  const visit = (node: ts.Node) => {
    if (ts.isFunctionDeclaration(node) && node.name && node.body) {
      out.push({
        name: node.name.text,
        body: node.body,
        start: node.getStart(sourceFile),
        end: node.getEnd(),
        params: node.parameters,
      });
    } else if (
      (ts.isFunctionExpression(node) || ts.isArrowFunction(node)) &&
      node.body
    ) {
      const parent = node.parent;
      if (ts.isVariableDeclaration(parent) && ts.isIdentifier(parent.name)) {
        out.push({
          name: parent.name.text,
          body: node.body,
          start: node.getStart(sourceFile),
          end: node.getEnd(),
          params: node.parameters,
        });
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return out;
}

/**
 * Near-duplicate helpers. Same-module + pure → Correct eligible.
 * Impure or ambiguous → still detected (Advise).
 */
export function detectDuplicateLogic(files: ParsedFile[]): DetectorCandidate[] {
  const buckets = new Map<
    string,
    Array<{
      filePath: string;
      name: string;
      start: number;
      end: number;
      sourceFile: ts.SourceFile;
      body: ts.Node;
      params: readonly ts.ParameterDeclaration[];
    }>
  >();

  for (const { filePath, sourceFile } of files) {
    for (const fn of functionEntries(sourceFile)) {
      const norm = normalizeBody(fn.body, sourceFile);
      if (norm.length < 40) continue;
      const hash = createHash("sha256").update(norm).digest("hex").slice(0, 16);
      let list = buckets.get(hash);
      if (!list) {
        list = [];
        buckets.set(hash, list);
      }
      list.push({
        filePath,
        name: fn.name,
        start: fn.start,
        end: fn.end,
        sourceFile,
        body: fn.body,
        params: fn.params,
      });
    }
  }

  const out: DetectorCandidate[] = [];
  for (const [hash, list] of buckets) {
    if (list.length < 2) continue;
    const sorted = [...list].sort((a, b) =>
      `${a.filePath}:${a.name}`.localeCompare(`${b.filePath}:${b.name}`),
    );
    const canonical = sorted[0]!;
    for (const dup of sorted.slice(1)) {
      const purity = analyzeFunctionPurity(
        dup.body,
        dup.sourceFile,
        paramNamesFromSignature(dup.params),
      );
      const canonPurity = analyzeFunctionPurity(
        canonical.body,
        canonical.sourceFile,
        paramNamesFromSignature(canonical.params),
      );
      const isPure = purity.pure && canonPurity.pure;
      out.push({
        detectorId: "duplicateLogic",
        filePath: dup.filePath,
        startLine: lineOf(dup.sourceFile, dup.start),
        endLine: lineOf(dup.sourceFile, dup.end),
        localKey: `${hash}:${dup.name}`,
        details: {
          duplicateOf: {
            filePath: canonical.filePath,
            name: canonical.name,
          },
          sameModule: dup.filePath === canonical.filePath,
          isPure,
          purityReasons: [...purity.reasons, ...canonPurity.reasons],
        },
      });
    }
  }
  return out;
}
