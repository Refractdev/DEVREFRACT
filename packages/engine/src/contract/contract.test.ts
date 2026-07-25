import { describe, expect, it } from "vitest";
import {
  ARCHITECTURE_CONTRACT_PATH,
  normalizeContractPosture,
} from "@devrefract/shared";
import { analyzeHead } from "../analyzeHead.js";
import {
  generateArchitectureContract,
  parseArchitectureContract,
  serializeContractToYaml,
  validateAgainstContract,
  exportContract,
  listExportTargets,
} from "./index.js";
import { buildCodeGraph } from "../graph/index.js";
import { parseFileMap } from "../parsing/index.js";
import { buildStructuralModel } from "../structural/index.js";
import { buildUnderstanding } from "../understanding/index.js";

describe("normalizeContractPosture", () => {
  it("maps observe/guard aliases and product names", () => {
    expect(normalizeContractPosture("observe")).toBe("relaxed");
    expect(normalizeContractPosture("guard")).toBe("balanced");
    expect(normalizeContractPosture("strict")).toBe("strict");
    expect(normalizeContractPosture("balanced")).toBe("balanced");
  });
});

describe("Architecture Contract", () => {
  it("round-trips YAML serialize/parse with posture aliases", () => {
    const files = {
      "src/components/A.tsx": "export const A = () => null;\n",
      "package.json": JSON.stringify({
        name: "demo",
        dependencies: { react: "^18" },
      }),
    };
    const parsed = parseFileMap(files);
    const structural = buildStructuralModel(parsed.files);
    const graph = buildCodeGraph(parsed.files, structural);
    const understanding = buildUnderstanding({
      files,
      parsedFiles: parsed.files,
      structural,
      codeGraph: graph,
    });
    const generated = generateArchitectureContract({
      understanding,
      graph,
      posture: "balanced",
      repositoryId: "repo_1",
    });
    const yaml = serializeContractToYaml(generated);
    expect(yaml).toMatch(/posture:\s*"?balanced"?/);
    expect(yaml).toMatch(/activeSignatures:/);

    const withAlias = yaml.replace(
      /posture:\s*"?balanced"?/,
      "posture: guard",
    );
    const filesWithContract = {
      ...files,
      [ARCHITECTURE_CONTRACT_PATH]: withAlias,
    };
    const loaded = parseArchitectureContract(filesWithContract);
    expect(loaded.present).toBe(true);
    expect(loaded.contract?.posture).toBe("balanced");
  });

  it("reports boundary violations against a forbid rule", () => {
    const files = {
      "src/components/Widget.tsx":
        'import { api } from "../services/api";\nexport const Widget = () => api();\n',
      "src/services/api.ts": "export function api() { return 1; }\n",
      "package.json": JSON.stringify({ name: "demo", dependencies: {} }),
    };
    const parsed = parseFileMap(files);
    const structural = buildStructuralModel(parsed.files);
    const graph = buildCodeGraph(parsed.files, structural);
    const understanding = buildUnderstanding({
      files,
      parsedFiles: parsed.files,
      structural,
      codeGraph: graph,
    });
    const contract = generateArchitectureContract({
      understanding,
      graph,
      posture: "strict",
    });
    const violations = validateAgainstContract({
      contract,
      graph,
      understanding,
    });
    expect(
      violations.some((v) => v.evidence.kind === "boundary"),
    ).toBe(true);
  });

  it("analyzeHead attaches proposed contract and contract instances", () => {
    const lock = serializeContractToYaml({
      version: "1",
      schemaVersion: "1.0.0",
      generatedAt: new Date().toISOString(),
      posture: "balanced",
      catalogVersion: "test",
      engineVersion: "test",
      activeSignatures: ["architecture_contract_violation"],
      boundaries: [
        { fromLayer: "ui", toLayer: "api", rule: "forbid" },
      ],
      allowedDependencies: [],
      forbiddenDependencies: ["left-pad"],
      structuralRules: [],
      metadata: { source: "hand_authored" },
    });

    const files = {
      "src/components/Widget.tsx":
        'import { api } from "../services/api";\nexport const Widget = () => api();\n',
      "src/services/api.ts": "export function api() { return 1; }\n",
      "package.json": JSON.stringify({
        name: "demo",
        dependencies: { "left-pad": "1.0.0" },
      }),
      [ARCHITECTURE_CONTRACT_PATH]: lock,
    };

    const result = analyzeHead({
      files,
      context: {
        analysisRunId: "run_1",
        repositoryId: "repo_1",
        pullRequestId: "pr_1",
        commitSha: "abc",
        posture: "balanced",
      },
    });

    expect(result.architectureContract).toBeTruthy();
    expect(result.contractViolations.length).toBeGreaterThan(0);
    expect(
      result.instances.some(
        (i) => i.signatureId === "architecture_contract_violation",
      ),
    ).toBe(true);
  });

  it("export adapters are reserved / not implemented", () => {
    expect(listExportTargets()).toEqual([
      "cursor",
      "claude",
      "codex",
      "mcp",
    ]);
    const contract = {
      version: "1",
      schemaVersion: "1.0.0",
      generatedAt: new Date().toISOString(),
      posture: "balanced" as const,
      catalogVersion: "x",
      engineVersion: "y",
      activeSignatures: [],
      boundaries: [],
      allowedDependencies: [],
      forbiddenDependencies: [],
      structuralRules: [],
      metadata: { source: "generated" as const },
    };
    expect(() => exportContract(contract, "cursor")).toThrow(/not implemented/);
  });
});
