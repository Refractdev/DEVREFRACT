import type { ArchitectureContract, ContractViolation } from "@devrefract/shared";
import {
  ARCHITECTURE_CONTRACT_PATH,
} from "@devrefract/shared";
import type { FileMap } from "../types.js";
import { parseContractFromYaml } from "./serializeContract.js";

export interface ParseContractResult {
  present: boolean;
  contract: ArchitectureContract | null;
  violations: ContractViolation[];
}

/**
 * Load Architecture Contract from FileMap if present.
 * Parse errors become Advise-grade violations (fail closed on contract, not analysis).
 */
export function parseArchitectureContract(files: FileMap): ParseContractResult {
  const raw = files[ARCHITECTURE_CONTRACT_PATH];
  if (raw === undefined) {
    return { present: false, contract: null, violations: [] };
  }

  try {
    const contract = parseContractFromYaml(raw);
    return { present: true, contract, violations: [] };
  } catch (err) {
    const message = err instanceof Error ? err.message : "unknown parse error";
    return {
      present: true,
      contract: null,
      violations: [
        {
          ruleId: "contract_parse_error",
          severity: "high",
          message: `Could not parse ${ARCHITECTURE_CONTRACT_PATH}: ${message}`,
          evidence: {
            kind: "parse",
            summary: message,
            sources: [{ kind: "file", detail: ARCHITECTURE_CONTRACT_PATH }],
          },
          filePath: ARCHITECTURE_CONTRACT_PATH,
        },
      ],
    };
  }
}
