/**
 * Architecture Contract — versioned structural law checked into the repo.
 * Path: `.refract/architecture.lock` (YAML).
 *
 * Product Posture remains `relaxed | balanced | strict`.
 * YAML may use aliases: observe→relaxed, guard→balanced.
 */

import type { Posture } from "../ontology/enums.js";

/** Canonical on-disk path for the Architecture Contract */
export const ARCHITECTURE_CONTRACT_PATH = ".refract/architecture.lock";

/** Schema version for ArchitectureContract documents */
export const ARCHITECTURE_CONTRACT_SCHEMA_VERSION = "1.0.0";

/** Future export targets (adapters stubbed; not implemented yet) */
export type ContractExportTarget = "cursor" | "claude" | "codex" | "mcp";

export type BoundaryRuleKind = "allow" | "forbid";

export interface ContractBoundary {
  /** Source module layer (ui | hook | api | util | other | *) */
  fromLayer: string;
  /** Target module layer */
  toLayer: string;
  rule: BoundaryRuleKind;
  /** Optional human note */
  note?: string;
}

export interface ContractStructuralRule {
  id: string;
  description: string;
  /** Signature ids this rule activates, if any */
  signatureIds?: string[];
}

export interface ArchitectureContractMetadata {
  repositoryId?: string;
  source?: "generated" | "hand_authored" | "merged";
  notes?: string[];
  [key: string]: unknown;
}

/**
 * Versioned architecture contract stored at ARCHITECTURE_CONTRACT_PATH.
 */
export interface ArchitectureContract {
  /** Document version (bumped on generate/update) */
  version: string;
  schemaVersion: string;
  generatedAt: string;
  /** Product posture (normalized; never observe/guard in written form) */
  posture: Posture;
  catalogVersion: string;
  engineVersion: string;
  /** Signature ids enforced / reported under this contract */
  activeSignatures: string[];
  /** Layer boundary rules */
  boundaries: ContractBoundary[];
  /** npm package names (or path prefixes) explicitly allowed */
  allowedDependencies: string[];
  /** npm package names (or path prefixes) explicitly forbidden */
  forbiddenDependencies: string[];
  structuralRules: ContractStructuralRule[];
  metadata: ArchitectureContractMetadata;
}

export type ContractViolationSeverity = "low" | "medium" | "high";

export interface ContractViolationEvidence {
  kind: "boundary" | "dependency" | "signature" | "parse" | "rule";
  summary: string;
  sources?: Array<{ kind: string; detail: string }>;
}

/** One violation of an Architecture Contract against a HEAD */
export interface ContractViolation {
  ruleId: string;
  severity: ContractViolationSeverity;
  message: string;
  evidence: ContractViolationEvidence;
  filePath?: string;
  fromModule?: string;
  toModule?: string;
}

const POSTURE_ALIASES: Record<string, Posture> = {
  observe: "relaxed",
  guard: "balanced",
  relaxed: "relaxed",
  balanced: "balanced",
  strict: "strict",
};

/**
 * Normalize YAML / user posture strings to product Posture.
 * Unknown values fall back to balanced (G1 default).
 */
export function normalizeContractPosture(raw: unknown): Posture {
  if (typeof raw !== "string") return "balanced";
  const key = raw.trim().toLowerCase();
  return POSTURE_ALIASES[key] ?? "balanced";
}

/** True when raw used an alias rather than product vocabulary */
export function isContractPostureAlias(raw: unknown): boolean {
  if (typeof raw !== "string") return false;
  const key = raw.trim().toLowerCase();
  return key === "observe" || key === "guard";
}
