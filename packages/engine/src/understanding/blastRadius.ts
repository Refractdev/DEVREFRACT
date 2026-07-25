import type { UnderstandingGraph } from "./types.js";
import type { BlastRadius } from "./types.js";

const DEFAULT_TRANSITIVE_CAP = 40;

/**
 * Compute blast radius for a module — foundation for multi-file Correct / Restructure.
 */
export function computeBlastRadius(
  filePath: string,
  graph: UnderstandingGraph,
  options: { transitiveCap?: number } = {},
): BlastRadius {
  const cap = options.transitiveCap ?? DEFAULT_TRANSITIVE_CAP;
  const moduleSet = new Set(graph.modules);

  if (!moduleSet.has(filePath)) {
    return {
      filePath,
      direct: [],
      transitive: [],
      confidence: 0,
      grade: "unknown",
    };
  }

  const direct = new Set<string>();

  for (const e of graph.codeGraph.edges) {
    if (e.kind !== "imports") continue;
    if (e.fromFile === filePath && moduleSet.has(e.to)) {
      direct.add(e.to);
    }
    if (e.to === filePath && moduleSet.has(e.fromFile)) {
      direct.add(e.fromFile);
    }
  }

  // Also use reverse index
  for (const importer of graph.importedBy[filePath] ?? []) {
    direct.add(importer);
  }

  const transitive = new Set<string>(direct);
  const queue = [...direct];
  while (queue.length > 0 && transitive.size < cap) {
    const current = queue.shift()!;
    for (const e of graph.codeGraph.edges) {
      if (e.kind !== "imports") continue;
      let next: string | undefined;
      if (e.fromFile === current && moduleSet.has(e.to)) next = e.to;
      if (e.to === current && moduleSet.has(e.fromFile)) next = e.fromFile;
      if (next && next !== filePath && !transitive.has(next)) {
        transitive.add(next);
        queue.push(next);
      }
    }
    for (const importer of graph.importedBy[current] ?? []) {
      if (importer !== filePath && !transitive.has(importer)) {
        transitive.add(importer);
        queue.push(importer);
      }
    }
  }

  const directList = [...direct].sort();
  const transitiveList = [...transitive].sort();
  const grade =
    directList.length > 0 ? "proven" : ("qualified" as const);
  const confidence =
    directList.length > 0 ? Math.min(95, 70 + directList.length * 5) : 40;

  return {
    filePath,
    direct: directList,
    transitive: transitiveList,
    confidence,
    grade,
  };
}
