# Phase D Delivery — Multi-file Correct (Engine 0.9.0)

> **Status:** Complete — bounded ChangeSets; not generative refactor  
> **Date:** 2026-07-21

---

## Objects

| Object | Role |
|--------|------|
| **ImprovementPlan** | Strategy (what / why / order) |
| **PlanStep** | Recommendation; may reference `correctionId` and/or `changeSetId` |
| **ChangeSet** | Coordinated multi-file mutation (operations + blast + Evidence) |
| **Correction** | Executable package; single-file or `files[]` backed by a ChangeSet |

## Lifecycle

```text
PlanStep → ChangeSet → Approve → Apply atomically → Validate → Deliver | Rollback
```

Production always requires human Accept. Smoke may auto-apply Tier A/B after sandbox.

## Supported transforms (deterministic only)

1. **Extract shared utility** — cross-file pure `duplicate_logic` → `_shared/<name>.ts` + re-exports  
2. **Extract service boundary** — extractable `fetch_in_component` → sibling `services/*Api.ts`

## Safety

- Blast radius recorded on ChangeSet  
- Phase B project validate over all touched files  
- Fail → FileMap + bot rollback of prior content  

## Explicit non-goals

- Generative multi-file rewrite  
- Restructure / move-folder execution (Phase E)  
- Security remediation  

See fixtures: `multifile-duplicate`, `multifile-service`.
