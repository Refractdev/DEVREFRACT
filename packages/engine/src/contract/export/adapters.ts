import type {
  ArchitectureContract,
  ContractExportTarget,
} from "@devrefract/shared";

export interface ContractExportResult {
  target: ContractExportTarget;
  content: string;
  contentType: string;
}

export interface ContractExportAdapter {
  target: ContractExportTarget;
  /**
   * Export Architecture Contract to an agent-facing document.
   * Not implemented in v1 — reserved for Cursor / Claude / Codex / MCP.
   */
  export(contract: ArchitectureContract): ContractExportResult;
}

function notImplemented(target: ContractExportTarget): ContractExportAdapter {
  return {
    target,
    export() {
      throw new Error(
        `Contract export to ${target} is not implemented yet — architecture reserved`,
      );
    },
  };
}

const ADAPTERS: Record<ContractExportTarget, ContractExportAdapter> = {
  cursor: notImplemented("cursor"),
  claude: notImplemented("claude"),
  codex: notImplemented("codex"),
  mcp: notImplemented("mcp"),
};

export function getExportAdapter(
  target: ContractExportTarget,
): ContractExportAdapter {
  return ADAPTERS[target];
}

export function listExportTargets(): ContractExportTarget[] {
  return ["cursor", "claude", "codex", "mcp"];
}

/** Stub entry — throws until a real adapter ships */
export function exportContract(
  contract: ArchitectureContract,
  target: ContractExportTarget,
): ContractExportResult {
  return getExportAdapter(target).export(contract);
}
