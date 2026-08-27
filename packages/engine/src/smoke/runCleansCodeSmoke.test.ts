import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { runCleansCodeSmoke } from "./runCleansCodeSmoke.js";

describe("cleans-code product smoke", () => {
  it(
    "applies one atomic ChangeSet and writes a before/after report",
    () => {
      const result = runCleansCodeSmoke();
      expect(result.fileCount).toBeGreaterThanOrEqual(15);
      expect(result.instancesBefore).toBeGreaterThan(0);
      expect(result.readyApplied).toBeLessThanOrEqual(1);
      expect(result.filesChanged).toBeGreaterThan(0);
      expect(result.layerViolationAfter).toBeLessThanOrEqual(
        result.layerViolationBefore,
      );
      expect(existsSync(result.reportPath)).toBe(true);
    },
    180_000,
  );
});
