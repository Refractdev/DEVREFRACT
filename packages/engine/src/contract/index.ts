/**
 * Architecture Contract engine module — generate, parse, validate, serialize.
 * Export adapters are stubbed for future Cursor / Claude / Codex / MCP.
 */

export {
  ARCHITECTURE_CONTRACT_PATH,
  serializeContractToYaml,
  parseContractFromYaml,
} from "./serializeContract.js";
export { generateArchitectureContract } from "./generateContract.js";
export type { GenerateContractInput } from "./generateContract.js";
export { parseArchitectureContract } from "./parseContract.js";
export type { ParseContractResult } from "./parseContract.js";
export { validateAgainstContract } from "./validateContract.js";
export type { ValidateContractInput } from "./validateContract.js";
export { violationsToDetectorCandidates } from "./violationsToCandidates.js";
export {
  exportContract,
  getExportAdapter,
  listExportTargets,
} from "./export/adapters.js";
export type { ContractExportAdapter, ContractExportResult } from "./export/adapters.js";
