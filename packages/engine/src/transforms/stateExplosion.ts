import ts from "typescript";
import type { DetectorCandidate, FileMap } from "../types.js";
import { createTsSourceFile } from "./ast/source.js";
import {
  applyWriteOnlyStateRewrite,
  type WriteOnlyTarget,
} from "./writeOnlyState.js";
import { transformStateExplosionHookExtract } from "./stateExplosionHook.js";
import { unifiedDiff } from "./diff.js";

/**
 * Mechanical state_explosion Correct:
 * 1. Remove fully unused useState hooks
 * 2. Rewrite write-only useState → useRef
 * 3. Else extract contiguous leading useState block into a local hook
 */
export function transformStateExplosion(
  files: FileMap,
  candidate: DetectorCandidate,
): { newContent: string; patchUnified: string } | null {
  const removable = candidate.details?.removableDeadStates ?? [];
  const writeOnly = candidate.details?.writeOnlyStates ?? [];

  if (!removable.length && !writeOnly.length) {
    return transformStateExplosionHookExtract(files, candidate);
  }

  const source = files[candidate.filePath];
  if (source === undefined) return null;

  const sourceFile = createTsSourceFile(candidate.filePath, source);
  let next = source;

  type DeadHook = { start: number; end: number };
  const dead: DeadHook[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isVariableStatement(node)) {
      const line =
        sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile))
          .line + 1;
      if (removable.some((r) => r.startLine === line)) {
        dead.push({
          start: node.getFullStart(),
          end: node.getEnd() + (source[node.getEnd()] === "\n" ? 1 : 0),
        });
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  dead.sort((a, b) => b.start - a.start);
  for (const d of dead) {
    next = next.slice(0, d.start) + next.slice(d.end);
  }

  const writeTargets: WriteOnlyTarget[] = writeOnly.map((w) => ({
    startLine: w.startLine,
    stateName: w.stateName,
    setterName: w.setterName,
  }));

  if (writeTargets.length > 0) {
    const wo = applyWriteOnlyStateRewrite(
      candidate.filePath,
      next,
      writeTargets,
    );
    if (!wo) return null;
    next = wo.newContent;
  }

  if (next === source) return null;
  return {
    newContent: next,
    patchUnified: unifiedDiff(candidate.filePath, source, next),
  };
}
