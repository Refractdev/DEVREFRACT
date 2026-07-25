import type { FileMap } from "../types.js";
import type { ParsedFile } from "../parsing/index.js";
import type { StructuralModel } from "../structural/index.js";
import type { CodeGraph } from "../graph/index.js";
import { buildRepositoryMap } from "./repositoryMap.js";
import { buildUnderstandingGraph } from "./graphEnrichment.js";
import { inferOwnership } from "./ownership.js";
import { discoverDomains } from "./domains.js";
import type {
  RepositoryUnderstanding,
  UnderstandingClaim,
} from "./types.js";

/**
 * Build full repository Understanding from parse + structural + graph.
 * Honest unknowns when FileMap lacks configs or signals are weak.
 */
export function buildUnderstanding(input: {
  files: FileMap;
  parsedFiles: ParsedFile[];
  structural: StructuralModel;
  codeGraph: CodeGraph;
}): RepositoryUnderstanding {
  const graph = buildUnderstandingGraph(
    input.parsedFiles,
    input.structural,
    input.codeGraph,
  );

  const configPaths = Object.keys(input.files).filter(
    (p) =>
      p.endsWith("package.json") ||
      /tsconfig.*\.json$/.test(p) ||
      /\.config\.(ts|js|mjs)$/.test(p),
  );

  const ownership = inferOwnership(
    input.parsedFiles,
    input.structural,
    graph,
    configPaths,
  );

  const codePaths = input.parsedFiles.map((f) => f.filePath);
  const domains = discoverDomains(codePaths, ownership, graph);
  const repositoryMap = buildRepositoryMap(input.files, input.codeGraph);

  const claims: UnderstandingClaim[] = [
    ...repositoryMap.claims,
    {
      claimKey: "dependency_graph",
      grade: graph.edges.some((e) => e.kind === "imports" && e.grade === "proven")
        ? "proven"
        : graph.modules.length > 0
          ? "qualified"
          : "unknown",
      confidence: graph.modules.length > 0 ? 90 : 0,
      note: `${graph.edges.filter((e) => e.kind === "imports").length} import edges; ${graph.exports.length} exports`,
      sources: [{ kind: "ast", detail: "import/export declarations" }],
    },
    {
      claimKey: "ownership_map",
      grade: ownership.some((o) => o.grade === "proven")
        ? "qualified"
        : ownership.some((o) => o.primary !== "unknown")
          ? "qualified"
          : "unknown",
      confidence: ownership.length
        ? Math.round(
            (ownership.filter((o) => o.primary !== "unknown").length /
              ownership.length) *
              100,
          )
        : 0,
      note: "Ownership mixes path heuristics with AST; path-only stays qualified/unknown",
      sources: [
        { kind: "path", detail: "directory conventions" },
        { kind: "ast", detail: "JSX / fetch / business-named calls" },
      ],
    },
    {
      claimKey: "domain_boundaries",
      grade:
        domains.length === 0
          ? "unknown"
          : domains.every((d) => d.grade === "unknown")
            ? "unknown"
            : domains.some((d) => d.grade === "proven")
              ? "qualified"
              : "qualified",
      confidence:
        domains.length === 0
          ? 0
          : Math.round(
              domains.reduce((s, d) => s + d.confidence, 0) / domains.length,
            ),
      note:
        domains.length === 0
          ? "No feature/domain path structure detected — boundaries unknown"
          : `${domains.length} domain area(s) inferred from path structure`,
      sources: [{ kind: "path", detail: "features|domains|modules|pages roots" }],
    },
  ];

  const knownOwnership = ownership.filter((o) => o.primary !== "unknown").length;
  const unknowns: string[] = [];
  if (!repositoryMap.dependencies.present) {
    unknowns.push("dependency_manifest");
  }
  if (domains.length === 0) {
    unknowns.push("domain_boundaries");
  }
  if (repositoryMap.frameworks.length === 0) {
    unknowns.push("frameworks");
  }
  if (knownOwnership === 0) {
    unknowns.push("ownership");
  }

  return {
    repositoryMap,
    graph,
    ownership,
    domains,
    claims,
    summary: {
      moduleCount: graph.modules.length,
      domainCount: domains.length,
      edgeCount: graph.edges.length,
      ownershipKnownRatio:
        ownership.length === 0 ? 0 : knownOwnership / ownership.length,
      unknowns,
    },
  };
}
