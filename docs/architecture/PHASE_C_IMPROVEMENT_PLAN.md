# Phase C Delivery — ImprovementPlan Intelligence (Engine 0.8.0)

> **Status:** Complete — planning layer generates trusted strategies; does not execute  
> **Date:** 2026-07-21

---

## What shipped

`analyzeHead` now returns an **ImprovementPlan** built from Understanding + Instances + Corrections.

```text
Repository → Understanding → Detection → Instances
                                         ↓
                                  Planning Engine
                                         ↓
                                  ImprovementPlan
                                         ↓
                                  (future execution)
```

## Trust boundary

| Object | Role |
|--------|------|
| **Correction** | Deterministic code modification (may be referenced by `PlanStep.correctionId`) |
| **ImprovementPlan** | Strategic improvement path — **recommendation only in Phase C** |

Phase C does **not** apply Corrections, Restructure, or multi-file mutations.

## Domain folding

Steps are **not** one-per-finding. Related Instances fold into domain narratives (e.g. “Separate Checkout responsibilities”) with Evidence, risk, confidence, and uncertainties.

## APIs

- `generateImprovementPlan({ repositoryId, understanding, instances, corrections })`
- `getImprovementPlan(planId)` — in-process registry after generation

## Next

Phase D — multi-file Correct. Do not execute PlanSteps until D/E trust path exists.
