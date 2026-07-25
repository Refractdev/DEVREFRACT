# Phase E Delivery — Controlled Restructure (Engine 0.10.0)

> **Status:** Complete — Evidence-backed bounded structural ops; never unattended-safe  
> **Date:** 2026-07-21

---

## Object roles

| Object | Role |
|--------|------|
| **ImprovementPlan** | Overall strategy |
| **PlanStep** | Strategic recommendation (`restructurePlanId?`) |
| **RestructurePlan** | Target structure + bounded operations |
| **RestructureOperation** | `MOVE_MODULE` \| `EXTRACT_MODULE` \| `CREATE_BOUNDARY` \| `RELOCATE_RESPONSIBILITY` |
| **ChangeSet** | Executable file mutations |
| **Correction** | Local / multi-file Correct package |

## Flow

```text
ImprovementPlan → PlanStep → RestructurePlan → ChangeSet → Validate → Deliver | Rollback
```

## Capabilities

1. **Responsibility relocation / CREATE_BOUNDARY** — propose service boundary; materialize only when backed by a ready multi-file Correction  
2. **EXTRACT_MODULE** — shared-utility ChangeSet from pure duplicates  
3. **MOVE_MODULE** — move `utils/*` → `domain/*` with importer rewrite + source delete  

## Trust

- Confidence capped ≤ 88  
- Always `human_approval_required`  
- Never Tier A / unattended-safe  
- Weak ownership → refuse or demote  

## Non-goals

- Generative architecture rewrite  
- Security domain  
- Silent production mutation  

Fixture: `packages/engine/fixtures/restructure-checkout`
