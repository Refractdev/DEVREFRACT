import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, beforeEach } from "vitest";
import {
  analyzeHead,
  clearImprovementPlanRegistry,
  ENGINE_VERSION,
  generateImprovementPlan,
  getImprovementPlan,
} from "../index.js";
import type { FileMap } from "../types.js";
import type { Instance } from "@devrefract/shared";

const __dirname = dirname(fileURLToPath(import.meta.url));
const FIXTURES = join(__dirname, "..", "..", "fixtures");

const CONTEXT = {
  analysisRunId: "run_planning",
  repositoryId: "repo_planning_checkout",
  pullRequestId: "pr_planning",
};

function loadFixtureTree(name: string): FileMap {
  const root = join(FIXTURES, name);
  const files: FileMap = {};

  function walk(dir: string) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === "node_modules") continue;
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (/\.(tsx?|jsx?|json)$/.test(entry.name)) {
        const rel = relative(root, full).replace(/\\/g, "/");
        files[rel] = readFileSync(full, "utf8");
      }
    }
  }

  walk(root);
  return files;
}

function stripTimestamps<T extends { createdAt?: string }>(plan: T): Omit<T, "createdAt"> {
  const { createdAt: _, ...rest } = plan;
  return rest;
}

describe("Phase C — ImprovementPlan", () => {
  beforeEach(() => {
    clearImprovementPlanRegistry();
  });

  it("engine version is 0.16.0", () => {
    expect(ENGINE_VERSION).toBe("0.16.0");
  });

  it("analyzeHead attaches ImprovementPlan", () => {
    const files = loadFixtureTree("planning-checkout");
    const result = analyzeHead({ files, context: CONTEXT });
    expect(result.improvementPlan).toBeDefined();
    expect(result.improvementPlan.repositoryId).toBe(CONTEXT.repositoryId);
    expect(result.improvementPlan.status).toBe("ready_for_review");
    expect(result.improvementPlan.evidence.supportingInstances.length).toBeGreaterThan(
      0,
    );
    expect(getImprovementPlan(result.improvementPlan.id)).toEqual(
      result.improvementPlan,
    );
  });

  it("creates valid PlanSteps with required evidence fields", () => {
    const files = loadFixtureTree("planning-checkout");
    const result = analyzeHead({
      files,
      context: CONTEXT,
    });
    const plan = result.improvementPlan;
    expect(plan.planSteps.length).toBeGreaterThan(0);

    for (const step of plan.planSteps) {
      expect(step.id).toMatch(/^ps_/);
      expect(step.order).toBeGreaterThan(0);
      expect(step.title.length).toBeGreaterThan(0);
      expect(step.description.length).toBeGreaterThan(0);
      expect(step.instanceIds.length).toBeGreaterThan(0);
      expect(["correct", "advise", "refuse"]).toContain(step.act);
      expect(step.affectedFiles.length).toBeGreaterThan(0);
      expect(["low", "medium", "high"]).toContain(step.risk);
      expect(step.confidence).toBeGreaterThanOrEqual(0);
      expect(step.confidence).toBeLessThanOrEqual(100);
      expect(step.evidence.supportingInstances.length).toBeGreaterThan(0);
      expect(Array.isArray(step.evidence.supportingEvidence)).toBe(true);
      expect(Array.isArray(step.evidence.confidenceFactors)).toBe(true);
      expect(Array.isArray(step.evidence.uncertainties)).toBe(true);
      expect(Array.isArray(step.dependencies)).toBe(true);
      expect(step.validationRequirements.length).toBeGreaterThan(0);
    }

    const orders = plan.planSteps.map((s) => s.order);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
  });

  it("folds findings into domain-level steps (not one step per Instance)", () => {
    const files = loadFixtureTree("planning-checkout");
    const result = analyzeHead({ files, context: CONTEXT });
    const plan = result.improvementPlan;

    expect(result.instances.length).toBeGreaterThan(0);
    // Folding: fewer steps than instances when multiple findings exist
    if (result.instances.length >= 3) {
      expect(plan.planSteps.length).toBeLessThan(result.instances.length);
    }

    const titles = plan.planSteps.map((s) => s.title.toLowerCase());
    // Should reason about responsibilities / domain — not "Fix fetch" alone
    const hasDomainNarrative = titles.some(
      (t) =>
        t.includes("responsibilit") ||
        t.includes("boundaries") ||
        t.includes("state") ||
        t.includes("duplicat"),
    );
    expect(hasDomainNarrative).toBe(true);

    // Avoid naive per-signature micro-steps as the only titles
    expect(titles.every((t) => !t.startsWith("fix fetch"))).toBe(true);
  });

  it("uses checkout domain when Understanding discovers it", () => {
    const files = loadFixtureTree("planning-checkout");
    const result = analyzeHead({ files, context: CONTEXT });
    const checkoutDomain = result.understanding.domains.find((d) =>
      d.name.toLowerCase().includes("checkout"),
    );
    expect(checkoutDomain).toBeDefined();

    const plan = result.improvementPlan;
    const mentionsCheckout =
      plan.domains.some((d) => d.toLowerCase().includes("checkout")) ||
      plan.planSteps.some((s) =>
        s.affectedDomains.some((d) => d.toLowerCase().includes("checkout")),
      ) ||
      plan.planSteps.some((s) => s.title.toLowerCase().includes("checkout"));
    expect(mentionsCheckout).toBe(true);
  });

  it("ordering is deterministic for the same repository state", () => {
    const files = loadFixtureTree("planning-checkout");
    const a = analyzeHead({ files, context: CONTEXT });
    const b = analyzeHead({ files, context: CONTEXT });

    expect(stripTimestamps(a.improvementPlan)).toEqual(
      stripTimestamps(b.improvementPlan),
    );
    expect(a.improvementPlan.planSteps.map((s) => s.id)).toEqual(
      b.improvementPlan.planSteps.map((s) => s.id),
    );
    expect(a.improvementPlan.planSteps.map((s) => s.order)).toEqual(
      b.improvementPlan.planSteps.map((s) => s.order),
    );
  });

  it("generateImprovementPlan matches analyzeHead plan structure", () => {
    const files = loadFixtureTree("planning-checkout");
    const result = analyzeHead({ files, context: CONTEXT });
    const regenerated = generateImprovementPlan({
      repositoryId: CONTEXT.repositoryId,
      understanding: result.understanding,
      instances: result.instances,
      corrections: result.corrections,
      createdAt: "2026-01-01T00:00:00.000Z",
    });
    expect(regenerated.planSteps.map((s) => s.id)).toEqual(
      result.improvementPlan.planSteps.map((s) => s.id),
    );
  });

  it("empty instances → ready plan with zero steps", () => {
    const files = loadFixtureTree("clean");
    const result = analyzeHead({
      files,
      context: { ...CONTEXT, repositoryId: "repo_clean" },
    });
    // clean may still have instances — force empty via API
    const plan = generateImprovementPlan({
      repositoryId: "repo_clean",
      understanding: result.understanding,
      instances: [],
      corrections: [],
      createdAt: "2026-01-01T00:00:00.000Z",
    });
    expect(plan.planSteps).toEqual([]);
    expect(plan.status).toBe("ready_for_review");
    expect(plan.summary.toLowerCase()).toContain("no open instances");
    expect(plan.evidence.uncertainties).toBeDefined();
  });

  it("unknown ownership reduces confidence and records uncertainties", () => {
    const files = loadFixtureTree("understanding-flat");
    const result = analyzeHead({
      files,
      context: { ...CONTEXT, repositoryId: "repo_flat" },
    });
    const plan = generateImprovementPlan({
      repositoryId: "repo_flat",
      understanding: {
        ...result.understanding,
        ownership: result.understanding.ownership.map((o) => ({
          ...o,
          primary: "unknown" as const,
          grade: "unknown" as const,
          confidence: 10,
          uncertainty: ["synthetic unknown ownership"],
        })),
        domains: result.understanding.domains.map((d) => ({
          ...d,
          grade: "unknown" as const,
          confidence: 20,
          uncertainty: ["domain boundaries uncertain"],
        })),
      },
      instances: result.instances.length
        ? result.instances
        : [
            {
              id: "inst_synthetic",
              signatureId: "business_logic_in_ui",
              analysisRunId: CONTEXT.analysisRunId,
              repositoryId: "repo_flat",
              pullRequestId: CONTEXT.pullRequestId,
              act: "advise",
              filePath: Object.keys(files).find((p) => p.endsWith(".tsx")) ?? "src/App.tsx",
              startLine: 1,
              endLine: 10,
              status: "open",
              fingerprint: "fp_synth",
              severity: "medium",
              confidence: 70,
            } satisfies Instance,
          ],
      corrections: [],
      createdAt: "2026-01-01T00:00:00.000Z",
    });

    expect(plan.planSteps.length).toBeGreaterThan(0);
    const step = plan.planSteps[0]!;
    expect(step.confidence).toBeLessThan(70);
    expect(
      step.evidence.uncertainties.some(
        (u) =>
          u.toLowerCase().includes("unknown") ||
          u.toLowerCase().includes("uncertain"),
      ),
    ).toBe(true);
  });

  it("dependencies reference earlier steps in the same plan", () => {
    const files = loadFixtureTree("planning-checkout");
    const plan = analyzeHead({ files, context: CONTEXT }).improvementPlan;
    const byId = new Map(plan.planSteps.map((s) => [s.id, s]));

    for (const step of plan.planSteps) {
      for (const dep of step.dependencies) {
        const parent = byId.get(dep);
        expect(parent).toBeDefined();
        expect(parent!.order).toBeLessThan(step.order);
      }
    }
  });

  it("PlanStep may reference correctionId without executing", () => {
    const files = loadFixtureTree("planning-checkout");
    const result = analyzeHead({ files, context: CONTEXT });
    const ready = result.corrections.filter((c) => c.ready);
    if (ready.length === 0) return;

    const referenced = result.improvementPlan.planSteps.filter((s) => s.correctionId);
    // If a step points at a correction, it must exist and remain recommendation-only
    for (const step of referenced) {
      expect(result.corrections.some((c) => c.id === step.correctionId)).toBe(
        true,
      );
    }
  });
});
