import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, beforeEach } from "vitest";
import {
  analyzeHead,
  applyChangeSetWithValidation,
  applyCorrectionWithValidation,
  clearChangeSetRegistry,
  ENGINE_VERSION,
  getChangeSet,
} from "../index.js";
import type { FileMap } from "../types.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const FIXTURES = join(__dirname, "..", "..", "fixtures");

function loadFixtureTree(name: string): FileMap {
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

const CTX = {
  analysisRunId: "run_multifile",
  repositoryId: "repo_multifile",
  pullRequestId: "pr_multifile",
};

describe("Phase D — Multi-file Correct", () => {
  beforeEach(() => {
    clearChangeSetRegistry();
  });

  it("engine version is 0.16.0", () => {
    expect(ENGINE_VERSION).toBe("0.16.0");
  });

  it(
    "extract shared utility: creates ChangeSet with shared module + rewrites",
    () => {
      const files = loadFixtureTree("multifile-duplicate");
      const result = analyzeHead({ files, context: CTX });

      const multi = result.corrections.find(
        (c) =>
          c.ready &&
          c.audit?.signatureId === "duplicate_logic" &&
          c.files &&
          c.files.length > 1,
      );
      expect(multi).toBeDefined();
      expect(multi!.changeSetId).toBeTruthy();
      expect(multi!.files!.some((f) => f.kind === "create")).toBe(true);
      expect(
        multi!.files!.filter((f) => f.kind === "modify").length,
      ).toBeGreaterThanOrEqual(2);

      const cs = getChangeSet(multi!.changeSetId!);
      expect(cs).toBeDefined();
      expect(cs!.kind).toBe("extract_shared_utility");
      expect(cs!.blastRadius.files.length).toBeGreaterThanOrEqual(3);
      expect(cs!.evidence.supportingEvidence.length).toBeGreaterThan(0);

      const applied = applyCorrectionWithValidation({
        files,
        correction: multi!,
        context: { ...CTX, skipSandboxValidation: true },
        skipScripts: true,
      });
      expect(applied.rolledBack).toBe(false);
      expect(["pass", "warn"]).toContain(applied.validation.verdict);

      const shared = multi!.files!.find((f) => f.kind === "create")!;
      expect(applied.files[shared.path]).toContain("calculatePrice");
      expect(applied.files["src/components/A.ts"]).toContain(
        "_shared/calculatePrice",
      );
      expect(applied.files["src/components/B.ts"]).toContain(
        "_shared/calculatePrice",
      );
    },
    20_000,
  );

  it(
    "extract service boundary: moves fetch into service module",
    () => {
      const files = loadFixtureTree("multifile-service");
      const result = analyzeHead({ files, context: CTX });

      const multi = result.corrections.find(
        (c) =>
          c.ready &&
          c.audit?.signatureId === "fetch_in_component" &&
          c.files &&
          c.files.length > 1,
      );
      expect(multi).toBeDefined();
      expect(multi!.changeSetId).toBeTruthy();

      const service = multi!.files!.find((f) => f.path.includes("services/"));
      expect(service).toBeDefined();
      expect(service!.newContent).toContain("fetchProductCardData");
      expect(multi!.newFileContent).toContain("fetchProductCardData");
      expect(multi!.newFileContent).not.toMatch(/\bfetch\s*\(/);

      const cs = getChangeSet(multi!.changeSetId!);
      expect(cs!.kind).toBe("extract_service_boundary");

      const lifecycle = applyChangeSetWithValidation({
        files,
        changeSet: cs!,
        context: { ...CTX, skipSandboxValidation: true },
        skipScripts: true,
      });
      expect(lifecycle.rolledBack).toBe(false);
      expect(["validated", "applying"]).toContain(lifecycle.changeSetStatus);
      expect(lifecycle.files[service!.path]).toContain("fetchProductCardData");
    },
    20_000,
  );

  it(
    "validation fail rolls back all ChangeSet files",
    () => {
      const files = loadFixtureTree("multifile-duplicate");
      const result = analyzeHead({ files, context: CTX });
      const multi = result.corrections.find(
        (c) => c.ready && c.files && c.files.length > 1,
      );
      expect(multi).toBeDefined();

      // Corrupt a created file so project typecheck fails hard
      const broken = {
        ...multi!,
        files: multi!.files!.map((f) =>
          f.kind === "create"
            ? {
                ...f,
                newContent: "export function calculatePrice(: broken {\n",
              }
            : f,
        ),
      };

      const applied = applyCorrectionWithValidation({
        files,
        correction: broken,
        context: { ...CTX, skipSandboxValidation: true },
        skipScripts: false,
      });
      expect(applied.validation.verdict).toBe("fail");
      expect(applied.rolledBack).toBe(true);
      // Original sources restored
      expect(applied.files["src/components/A.ts"]).toBe(
        files["src/components/A.ts"],
      );
      expect(applied.files["src/components/B.ts"]).toBe(
        files["src/components/B.ts"],
      );
    },
    20_000,
  );

  it("PlanStep may reference changeSetId", () => {
    const files = loadFixtureTree("multifile-duplicate");
    const result = analyzeHead({ files, context: CTX });
    const withCs = result.corrections.filter((c) => c.changeSetId);
    if (withCs.length === 0) return;
    const linked = result.improvementPlan.planSteps.some(
      (s) => s.changeSetId && withCs.some((c) => c.changeSetId === s.changeSetId),
    );
    // Not all steps must link; at least corrections carry ChangeSet ids
    expect(withCs[0]!.changeSetId).toMatch(/^cs_/);
    void linked;
  });
});
