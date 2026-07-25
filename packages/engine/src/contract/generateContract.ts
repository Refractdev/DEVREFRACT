import type {
  ArchitectureContract,
  Posture,
} from "@devrefract/shared";
import {
  ARCHITECTURE_CONTRACT_PATH,
  ARCHITECTURE_CONTRACT_SCHEMA_VERSION,
} from "@devrefract/shared";
import type { CodeGraph, ModuleLayer } from "../graph/index.js";
import type { RepositoryUnderstanding } from "../understanding/types.js";
import { SIGNATURE_CATALOG, CATALOG_VERSION } from "../signatures/catalog.js";
import { ENGINE_VERSION } from "../version.js";

export interface GenerateContractInput {
  understanding: RepositoryUnderstanding;
  graph: CodeGraph;
  posture?: Posture;
  repositoryId?: string;
  /** Override document version (default: "1") */
  version?: string;
  generatedAt?: string;
}

const DEFAULT_BOUNDARIES: ArchitectureContract["boundaries"] = [
  {
    fromLayer: "ui",
    toLayer: "api",
    rule: "forbid",
    note: "UI must not import API/domain modules directly",
  },
  {
    fromLayer: "ui",
    toLayer: "util",
    rule: "allow",
  },
  {
    fromLayer: "hook",
    toLayer: "api",
    rule: "allow",
  },
  {
    fromLayer: "api",
    toLayer: "util",
    rule: "allow",
  },
];

/**
 * Derive an Architecture Contract from Understanding + graph layers + catalog.
 */
export function generateArchitectureContract(
  input: GenerateContractInput,
): ArchitectureContract {
  const posture = input.posture ?? "balanced";
  const layers = new Set<ModuleLayer>(
    Object.values(input.graph.layers) as ModuleLayer[],
  );

  const boundaries = DEFAULT_BOUNDARIES.filter(
    (b) =>
      b.fromLayer === "*" ||
      b.toLayer === "*" ||
      layers.has(b.fromLayer as ModuleLayer) ||
      layers.has(b.toLayer as ModuleLayer) ||
      // Keep default ui→api forbid even if layers sparse
      (b.fromLayer === "ui" && b.toLayer === "api"),
  );

  const deps = input.understanding.repositoryMap.dependencies;
  const allowedDependencies = deps.present
    ? [...deps.dependencies].sort()
    : [];

  const activeSignatures = SIGNATURE_CATALOG.map((s) => s.id);

  const structuralRules: ArchitectureContract["structuralRules"] = [
    {
      id: "layer_boundaries",
      description: "Enforce module-layer import boundaries from this contract",
      signatureIds: ["layer_violation", "architecture_contract_violation"],
    },
    {
      id: "active_catalog",
      description: "Report Signatures listed in activeSignatures",
      signatureIds: activeSignatures,
    },
  ];

  const notes: string[] = [];
  if (!deps.present) {
    notes.push("package.json absent — allowedDependencies left empty");
  }
  if (layers.size === 0) {
    notes.push("No layer heuristics inferred — default ui→api forbid retained");
  }

  return {
    version: input.version ?? "1",
    schemaVersion: ARCHITECTURE_CONTRACT_SCHEMA_VERSION,
    generatedAt: input.generatedAt ?? new Date().toISOString(),
    posture,
    catalogVersion: CATALOG_VERSION,
    engineVersion: ENGINE_VERSION,
    activeSignatures,
    boundaries,
    allowedDependencies,
    forbiddenDependencies: [],
    structuralRules,
    metadata: {
      repositoryId: input.repositoryId,
      source: "generated",
      notes: notes.length > 0 ? notes : undefined,
      contractPath: ARCHITECTURE_CONTRACT_PATH,
      frameworkIds: input.understanding.repositoryMap.frameworks.map((f) => f.id),
    },
  };
}

/** Re-export for callers that need the path constant from engine */
export type { ArchitectureContract };
