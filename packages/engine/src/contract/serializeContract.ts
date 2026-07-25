import { parse, stringify } from "yaml";
import {
  ARCHITECTURE_CONTRACT_PATH,
  ARCHITECTURE_CONTRACT_SCHEMA_VERSION,
  normalizeContractPosture,
  type ArchitectureContract,
  type ContractBoundary,
  type ContractStructuralRule,
} from "@devrefract/shared";

export { ARCHITECTURE_CONTRACT_PATH };

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === "string");
}

function asBoundaries(value: unknown): ContractBoundary[] {
  if (!Array.isArray(value)) return [];
  const out: ContractBoundary[] = [];
  for (const row of value) {
    if (!row || typeof row !== "object") continue;
    const r = row as Record<string, unknown>;
    const fromLayer = typeof r.fromLayer === "string" ? r.fromLayer : null;
    const toLayer = typeof r.toLayer === "string" ? r.toLayer : null;
    const rule = r.rule === "allow" || r.rule === "forbid" ? r.rule : null;
    if (!fromLayer || !toLayer || !rule) continue;
    out.push({
      fromLayer,
      toLayer,
      rule,
      note: typeof r.note === "string" ? r.note : undefined,
    });
  }
  return out;
}

function asStructuralRules(value: unknown): ContractStructuralRule[] {
  if (!Array.isArray(value)) return [];
  const out: ContractStructuralRule[] = [];
  for (const row of value) {
    if (!row || typeof row !== "object") continue;
    const r = row as Record<string, unknown>;
    if (typeof r.id !== "string" || typeof r.description !== "string") continue;
    out.push({
      id: r.id,
      description: r.description,
      signatureIds: asStringArray(r.signatureIds),
    });
  }
  return out;
}

/** Parse YAML text into ArchitectureContract (throws on fatal YAML errors). */
export function parseContractFromYaml(yamlText: string): ArchitectureContract {
  const raw = parse(yamlText) as unknown;
  if (!raw || typeof raw !== "object") {
    throw new Error("Architecture contract YAML must be a mapping");
  }
  const doc = raw as Record<string, unknown>;
  const posture = normalizeContractPosture(doc.posture);
  const metadata =
    doc.metadata && typeof doc.metadata === "object"
      ? (doc.metadata as ArchitectureContract["metadata"])
      : { source: "hand_authored" as const };

  return {
    version:
      typeof doc.version === "string" && doc.version.length > 0
        ? doc.version
        : "1",
    schemaVersion:
      typeof doc.schemaVersion === "string"
        ? doc.schemaVersion
        : ARCHITECTURE_CONTRACT_SCHEMA_VERSION,
    generatedAt:
      typeof doc.generatedAt === "string"
        ? doc.generatedAt
        : new Date(0).toISOString(),
    posture,
    catalogVersion:
      typeof doc.catalogVersion === "string" ? doc.catalogVersion : "unknown",
    engineVersion:
      typeof doc.engineVersion === "string" ? doc.engineVersion : "unknown",
    activeSignatures: asStringArray(doc.activeSignatures),
    boundaries: asBoundaries(doc.boundaries),
    allowedDependencies: asStringArray(doc.allowedDependencies),
    forbiddenDependencies: asStringArray(doc.forbiddenDependencies),
    structuralRules: asStructuralRules(doc.structuralRules),
    metadata,
  };
}

/** Serialize ArchitectureContract to stable YAML. */
export function serializeContractToYaml(contract: ArchitectureContract): string {
  const doc = {
    version: contract.version,
    schemaVersion: contract.schemaVersion,
    generatedAt: contract.generatedAt,
    posture: contract.posture,
    catalogVersion: contract.catalogVersion,
    engineVersion: contract.engineVersion,
    activeSignatures: contract.activeSignatures,
    boundaries: contract.boundaries,
    allowedDependencies: contract.allowedDependencies,
    forbiddenDependencies: contract.forbiddenDependencies,
    structuralRules: contract.structuralRules,
    metadata: contract.metadata,
  };
  return stringify(doc, {
    lineWidth: 100,
    defaultStringType: "PLAIN",
    defaultKeyType: "PLAIN",
  });
}
