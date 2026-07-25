import type { ParsedFile } from "../parsing/index.js";
import type { CodeGraph } from "../graph/index.js";
import type { DetectorCandidate } from "../types.js";

/**
 * UI layer importing API/domain modules (path ownership heuristic).
 */
export function detectLayerViolation(
  _files: ParsedFile[],
  graph: CodeGraph,
): DetectorCandidate[] {
  const out: DetectorCandidate[] = [];

  for (const edge of graph.edges) {
    if (edge.kind !== "imports") continue;
    const fromLayer = graph.layers[edge.fromFile] ?? "other";
    const toLayer =
      graph.layers[edge.to] ??
      (/\/(api|services|domain)\//i.test(edge.to) ? "api" : "other");

    if (fromLayer === "ui" && toLayer === "api") {
      out.push({
        detectorId: "layerViolation",
        filePath: edge.fromFile,
        startLine: 1,
        endLine: 1,
        localKey: `import:${edge.to}`,
      });
    }
  }

  return out;
}
