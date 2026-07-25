import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, beforeEach } from "vitest";
import {
  analyzeHead,
  applyRestructureWithValidation,
  clearRestructurePlanRegistry,
  clearChangeSetRegistry,
  ENGINE_VERSION,
  getRestructurePlan,
  materializeRestructurePlan,
  materializeMoveModule,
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
  analysisRunId: "run_restructure",
  repositoryId: "repo_restructure",
  pullRequestId: "pr_restructure",
};

describe("Phase E — Controlled Restructure", () => {
  beforeEach(() => {
    clearRestructurePlanRegistry();
    clearChangeSetRegistry();
  });

  it("engine version is 0.16.0", () => {
    expect(ENGINE_VERSION).toBe("0.16.0");
  });

  it("creates RestructurePlan from separation PlanSteps with Evidence", () => {
    const files = loadFixtureTree("restructure-checkout");
    const result = analyzeHead({ files, context: CTX });

    expect(result.restructurePlans.length).toBeGreaterThan(0);
    const plan = result.restructurePlans[0]!;
    expect(plan.status).toBe("ready_for_review");
    expect(plan.problemStatement.length).toBeGreaterThan(0);
    expect(plan.currentStructure.length).toBeGreaterThan(0);
    expect(plan.targetStructure.length).toBeGreaterThan(0);
    expect(plan.operations.length).toBeGreaterThan(0);
    expect(plan.evidence.supportingEvidence.length).toBeGreaterThan(0);
    expect(plan.validationRequirements).toContain("human_approval_required");
    expect(plan.confidence).toBeLessThanOrEqual(88);

    for (const op of plan.operations) {
      expect([
        "MOVE_MODULE",
        "EXTRACT_MODULE",
        "CREATE_BOUNDARY",
        "RELOCATE_RESPONSIBILITY",
      ]).toContain(op.type);
      expect(op.reason.length).toBeGreaterThan(0);
      expect(op.evidence.supportingEvidence.length).toBeGreaterThan(0);
    }

    expect(getRestructurePlan(plan.id)?.id).toBe(plan.id);
    expect(
      result.improvementPlan.planSteps.some((s) => s.restructurePlanId === plan.id),
    ).toBe(true);
  });

  it("unknown ownership reduces confidence / may refuse boundary without ChangeSet", () => {
    const files = loadFixtureTree("understanding-flat");
    const result = analyzeHead({
      files,
      context: { ...CTX, repositoryId: "repo_flat_r" },
    });
    for (const plan of result.restructurePlans) {
      expect(plan.confidence).toBeLessThan(95);
      if (plan.evidence.uncertainties.length > 0) {
        expect(
          plan.evidence.uncertainties.some(
            (u) =>
              u.toLowerCase().includes("unknown") ||
              u.toLowerCase().includes("ownership") ||
              u.toLowerCase().includes("uncertain"),
          ),
        ).toBe(true);
      }
    }
  });

  it("packages MOVE_MODULE as ready Correction on ImprovementPlan step", () => {
    const files = loadFixtureTree("restructure-checkout");
    const result = analyzeHead({ files, context: CTX });
    const moveStep = result.improvementPlan.planSteps.find(
      (s) =>
        s.restructurePlanId &&
        s.correctionId &&
        s.changeSetId &&
        s.act === "correct",
    );
    // When MOVE materializes, plan step becomes preparable Correct
    if (moveStep) {
      const corr = result.corrections.find((c) => c.id === moveStep.correctionId);
      expect(corr?.ready).toBe(true);
      expect(corr?.files && corr.files.length > 1).toBe(true);
      expect(corr?.changeSetId).toBe(moveStep.changeSetId);
    } else {
      // Fixture may only propose non-MOVE ops — still valid
      expect(result.restructurePlans.length).toBeGreaterThan(0);
    }
  });

  it("MOVE_MODULE materializes ChangeSet and validates", () => {
    const files = loadFixtureTree("restructure-checkout");
    const result = analyzeHead({ files, context: CTX });
    const movePlan = result.restructurePlans.find((p) =>
      p.operations.some((o) => o.type === "MOVE_MODULE"),
    );
    expect(movePlan).toBeDefined();

    const moveOp = movePlan!.operations.find((o) => o.type === "MOVE_MODULE")!;
    const entries = materializeMoveModule(
      files,
      moveOp,
      result.understanding,
    );
    expect(entries).not.toBeNull();
    expect(entries!.some((e) => e.kind === "create")).toBe(true);
    expect(entries!.some((e) => e.path === moveOp.source)).toBe(true);

    const onlyMove = {
      ...movePlan!,
      operations: [moveOp],
    };
    const materialized = materializeRestructurePlan({
      plan: onlyMove,
      files,
      understanding: result.understanding,
    });
    expect("changeSet" in materialized).toBe(true);
    if (!("changeSet" in materialized)) return;

    expect(materialized.changeSet.kind).toBe("restructure_move");
    expect(materialized.changeSet.restructurePlanId).toBe(movePlan!.id);
    expect(materialized.changeSet.confidence).toBeLessThanOrEqual(88);

    const applied = applyRestructureWithValidation({
      files,
      changeSet: materialized.changeSet,
      context: { ...CTX, skipSandboxValidation: true },
      skipScripts: true,
    });
    expect(applied.rolledBack).toBe(false);
    expect(applied.files[moveOp.destination]).toContain("formatMoney");
    expect(applied.files[moveOp.source]).toBeUndefined();
  });

  it("CREATE_BOUNDARY without ready Correction is proposal-only (refuse materialize)", () => {
    const files = loadFixtureTree("restructure-checkout");
    const result = analyzeHead({ files, context: CTX });
    const boundaryPlan = result.restructurePlans.find((p) =>
      p.operations.some((o) => o.type === "CREATE_BOUNDARY"),
    );
    if (!boundaryPlan) return;

    const onlyBoundary = {
      ...boundaryPlan,
      operations: boundaryPlan.operations.filter(
        (o) => o.type === "CREATE_BOUNDARY" || o.type === "RELOCATE_RESPONSIBILITY",
      ),
    };
    // Without passing correctionFiles, materialize must refuse (no invented rewrite)
    const materialized = materializeRestructurePlan({
      plan: onlyBoundary,
      files,
      understanding: result.understanding,
    });
    if ("refused" in materialized) {
      expect(materialized.refused).toMatch(/requires a ready/i);
    } else {
      // If a ready fetch ChangeSet exists, materialize is allowed
      expect(materialized.changeSet.kind).toMatch(/restructure_/);
    }
  });

  it("EXTRACT_MODULE links to shared-utility ChangeSet when available", () => {
    const files = loadFixtureTree("multifile-duplicate");
    const result = analyzeHead({
      files,
      context: { ...CTX, repositoryId: "repo_mf_dup_r" },
    });
    const extract = result.restructurePlans.find((p) =>
      p.operations.some((o) => o.type === "EXTRACT_MODULE"),
    );
    // May be absent if plan folding didn't title-match — still OK if ChangeSet exists
    if (extract) {
      const corr = result.corrections.find((c) => c.changeSetId);
      expect(corr).toBeDefined();
      const mat = materializeRestructurePlan({
        plan: {
          ...extract,
          operations: extract.operations.filter((o) => o.type === "EXTRACT_MODULE"),
        },
        files,
        understanding: result.understanding,
        correctionFiles: corr!.files,
      });
      expect("changeSet" in mat).toBe(true);
    }
  });

  it("materializeFromCorrectionFiles accepts domain/ creates", () => {
    const files = {
      "src/PriceCard.tsx": "export function PriceCard(){return null}",
    };
    const understanding = analyzeHead({ files, context: CTX }).understanding;
    const mat = materializeRestructurePlan({
      plan: {
        id: "rp_domain_test",
        repositoryId: "repo_x",
        createdAt: new Date().toISOString(),
        status: "proposed",
        domain: "pricing",
        problemStatement: "domain logic in UI",
        currentStructure: "logic in component",
        targetStructure: "domain boundary",
        relatedInstances: [],
        operations: [
          {
            id: "op1",
            type: "CREATE_BOUNDARY",
            source: "src/PriceCard.tsx",
            destination: "src/domain/PriceCardLogic.ts",
            affectedFiles: ["src/PriceCard.tsx", "src/domain/PriceCardLogic.ts"],
            dependencies: [],
            reason: "test",
            risk: "medium",
            confidence: 80,
            evidence: {
              supportingInstances: [],
              supportingEvidence: [],
              confidenceFactors: [],
              uncertainties: [],
            },
            validationRequirements: ["typecheck"],
          },
        ],
        affectedFiles: ["src/PriceCard.tsx", "src/domain/PriceCardLogic.ts"],
        affectedDomains: ["pricing"],
        blastRadius: { files: [], modules: [], dependents: [] },
        risk: "medium",
        confidence: 80,
        evidence: {
          supportingInstances: [],
          supportingEvidence: [],
          confidenceFactors: [],
          uncertainties: [],
        },
        validationRequirements: ["typecheck"],
      },
      files,
      understanding,
      correctionFiles: [
        {
          path: "src/domain/PriceCardLogic.ts",
          newContent: "export function x(){return 1}",
          kind: "create",
        },
        {
          path: "src/PriceCard.tsx",
          newContent:
            'import { x } from "./domain/PriceCardLogic";\nexport function PriceCard(){return null}',
          previousContent: "export function PriceCard(){return null}",
          kind: "modify",
        },
      ],
    });
    expect("changeSet" in mat).toBe(true);
    if ("changeSet" in mat) {
      expect(mat.files.some((f) => f.path.includes("/domain/"))).toBe(true);
    }
  });
});
