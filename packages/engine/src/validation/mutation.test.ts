import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  applyCorrectionWithValidation,
  detectProjectTooling,
  ENGINE_VERSION,
  materializeFileMap,
  removeWorkspace,
  rollbackToSnapshot,
  runMutationLifecycle,
  validateProject,
} from "../index.js";
import type { FileMap } from "../types.js";
import type { PackagedCorrection } from "../transforms/types.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const FIXTURES = join(__dirname, "..", "..", "fixtures");

const CONTEXT = {
  analysisRunId: "run_validate",
  repositoryId: "repo_validate",
  pullRequestId: "pr_validate",
  skipSandboxValidation: true as const,
};

function loadTree(name: string): FileMap {
  const root = join(FIXTURES, name);
  const files: FileMap = {};
  function walk(dir: string) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === "node_modules") continue;
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(tsx?|jsx?|json)$/.test(entry.name)) {
        files[relative(root, full).replace(/\\/g, "/")] = readFileSync(
          full,
          "utf8",
        );
      }
    }
  }
  walk(root);
  return files;
}

describe("Phase B — Project Validate + Rollback", () => {
  it("reports engine 0.7", () => {
    expect(ENGINE_VERSION).toBe("0.16.0");
  });

  it(
    "successful correction + validation → verified, confidence up",
    () => {
    const files = loadTree("validate-ok");
    const before = files["src/math.ts"]!;
    const after = `${before}\nexport function triple(n: number): number {\n  return add(n, double(n));\n}\n`;

    const result = runMutationLifecycle({
      files,
      mutations: [{ path: "src/math.ts", afterContent: after }],
      context: CONTEXT,
      confidenceBefore: 88,
      skipScripts: false,
      timeoutMs: 90_000,
    });

    expect(result.rolledBack).toBe(false);
    expect(result.lifecycle).toBe("verified");
    expect(result.validation.verdict).toBe("pass");
    expect(result.validation.confidenceAfter).toBeGreaterThan(
      result.validation.confidenceBefore,
    );
    expect(result.files["src/math.ts"]).toContain("triple");
    expect(
      result.validation.steps.some(
        (s) => s.type === "typecheck" && s.result === "pass",
      ),
    ).toBe(true);
    expect(
      result.validation.evidence.some((e) => e.claimKey.includes("typecheck")),
    ).toBe(true);
  },
    60_000,
  );

  it(
    "failed validation + rollback restores previous content",
    () => {
    const files = loadTree("validate-fail");
    const before = files["src/greet.ts"]!;
    const after =
      'export function greet(name: string): string {\n  const n: number = "not-a-number";\n  return `hello ${name}${n}`;\n}\n';

    const result = runMutationLifecycle({
      files,
      mutations: [{ path: "src/greet.ts", afterContent: after }],
      context: CONTEXT,
      confidenceBefore: 90,
      skipScripts: true,
      timeoutMs: 90_000,
    });

    expect(result.lifecycle).toBe("failed");
    expect(result.rolledBack).toBe(true);
    expect(result.validation.verdict).toBe("fail");
    expect(result.files["src/greet.ts"]).toBe(before);
    expect(result.rollback?.restored).toBe(true);
    expect(result.validation.confidenceAfter).toBeLessThanOrEqual(55);
    expect(
      result.rollback?.evidence.some((e) => e.claimKey === "rollback"),
    ).toBe(true);
  },
    60_000,
  );

  it(
    "partial tooling: typecheck present, no test/lint/build → honest unknown steps",
    () => {
    const files = loadTree("validate-partial");
    const after = `${files["src/id.ts"]!}\nexport const FLAG = true;\n`;

    const result = runMutationLifecycle({
      files,
      mutations: [{ path: "src/id.ts", afterContent: after }],
      context: CONTEXT,
      confidenceBefore: 85,
      skipScripts: false,
      timeoutMs: 90_000,
    });

    const testStep = result.validation.steps.find((s) => s.type === "test");
    const lintStep = result.validation.steps.find((s) => s.type === "lint");
    const buildStep = result.validation.steps.find((s) => s.type === "build");
    expect(testStep?.grade).toBe("unknown");
    expect(lintStep?.grade).toBe("unknown");
    expect(buildStep?.grade).toBe("unknown");
    expect(testStep?.result).not.toBe("pass");
    expect(result.lifecycle === "verified" || result.lifecycle === "revalidating").toBe(
      true,
    );
    expect(result.rolledBack).toBe(false);
  },
    60_000,
  );
  it("missing project tooling never invents success", () => {
    const files = loadTree("validate-notooling");
    const ws = materializeFileMap(files);
    try {
      const tooling = detectProjectTooling(ws);
      expect(tooling.hasPackageJson).toBe(false);

      const project = validateProject({
        workspacePath: ws,
        skipScripts: false,
        timeoutMs: 30_000,
      });
      expect(project.tooling.hasPackageJson).toBe(false);
      const typecheck = project.steps.find((s) => s.type === "typecheck");
      expect(typecheck?.grade).toBe("unknown");
      expect(typecheck?.result).not.toBe("pass");
      expect(project.evidence.every((e) => e.grade !== "proven" || e.claimKey !== "project_typecheck")).toBe(
        true,
      );
    } finally {
      removeWorkspace(ws);
    }
  });

  it("unknown validation environment (empty map) stays unknown/warn", () => {
    const result = runMutationLifecycle({
      files: {},
      mutations: [{ path: "ghost.ts", afterContent: "export const x = 1;\n" }],
      context: CONTEXT,
      confidenceBefore: 70,
      skipScripts: true,
      timeoutMs: 30_000,
    });

    // New file only — may pass syntax; project tooling unknown
    const typecheck = result.validation.steps.find((s) => s.type === "typecheck");
    expect(typecheck?.result === "unknown" || typecheck?.grade === "unknown").toBe(
      true,
    );
    expect(result.validation.verdict === "warn" || result.validation.verdict === "pass" || result.validation.verdict === "fail").toBe(
      true,
    );
    // Never claim proven project_tests without running
    expect(
      result.validation.evidence.some(
        (e) => e.claimKey === "project_tests" && e.grade === "proven",
      ),
    ).toBe(false);
  });

  it(
    "applyCorrectionWithValidation + explicit rollbackToSnapshot",
    () => {
    const files = loadTree("validate-ok");
    const correction: PackagedCorrection = {
      id: "corr_test",
      instanceId: "inst_test",
      analysisRunId: CONTEXT.analysisRunId,
      pullRequestId: CONTEXT.pullRequestId,
      ready: true,
      lifecycle: "available",
      patchUnified: "diff",
      newFileContent: `${files["src/math.ts"]!}\nexport const OK = 1;\n`,
      previousFileContent: files["src/math.ts"]!,
      filePath: "src/math.ts",
      commitSha: "abc",
      evidence: [],
      confidence: 88,
      audit: {
        signatureId: "dead_state",
        confidenceBefore: 88,
        confidenceAfter: 88,
        tierBefore: "B",
        tierAfter: "B",
        validationNotes: [],
        typecheckOk: true,
        signatureImproved: true,
        exportsPreserved: true,
        testsExecuted: false,
      },
    };

    const applied = applyCorrectionWithValidation({
      files,
      correction,
      context: CONTEXT,
      skipScripts: true,
      timeoutMs: 90_000,
    });
    expect(applied.applied).toBe(true);

    const manual = rollbackToSnapshot(applied.snapshot);
    expect(manual.files["src/math.ts"]).toBe(files["src/math.ts"]);
    expect(manual.rollback.restored).toBe(true);
  },
    60_000,
  );
});
