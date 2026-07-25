import { describe, expect, it } from "vitest";
import {
  PLANT_EXPECTATIONS,
  runProductSmoke,
  SMOKE_CUSTOMER_ROOT,
} from "./runProductSmoke.js";
import { existsSync } from "node:fs";
import { join } from "node:path";

describe("product promise smoke", () => {
  it(
    "analyzes Acme Checkout Portal and scores plants",
    () => {
      expect(existsSync(SMOKE_CUSTOMER_ROOT)).toBe(true);
      expect(existsSync(join(SMOKE_CUSTOMER_ROOT, "PLANTS.md"))).toBe(true);

      const result = runProductSmoke({ writeArtifact: true, runTsc: true });

      expect(result.fileCount).toBeGreaterThanOrEqual(15);
      expect(result.engineVersion).toBeTruthy();
      expect(result.catalogVersion).toContain("security-domain");

      const detectPlants = PLANT_EXPECTATIONS.filter((p) => p.expectDetect);
      for (const plant of detectPlants) {
        const score = result.plantScores.find((s) => s.plantId === plant.id);
        expect(score?.score, `${plant.id} should be true_positive`).toBe(
          "true_positive",
        );
      }

      const missPlants = PLANT_EXPECTATIONS.filter((p) => !p.expectDetect);
      for (const plant of missPlants) {
        const score = result.plantScores.find((s) => s.plantId === plant.id);
        expect(score?.score, `${plant.id} should be expected_miss`).toBe(
          "expected_miss",
        );
      }

      expect(result.negativeControlOk).toBe(true);
      expect(
        result.correctionApplies.every((a) => !a.unsafePatch),
      ).toBe(true);

      expect(result.countsBySignature.missing_timeout ?? 0).toBeLessThan(5);

      const dupCorr = result.corrections.find(
        (c) => c.signatureId === "duplicate_logic" && c.filePath.includes("formatMoney"),
      );
      const fetchCorr = result.corrections.find(
        (c) =>
          c.signatureId === "fetch_in_component" &&
          c.filePath.includes("ProductTeaser"),
      );
      expect(dupCorr?.ready).toBe(true);
      expect(fetchCorr?.ready).toBe(true);

      // Impure duplicate must not get ready Correct
      expect(
        result.corrections.some(
          (c) =>
            c.signatureId === "duplicate_logic" &&
            c.filePath.includes("impureDup"),
        ),
      ).toBe(false);

      // Dynamic deps: same-file hook refused, but service extract is Correct (0.14)
      expect(
        result.corrections.some(
          (c) =>
            c.signatureId === "fetch_in_component" &&
            c.filePath.includes("DynamicDepsFetch") &&
            c.ready,
        ),
      ).toBe(true);

      // Audit trail present on ready Corrections
      expect(
        result.corrections
          .filter((c) => c.ready)
          .every((c) => c.audit && typeof c.audit.confidenceAfter === "number"),
      ).toBe(true);

      // Sandbox should push some Tier B toward A when validation passes
      const tierA = result.corrections.filter((c) => c.trustTier === "A");
      expect(tierA.length).toBeGreaterThanOrEqual(2);

      expect(result.corrections.some((c) => c.ready)).toBe(true);
      expect(result.verdict.state).toBe("corrections_ready");

      for (const apply of result.correctionApplies) {
        expect(apply.applied).toBe(true);
        const improved =
          apply.sameSignatureCountAfter < apply.sameSignatureCountBefore ||
          apply.targetGoneAfter;
        expect(
          improved,
          `${apply.signatureId} @ ${apply.filePath} should improve after Correct`,
        ).toBe(true);
      }

      expect(result.instances.every((i) => i.title)).toBe(true);

      // Phase B production Accept flows
      const passFlow = result.productionAcceptFlows.find(
        (f) => f.id === "approve_apply_validate_pass",
      );
      const failFlow = result.productionAcceptFlows.find(
        (f) => f.id === "approve_apply_validate_fail_rollback",
      );
      const missingFlow = result.productionAcceptFlows.find(
        (f) => f.id === "missing_scripts_unknowns",
      );
      expect(passFlow).toBeDefined();
      expect(passFlow!.rolledBack).toBe(false);
      expect(passFlow!.verdict).toBe("pass");
      expect(passFlow!.lifecycle).toBe("verified");
      expect(passFlow!.deliveryConfidence).toBeGreaterThan(
        passFlow!.engineConfidence,
      );

      expect(failFlow?.verdict).toBe("fail");
      expect(failFlow?.rolledBack).toBe(true);
      expect(failFlow?.lifecycle).toBe("failed");

      expect(missingFlow).toBeDefined();
      expect(missingFlow!.rolledBack).toBe(false);
      expect(result.rollbackNote).toContain("0.16.0");
      expect(result.engineVersion).toBe("0.16.0");

      // Phase C — ImprovementPlan benchmark
      expect(result.planningBenchmark.deterministic).toBe(true);
      expect(result.planningBenchmark.folded).toBe(true);
      expect(result.planningBenchmark.stepCount).toBeGreaterThan(0);
      expect(
        result.planningBenchmark.stepTitles.some(
          (t) =>
            /responsibilit|boundar|state|duplicat/i.test(t),
        ),
      ).toBe(true);
      expect(result.workflowGaps.some((g) => g.includes("ImprovementPlan (Phase C) not started"))).toBe(
        false,
      );

      // Phase D — multi-file Correct
      expect(result.multiFileBenchmark.duplicateExtractReady).toBe(true);
      expect(result.multiFileBenchmark.serviceExtractReady).toBe(true);
      expect(result.multiFileBenchmark.validatedAfterApply).toBe(true);
      expect(result.multiFileBenchmark.rolledBackOnCorrupt).toBe(true);
      expect(result.multiFileBenchmark.changeSetCount).toBeGreaterThan(0);

      // Phase E — Controlled Restructure
      expect(result.restructureBenchmark.planCount).toBeGreaterThan(0);
      expect(result.restructureBenchmark.hasMoveModule).toBe(true);
      expect(result.restructureBenchmark.moveValidated).toBe(true);
      expect(result.restructureBenchmark.neverUnattended).toBe(true);
      expect(
        result.workflowGaps.some((g) =>
          g.includes("Restructure execution (Phase E) not started"),
        ),
      ).toBe(false);
    },
    600_000,
  );
});
