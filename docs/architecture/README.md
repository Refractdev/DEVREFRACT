# DevRefract — Architecture Documentation

> **Status:** Official engineering foundation (pre-implementation)  
> **Product:** DevRefract  
> **Philosophy:** Simple outside, deep inside.  
> **Guiding question:** *Does this make AI-generated code safer to ship?* If not, it does not belong in V2.

This folder freezes **how** DevRefract V2 is engineered. It does not redefine product law. Product constitution lives in [`../product/`](../product/). Full docs map: [`../README.md`](../README.md).

---

## Reading order

| Order | Document | Purpose |
|-------|----------|---------|
| 0 | [`ARCHITECTURE_GAP_REPORT.md`](./ARCHITECTURE_GAP_REPORT.md) | Post-0.5 audit: vision fit, ceilings, target architecture |
| 0b | [`IMPLEMENTATION_PLAN_POST_TRUST.md`](./IMPLEMENTATION_PLAN_POST_TRUST.md) | Phases A–F after trust foundation |
| 0c | [`PHASE_A_UNDERSTANDING.md`](./PHASE_A_UNDERSTANDING.md) | Phase A delivery notes (Engine 0.6) |
| 0d | [`PHASE_B_VALIDATE_ROLLBACK.md`](./PHASE_B_VALIDATE_ROLLBACK.md) | Phase B delivery notes (Engine 0.7.1) |
| 0e | [`PHASE_C_IMPROVEMENT_PLAN.md`](./PHASE_C_IMPROVEMENT_PLAN.md) | Phase C delivery notes (Engine 0.8.0) |
| 0f | [`PHASE_D_MULTIFILE_CORRECT.md`](./PHASE_D_MULTIFILE_CORRECT.md) | Phase D delivery notes (Engine 0.9.0) |
| 0g | [`PHASE_E_RESTRUCTURE.md`](./PHASE_E_RESTRUCTURE.md) | Phase E delivery notes (Engine 0.10.0) |
| 0h | [`PHASE_F_SECURITY.md`](./PHASE_F_SECURITY.md) | Phase F Security domain (Engine 0.11.0) |
| 0i | [`PHASE_G_PRODUCTIZATION_AUDIT.md`](./PHASE_G_PRODUCTIZATION_AUDIT.md) | Phase G productization audit |
| 0j | [`PHASE_G1_IMPROVEMENT_PLAN_PRODUCT.md`](./PHASE_G1_IMPROVEMENT_PLAN_PRODUCT.md) | Phase G.1 delivery (plan persist + explain) |
| 0k | [`ENGINE_CURRENT_STATE_AUDIT.md`](./ENGINE_CURRENT_STATE_AUDIT.md) | Post–G.1 capability audit (inspection only) |
| 0l | [`ARCHITECTURE_CONTRACT.md`](./ARCHITECTURE_CONTRACT.md) | Architecture Contract + AI Code Receipt + `/refract` summons |
| 1 | [`DEVREFRACT_V2_TECH_STACK_AND_ARCHITECTURE.md`](./DEVREFRACT_V2_TECH_STACK_AND_ARCHITECTURE.md) | **Stack freeze** — tooling, runtimes, system shape |
| 2 | [`DEVREFRACT_REPOSITORY_STRUCTURE.md`](./DEVREFRACT_REPOSITORY_STRUCTURE.md) | Monorepo layout, package boundaries, import rules |
| 3 | [`DEVREFRACT_ENGINE_ARCHITECTURE.md`](./DEVREFRACT_ENGINE_ARCHITECTURE.md) | Proprietary Intelligence Engine (the moat) |
| 4 | [`DEVREFRACT_DATABASE_SCHEMA.md`](./DEVREFRACT_DATABASE_SCHEMA.md) | Conceptual data model |
| 5 | [`DEVREFRACT_GITHUB_APP_ARCHITECTURE.md`](./DEVREFRACT_GITHUB_APP_ARCHITECTURE.md) | GitHub as primary action surface |
| 6 | [`DEVREFRACT_MVP_IMPLEMENTATION_PLAN.md`](./DEVREFRACT_MVP_IMPLEMENTATION_PLAN.md) | Correct build order (phases 0–5) |
| 7 | [`DEVREFRACT_V2_IMPLEMENTATION_EXECUTION_PLAN.md`](./DEVREFRACT_V2_IMPLEMENTATION_EXECUTION_PLAN.md) | Tech Lead execution plan — all phases, criteria, risks |
| 8 | [`DEVREFRACT_LAUNCH_RUNBOOK.md`](./DEVREFRACT_LAUNCH_RUNBOOK.md) | Phase 6 — secrets → first Accept onboarding |

---

## Architectural center

```text
                    DEVREFRACT
                         │
              Intelligence Engine
                         │
           ┌─────────────┴─────────────┐
           │                           │
      GitHub App                   Web App
     (action UI)                 (product UI)
```

- **Engine** = product moat  
- **GitHub App + Web App** = **one ecosystem** — both UIs are first-class  
- **GitHub** = action UI (Check, comment, Accept/Dismiss on the PR)  
- **Web** = product UI (auth, install, Confidence memory, repos, account) — craft bar Linear/Vercel; **not** optional chrome  
- Default Accept stays on GitHub; that does **not** demote Web design  
- Screen inventory (incomplete until closed): [`../experience/WEB_APP_SCREEN_INVENTORY.md`](../experience/WEB_APP_SCREEN_INVENTORY.md)  


---

## Ontology (shared across all docs)

Signature · Instance · Act · Correction · Evidence · Verdict · Outcome · Confidence · ImprovementPlan · Understanding

**Forbidden as product truth:** health scores, fake confidence gauges, issue-count headlines, purposeless dashboards.

---

## Related product law

Align with (do not redefine):

- Product Blueprint / Foundation Locks  
- Validation · Correction · Intelligence · PR · Gate · Launch · Signature · Confidence · Core Objects contracts  
- [`DEVREFRACT_V2_TECH_STACK_AND_ARCHITECTURE.md`](./DEVREFRACT_V2_TECH_STACK_AND_ARCHITECTURE.md) (stack freeze)

---

*No code in this folder. Implementation starts only after these documents are accepted.*
