import type { Act, SignatureRef } from "@devrefract/shared";

/** Catalog slice — structural + Security (F) + Architecture Contract */
export const CATALOG_VERSION = "1.6.0-security-domain-architecture-contract";

export const SIGNATURE_CATALOG: readonly SignatureRef[] = [
  {
    id: "fetch_in_component",
    humanName: "Fetch-in-Component",
    defaultAct: "correct",
    domain: "structural",
  },
  {
    id: "effect_deps_gap",
    humanName: "Effect-Deps-Gap",
    defaultAct: "correct",
    domain: "structural",
  },
  {
    id: "state_explosion",
    humanName: "State-Explosion",
    /** Correct when unused useState hooks can be removed; else descends */
    defaultAct: "correct",
    domain: "structural",
  },
  {
    id: "dead_state",
    humanName: "Dead-State",
    defaultAct: "correct",
    domain: "structural",
  },
  {
    id: "layer_violation",
    humanName: "Layer-Violation",
    /** Correct when an existing services/domain module can replace the import */
    defaultAct: "correct",
    domain: "architecture",
  },
  {
    id: "business_logic_in_ui",
    humanName: "Logic-in-UI",
    /** Catalog Correct when nested pure helpers can be extracted; else descends */
    defaultAct: "correct",
    domain: "architecture",
  },
  {
    id: "prop_drilling",
    humanName: "Prop-Drilling",
    defaultAct: "correct",
    domain: "architecture",
  },
  {
    id: "duplicate_logic",
    humanName: "Duplicate-Logic",
    defaultAct: "correct",
    domain: "structural",
  },
  {
    id: "effect_leak",
    humanName: "Effect-Cleanup-Gap",
    defaultAct: "correct",
    domain: "structural",
  },
  {
    id: "missing_timeout",
    humanName: "Missing-Timeout",
    /** Correct: AbortController + signal + cleanup when effect-local */
    defaultAct: "correct",
    domain: "structural",
  },
  {
    id: "missing_error_boundary",
    humanName: "Missing-Error-Boundary",
    defaultAct: "correct",
    domain: "structural",
  },
  // —— Phase F · Security domain (Advise-first; no CVE spam) ——
  {
    id: "secret_in_source",
    humanName: "Secret-in-Source",
    defaultAct: "advise",
    domain: "security",
  },
  {
    id: "dangerous_code_execution",
    humanName: "Dangerous-Code-Execution",
    defaultAct: "advise",
    domain: "security",
  },
  {
    id: "unsafe_command_execution",
    humanName: "Unsafe-Command-Execution",
    defaultAct: "advise",
    domain: "security",
  },
  {
    id: "sql_injection_risk",
    humanName: "SQL-Injection-Risk",
    defaultAct: "advise",
    domain: "security",
  },
  {
    id: "weak_cryptography",
    humanName: "Weak-Cryptography",
    defaultAct: "advise",
    domain: "security",
  },
  {
    id: "architecture_contract_violation",
    humanName: "Architecture-Contract-Violation",
    defaultAct: "advise",
    domain: "architecture",
  },
] as const;

const BY_ID = new Map(SIGNATURE_CATALOG.map((s) => [s.id, s]));

export const DETECTOR_TO_SIGNATURE: Record<string, string> = {
  apiInComponent: "fetch_in_component",
  effectNoDeps: "effect_deps_gap",
  stateExplosion: "state_explosion",
  effectLeak: "effect_leak",
  propDrilling: "prop_drilling",
  duplicateLogic: "duplicate_logic",
  deadState: "dead_state",
  businessLogicInUi: "business_logic_in_ui",
  layerViolation: "layer_violation",
  missingTimeout: "missing_timeout",
  missingErrorBoundary: "missing_error_boundary",
  secretInSource: "secret_in_source",
  dangerousCodeExecution: "dangerous_code_execution",
  unsafeCommandExecution: "unsafe_command_execution",
  sqlInjectionRisk: "sql_injection_risk",
  weakCryptography: "weak_cryptography",
  architectureContractViolation: "architecture_contract_violation",
};

export const SECURITY_SIGNATURE_IDS = new Set(
  SIGNATURE_CATALOG.filter((s) => s.domain === "security").map((s) => s.id),
);

export function getSignature(id: string): SignatureRef | undefined {
  return BY_ID.get(id);
}

/** Runtime may only descend; never elevate without approved transform + Evidence. */
export function descendAct(defaultAct: Act, correctionReady: boolean): Act {
  if (defaultAct === "correct" && correctionReady) return "correct";
  if (defaultAct === "correct") return "advise";
  return defaultAct;
}
