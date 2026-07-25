/**
 * Phase F — Security domain detectors.
 * True positives on insecure fixture; false positives avoided on safe fixture.
 */

import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { analyzeHead, ENGINE_VERSION, CATALOG_VERSION } from "../index.js";
import { SECURITY_SIGNATURE_IDS } from "../signatures/catalog.js";
import type { FileMap } from "../types.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const FIXTURES = join(__dirname, "..", "..", "fixtures");

const CONTEXT = {
  analysisRunId: "run_security",
  repositoryId: "repo_security",
  pullRequestId: "pr_security",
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

describe("Phase F — Security domain", () => {
  it("engine/catalog versions include security admission", () => {
    expect(ENGINE_VERSION).toBe("0.16.0");
    expect(CATALOG_VERSION).toBe("1.6.0-security-domain-architecture-contract");
    expect(SECURITY_SIGNATURE_IDS.size).toBe(5);
  });

  it("detects true positives on security-insecure fixture", () => {
    const result = analyzeHead({
      files: loadFixture("security-insecure"),
      context: CONTEXT,
    });

    const bySig = new Map<string, number>();
    for (const i of result.instances) {
      bySig.set(i.signatureId, (bySig.get(i.signatureId) ?? 0) + 1);
    }

    expect(bySig.get("secret_in_source")).toBeGreaterThanOrEqual(1);
    expect(bySig.get("dangerous_code_execution")).toBeGreaterThanOrEqual(1);
    expect(bySig.get("unsafe_command_execution")).toBeGreaterThanOrEqual(1);
    expect(bySig.get("sql_injection_risk")).toBeGreaterThanOrEqual(1);
    expect(bySig.get("weak_cryptography")).toBeGreaterThanOrEqual(1);

    const security = result.instances.filter((i) =>
      SECURITY_SIGNATURE_IDS.has(i.signatureId),
    );
    expect(security.length).toBeGreaterThanOrEqual(5);
    expect(security.every((i) => i.act === "advise")).toBe(true);
    expect(security.every((i) => i.category === "security")).toBe(true);
    expect(security.every((i) => i.whyProblem && i.snippet !== undefined)).toBe(
      true,
    );
    expect(
      security.every(
        (i) =>
          Array.isArray(i.evidenceFactors) && (i.evidenceFactors?.length ?? 0) > 0,
      ),
    ).toBe(true);

    // No Security Correct packaged in Phase F
    const secCorrections = result.corrections.filter((c) => {
      const inst = result.instances.find((i) => i.id === c.instanceId);
      return inst && SECURITY_SIGNATURE_IDS.has(inst.signatureId);
    });
    expect(secCorrections).toHaveLength(0);
  });

  it("folds security findings into ImprovementPlan", () => {
    const result = analyzeHead({
      files: loadFixture("security-insecure"),
      context: CONTEXT,
    });

    const steps = result.improvementPlan.planSteps;
    const secStep = steps.find((s) =>
      /security integrity/i.test(s.title),
    );
    expect(secStep).toBeDefined();
    expect(secStep!.risk).toBe("high");
    expect(secStep!.evidence.supportingEvidence.length).toBeGreaterThan(0);
    expect(
      secStep!.instanceIds.some((id) =>
        result.instances.some(
          (i) => i.id === id && SECURITY_SIGNATURE_IDS.has(i.signatureId),
        ),
      ),
    ).toBe(true);
  });

  it("avoids false positives on security-safe fixture", () => {
    const result = analyzeHead({
      files: loadFixture("security-safe"),
      context: CONTEXT,
    });

    const security = result.instances.filter((i) =>
      SECURITY_SIGNATURE_IDS.has(i.signatureId),
    );
    expect(security).toHaveLength(0);
  });

  it("does not Block or elevate Security Act beyond Advise", () => {
    const result = analyzeHead({
      files: loadFixture("security-insecure"),
      context: CONTEXT,
    });
    for (const i of result.instances) {
      if (SECURITY_SIGNATURE_IDS.has(i.signatureId)) {
        expect(i.act).toBe("advise");
        expect(i.act).not.toBe("correct");
        expect(i.act).not.toBe("refuse");
      }
    }
  });
});
