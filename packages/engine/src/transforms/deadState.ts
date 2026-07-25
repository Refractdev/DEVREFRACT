import ts from "typescript";
import type { DetectorCandidate, FileMap } from "../types.js";
import { unifiedDiff } from "./diff.js";
import { rewriteWriteOnlyFromCandidate } from "./writeOnlyState.js";
import { createTsSourceFile } from "./ast/source.js";

/**
 * Remove fully unused useState, or rewrite write-only (unread value, used setter) → useRef.
 */
export function transformDeadState(
  files: FileMap,
  candidate: DetectorCandidate,
): { newContent: string; patchUnified: string } | null {
  const info = candidate.details?.deadState;
  if (!info) return null;

  if (!info.setterUnused) {
    return rewriteWriteOnlyFromCandidate(
      files,
      candidate.filePath,
      candidate.startLine,
      info.stateName,
      info.setterName,
    );
  }

  const source = files[candidate.filePath];
  if (source === undefined) return null;

  const sourceFile = createTsSourceFile(candidate.filePath, source);
  let target: ts.VariableStatement | undefined;
  const visit = (node: ts.Node) => {
    if (target) return;
    if (ts.isVariableStatement(node)) {
      const line =
        sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile))
          .line + 1;
      if (line === candidate.startLine) target = node;
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  if (!target) return null;

  const start = target.getFullStart();
  let end = target.getEnd();
  if (source[end] === "\n") end += 1;
  const newContent = source.slice(0, start) + source.slice(end);
  if (newContent === source) return null;
  return {
    newContent,
    patchUnified: unifiedDiff(candidate.filePath, source, newContent),
  };
}
