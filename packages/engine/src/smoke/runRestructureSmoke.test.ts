import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { runRestructureSmoke } from "./runRestructureSmoke.js";

describe("restructure Accept smoke", () => {
  it(
    "MOVE deletes source, extract compiles, layer_violation does not rise",
    () => {
      const result = runRestructureSmoke();
      expect(result.moveSourceGone).toBe(true);
      expect(result.moveValidatePass).toBe(true);
      expect(result.moveRollbackRemovedDest).toBe(true);
      expect(result.moveCommitHasNullSha).toBe(true);
      expect(result.apiCompiles).toBe(true);
      expect(result.logicLifted).toBe(true);
      expect(result.layerViolationAfter).toBeLessThanOrEqual(
        result.layerViolationBefore,
      );
      expect(result.touchedTypecheck).toBe(true);
      expect(existsSync(result.reportPath)).toBe(true);
    },
    180_000,
  );
});
