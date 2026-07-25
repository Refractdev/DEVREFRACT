import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { analyzeHead, CATALOG_VERSION, ENGINE_VERSION } from "./index.js";
import type { FileMap } from "./types.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const FIXTURES = join(__dirname, "..", "fixtures");

const CONTEXT = {
  analysisRunId: "run_fixture",
  repositoryId: "repo_fixture",
  pullRequestId: "pr_fixture",
};

function loadFixture(name: string): FileMap {
  const root = join(FIXTURES, name);
  const files: FileMap = {};

  function walk(dir: string) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (/\.(tsx?|jsx?)$/.test(entry.name)) {
        const rel = relative(root, full).replace(/\\/g, "/");
        files[rel] = readFileSync(full, "utf8");
      }
    }
  }

  walk(root);
  return files;
}

describe("analyzeHead", () => {
  it("emits Signature-linked Instances with Act on positive fixture", () => {
    const result = analyzeHead({
      files: loadFixture("positive"),
      context: CONTEXT,
    });

    expect(result.engineVersion).toBe(ENGINE_VERSION);
    expect(result.catalogVersion).toBe(CATALOG_VERSION);

    const ids = result.instances.map((i) => i.signatureId).sort();
    expect(ids).toContain("fetch_in_component");
    expect(ids).toContain("effect_deps_gap");
    expect(ids).toContain("state_explosion");
    expect(ids).toContain("effect_leak");

    const fetchInst = result.instances.find(
      (i) => i.signatureId === "fetch_in_component",
    );
    const effectInst = result.instances.find(
      (i) => i.signatureId === "effect_deps_gap",
    );
    const stateInst = result.instances.find(
      (i) => i.signatureId === "state_explosion",
    );
    const leakInst = result.instances.find(
      (i) => i.signatureId === "effect_leak",
    );
    expect(fetchInst?.act).toBe("correct");
    expect(effectInst?.act).toBe("correct");
    // 0.16: contiguous useState cluster → local hook extract Correct
    expect(stateInst?.act).toBe("correct");
    expect(leakInst?.act).toBe("correct");
    expect(result.corrections.length).toBeGreaterThan(0);
    expect(result.corrections.every((c) => c.ready)).toBe(true);

    for (const inst of result.instances) {
      expect(inst.status).toBe("open");
      expect(inst.analysisRunId).toBe(CONTEXT.analysisRunId);
      expect(inst.fingerprint.length).toBeGreaterThan(0);
    }

    const allowed = new Set([
      "fetch_in_component",
      "effect_deps_gap",
      "state_explosion",
      "effect_leak",
      "prop_drilling",
      "duplicate_logic",
      "dead_state",
      "business_logic_in_ui",
      "layer_violation",
      "missing_timeout",
      "missing_error_boundary",
      "secret_in_source",
      "dangerous_code_execution",
      "unsafe_command_execution",
      "sql_injection_risk",
      "weak_cryptography",
    ]);
    expect(result.instances.every((i) => allowed.has(i.signatureId))).toBe(
      true,
    );
    expect(result.instances.every((i) => i.title && i.whyProblem)).toBe(true);
  });

  it("emits zero Instances on clean fixture", () => {
    const result = analyzeHead({
      files: loadFixture("clean"),
      context: CONTEXT,
    });
    expect(result.instances).toEqual([]);
  });

  it("replay: same fixture ⇒ stable Instance set", () => {
    const files = loadFixture("positive");
    const a = analyzeHead({ files, context: CONTEXT });
    const b = analyzeHead({ files, context: CONTEXT });

    expect(a.instances.map((i) => i.fingerprint)).toEqual(
      b.instances.map((i) => i.fingerprint),
    );
    expect(a.instances.map((i) => i.id)).toEqual(b.instances.map((i) => i.id));
    expect(a.instances.map((i) => i.signatureId)).toEqual(
      b.instances.map((i) => i.signatureId),
    );
  });
});
