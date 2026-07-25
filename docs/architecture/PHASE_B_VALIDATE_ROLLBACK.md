# Phase B Delivery — Project Validate + Rollback (Engine 0.7.1)

> **Status:** Complete — Accept path consumes validate + rollback  
> **Date:** 2026-07-21

---

## Live Accept flow

```text
User Accept (GitHub)
  → load FileMap (fail closed if empty/unavailable)
  → mutation snapshot (previousFileContent)
  → bot commit apply
  → project validate (ValidationRecord)
  → PASS: lifecycle verified + delivery confidence
  → WARN: revalidating (unknowns disclosed; never invent proven tests/build)
  → FAIL: enqueue rollback_correction → restore previousFileContent → Evidence
```

## Trust split

| Layer | Meaning |
|-------|---------|
| **Engine confidence / Tier A\|B\|C** | Packaging: transform + sandbox. **Tier A ≠ unattended merge.** |
| **Delivery confidence** | `ValidationRecord.confidenceAfter` after project validate |

## Wired surfaces

| Path | Role |
|------|------|
| `apps/worker/src/main.ts` | Always `loadFilesForApply` on Accept |
| `processApplyCorrection.ts` | Commit → validate → verified \| rollback enqueue |
| `processRollbackCorrection.ts` | Restore + history (what / why / restored) |
| Smoke `productionAcceptFlows` | Pass, fail→rollback, missing scripts |

## Next

Phase C — ImprovementPlan (Engine 0.8.0) is complete. Next: Phase D multi-file Correct.
