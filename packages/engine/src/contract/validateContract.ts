import type {
  ArchitectureContract,
  ContractViolation,
} from "@devrefract/shared";
import type { CodeGraph, ModuleLayer } from "../graph/index.js";
import type { RepositoryUnderstanding } from "../understanding/types.js";

export interface ValidateContractInput {
  contract: ArchitectureContract;
  graph: CodeGraph;
  understanding: RepositoryUnderstanding;
}

function layerOf(graph: CodeGraph, path: string): ModuleLayer {
  return graph.layers[path] ?? "other";
}

function matchesLayer(ruleLayer: string, actual: ModuleLayer): boolean {
  return ruleLayer === "*" || ruleLayer === actual;
}

/**
 * Validate repository HEAD against an Architecture Contract.
 * Produces violations with evidence (boundaries + forbidden deps).
 */
export function validateAgainstContract(
  input: ValidateContractInput,
): ContractViolation[] {
  const { contract, graph, understanding } = input;
  const violations: ContractViolation[] = [];

  const forbidRules = contract.boundaries.filter((b) => b.rule === "forbid");
  const allowRules = contract.boundaries.filter((b) => b.rule === "allow");

  for (const edge of graph.edges) {
    if (edge.kind !== "imports") continue;
    const from = layerOf(graph, edge.fromFile);
    const to = layerOf(graph, edge.to);

    for (const rule of forbidRules) {
      if (matchesLayer(rule.fromLayer, from) && matchesLayer(rule.toLayer, to)) {
        // If an explicit allow overrides, skip
        const allowed = allowRules.some(
          (a) =>
            matchesLayer(a.fromLayer, from) && matchesLayer(a.toLayer, to),
        );
        if (allowed) continue;

        violations.push({
          ruleId: `boundary_forbid_${rule.fromLayer}_${rule.toLayer}`,
          severity: "high",
          message:
            rule.note ??
            `Forbidden boundary: ${from} → ${to} (${edge.fromFile} imports ${edge.to})`,
          evidence: {
            kind: "boundary",
            summary: `${edge.fromFile} (${from}) imports ${edge.to} (${to})`,
            sources: [
              { kind: "graph", detail: "imports edge" },
              { kind: "contract", detail: `forbid ${rule.fromLayer}→${rule.toLayer}` },
            ],
          },
          filePath: edge.fromFile,
          fromModule: edge.fromFile,
          toModule: edge.to,
        });
      }
    }
  }

  const deps = understanding.repositoryMap.dependencies;
  if (deps.present && contract.forbiddenDependencies.length > 0) {
    const installed = new Set([
      ...deps.dependencies,
      ...deps.devDependencies,
      ...deps.peerDependencies,
    ]);
    for (const forbidden of contract.forbiddenDependencies) {
      if (installed.has(forbidden)) {
        violations.push({
          ruleId: `forbidden_dependency_${forbidden}`,
          severity: "medium",
          message: `Forbidden dependency present: ${forbidden}`,
          evidence: {
            kind: "dependency",
            summary: `${forbidden} listed in package.json but forbidden by contract`,
            sources: [{ kind: "manifest", detail: "package.json" }],
          },
          filePath: "package.json",
        });
      }
    }
  }

  // When allowedDependencies is non-empty, warn on unexpected prod deps
  if (
    deps.present &&
    contract.allowedDependencies.length > 0 &&
    contract.metadata.source === "hand_authored"
  ) {
    const allowed = new Set(contract.allowedDependencies);
    for (const dep of deps.dependencies) {
      if (!allowed.has(dep)) {
        violations.push({
          ruleId: `unlisted_dependency_${dep}`,
          severity: "low",
          message: `Dependency not in allowedDependencies: ${dep}`,
          evidence: {
            kind: "dependency",
            summary: `${dep} is installed but not listed in contract.allowedDependencies`,
            sources: [{ kind: "manifest", detail: "package.json" }],
          },
          filePath: "package.json",
        });
      }
    }
  }

  return violations;
}
