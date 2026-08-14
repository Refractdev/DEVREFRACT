# DevRefract — Documentation

> Official documentation system for DevRefract / Refract.  
> Designed to **scale for years**, not to accumulate memos.

**Philosophy:** Simple outside, deep inside.  
**Guiding question:** *Does this make AI-generated code safer to ship?*

---

## Authority order

1. **[`product/PRODUCT_BLUEPRINT.md`](./product/PRODUCT_BLUEPRINT.md)** — highest authority. What DevRefract is and is not. Wins all conflicts.
2. **[`product/FOUNDATION_LOCKS.md`](./product/FOUNDATION_LOCKS.md)** — locked founder decisions index.
3. **Product / mechanism contracts** in [`product/`](./product/) — binding; subordinate to Blueprint.
4. **[`CURRENT_PRODUCT.md`](./CURRENT_PRODUCT.md)** — what the **implemented** app does today (Auth, install gate, stack). Wins over stale experience notes on Auth/Install.
5. **[`architecture/`](./architecture/)** — V2 engineering: Engine, monorepo, schema, GitHub integration, execution plan.
6. **[`design/`](./design/)** — visual & UX contract + voice.
7. **[`experience/`](./experience/)** — IA, flows, interface specs (subordinate to Blueprint + design).
8. **[`site/COPY.md`](./site/COPY.md)** — public marketing / docs site copy (single source).
9. **[`planning/`](./planning/)** — migration / historical implementation sequencing. Does not redefine product law.
10. **[`archive/`](./archive/)** — historical / conflicting docs. **Non-authoritative**.

If documents disagree on product law, **the Blueprint wins**. If they disagree on “what ships now” for Auth/Install, **CURRENT_PRODUCT wins**.

---

## Folder map

```text
docs/
├── README.md                 ← you are here
├── CURRENT_PRODUCT.md        ← implemented app truth
├── site/                     ← public website copy (landing, docs, FAQ…)
├── product/                  ← constitution + mechanism contracts
├── architecture/             ← V2 engineering foundation
├── design/                   ← visual system + copy + UX principles
├── experience/               ← experience strategy, IA, interface specs
├── planning/                 ← migration / sequencing (legacy)
└── archive/                  ← historical / superseded
```

---

## product/ — Product law

| Document | Responsibility |
|----------|----------------|
| [`PRODUCT_BLUEPRINT.md`](./product/PRODUCT_BLUEPRINT.md) | Identity, non-negotiables, architecture vision |
| [`FOUNDATION_LOCKS.md`](./product/FOUNDATION_LOCKS.md) | Locked decision registry |
| [`PRODUCT_VISION_LONG_TERM.md`](./product/PRODUCT_VISION_LONG_TERM.md) | Long-term repository integrity vision |
| [`ROADMAP.md`](./product/ROADMAP.md) | Horizons after Engine 0.5 |
| [`REFRACT_MASTER_OVERVIEW.md`](./product/REFRACT_MASTER_OVERVIEW.md) | Executive orientation |
| [`CORE_OBJECTS.md`](./product/CORE_OBJECTS.md) | Canonical objects |
| [`VALIDATION_CONTRACT.md`](./product/VALIDATION_CONTRACT.md) | Claims, Healthy, evidence grades |
| [`CORRECTION_SYSTEM.md`](./product/CORRECTION_SYSTEM.md) | Correct / Advise / Refuse, C8, Restructure |
| [`INTELLIGENCE_PHILOSOPHY.md`](./product/INTELLIGENCE_PHILOSOPHY.md) | Static detection; LLM copy-only |
| [`GATE_POSTURE.md`](./product/GATE_POSTURE.md) | Posture; Installed vs Enforced |
| [`PR_PRODUCT_CONTRACT.md`](./product/PR_PRODUCT_CONTRACT.md) | PR states, Accept/Dismiss, bot commits |
| [`LAUNCH_SCOPE.md`](./product/LAUNCH_SCOPE.md) | Stack, GitHub wedge, attribution, security |
| [`SIGNATURE_MODEL.md`](./product/SIGNATURE_MODEL.md) | Signature ontology & lifecycle |
| [`SIGNATURE_CATALOG_V1.md`](./product/SIGNATURE_CATALOG_V1.md) | Active v1 Signatures |
| [`CONFIDENCE_MODEL.md`](./product/CONFIDENCE_MODEL.md) | Outcomes → Confidence |
| [`REPOSITORY_INTELLIGENCE.md`](./product/REPOSITORY_INTELLIGENCE.md) | History vs magical learning |

---

## architecture/ — V2 engineering

| Document | Responsibility |
|----------|----------------|
| [`README.md`](./architecture/README.md) | Architecture index |
| [`ARCHITECTURE_GAP_REPORT.md`](./architecture/ARCHITECTURE_GAP_REPORT.md) | Post-0.5 vision fit audit + target architecture |
| [`IMPLEMENTATION_PLAN_POST_TRUST.md`](./architecture/IMPLEMENTATION_PLAN_POST_TRUST.md) | Phases A–F (understanding → security) |
| [`DEVREFRACT_V2_TECH_STACK_AND_ARCHITECTURE.md`](./architecture/DEVREFRACT_V2_TECH_STACK_AND_ARCHITECTURE.md) | **Stack freeze** — runtimes, tooling, system shape |
| [`DEVREFRACT_REPOSITORY_STRUCTURE.md`](./architecture/DEVREFRACT_REPOSITORY_STRUCTURE.md) | Monorepo layout & import rules |
| [`DEVREFRACT_ENGINE_ARCHITECTURE.md`](./architecture/DEVREFRACT_ENGINE_ARCHITECTURE.md) | Intelligence Engine pipeline |
| [`DEVREFRACT_DATABASE_SCHEMA.md`](./architecture/DEVREFRACT_DATABASE_SCHEMA.md) | Conceptual data model |
| [`DEVREFRACT_GITHUB_APP_ARCHITECTURE.md`](./architecture/DEVREFRACT_GITHUB_APP_ARCHITECTURE.md) | GitHub action surface |
| [`DEVREFRACT_MVP_IMPLEMENTATION_PLAN.md`](./architecture/DEVREFRACT_MVP_IMPLEMENTATION_PLAN.md) | MVP phase sequencing |
| [`DEVREFRACT_V2_IMPLEMENTATION_EXECUTION_PLAN.md`](./architecture/DEVREFRACT_V2_IMPLEMENTATION_EXECUTION_PLAN.md) | Tech Lead execution plan (all phases) |
| [`DEVREFRACT_LAUNCH_RUNBOOK.md`](./architecture/DEVREFRACT_LAUNCH_RUNBOOK.md) | Phase 6 — secrets → first Accept |

Post-trust Engine work starts from the **gap report + implementation plan**, not from adding detectors.

---

## design/ — Visual & voice

| Document | Responsibility |
|----------|----------------|
| [`DEVREFRACT_DESIGN_SYSTEM.md`](./design/DEVREFRACT_DESIGN_SYSTEM.md) | Official visual / UX contract |
| [`DESIGN_PRINCIPLES.md`](./design/DESIGN_PRINCIPLES.md) | Product UX thinking |
| [`COPY_GUIDELINES.md`](./design/COPY_GUIDELINES.md) | Voice and microcopy |

---

## experience/ — Experience & interface definition

| Document | Responsibility |
|----------|----------------|
| [`PRODUCT_EXPERIENCE_STRATEGY.md`](./experience/PRODUCT_EXPERIENCE_STRATEGY.md) | Experience identity & trust model |
| [`PRODUCT_EXPERIENCE_DEFINITION.md`](./experience/PRODUCT_EXPERIENCE_DEFINITION.md) | IA, nav, surfaces (GitHub + Web ecosystem) |
| [`WEB_APP_SCREEN_INVENTORY.md`](./experience/WEB_APP_SCREEN_INVENTORY.md) | Screen map Login→Account — **incomplete until closed** |
| [`UX_FLOWS_AND_STATE_MODEL.md`](./experience/UX_FLOWS_AND_STATE_MODEL.md) | Journeys & state machine |
| [`PRODUCT_INTERFACE_ARCHITECTURE_PROPOSAL.md`](./experience/PRODUCT_INTERFACE_ARCHITECTURE_PROPOSAL.md) | Pre-Figma interface architecture |
| [`PRODUCT_INTERFACE_SPECIFICATION.md`](./experience/PRODUCT_INTERFACE_SPECIFICATION.md) | Figma-ready states & journeys |

---

## planning/ — Migration / historical sequencing

Useful for understanding the old codebase strangler path. For **greenfield V2**, prefer [`architecture/DEVREFRACT_V2_IMPLEMENTATION_EXECUTION_PLAN.md`](./architecture/DEVREFRACT_V2_IMPLEMENTATION_EXECUTION_PLAN.md).

| Document | Responsibility |
|----------|----------------|
| [`TRANSFORMATION_PLAN.md`](./planning/TRANSFORMATION_PLAN.md) | Strangler migration order |
| [`IMPLEMENTATION_SEQUENCING.md`](./planning/IMPLEMENTATION_SEQUENCING.md) | Safe sequencing / first milestone |
| [`IMPLEMENTATION_PLAN.md`](./planning/IMPLEMENTATION_PLAN.md) | Phased execution companion |
| [`TECHNICAL_IMPLEMENTATION_PLAN.md`](./planning/TECHNICAL_IMPLEMENTATION_PLAN.md) | Technical systems / APIs (historical plan) |
| [`PRODUCT_ARCHITECTURE_AUDIT.md`](./planning/PRODUCT_ARCHITECTURE_AUDIT.md) | Codebase vs constitution audit |

---

## archive/ — Non-authoritative history

| Document | Note |
|----------|------|
| [`REFRACT_CORE.md`](./archive/REFRACT_CORE.md) | Pre-constitution platform vision — conflicts with Blueprint |
| [`DESIGN.md`](./archive/DESIGN.md) | Old Transforms/Security UI spec — conflicts with Design System |
| [`ALIGNMENT_CHECKLIST.md`](./archive/ALIGNMENT_CHECKLIST.md) | Backend checklist vs REFRACT_CORE |
| [`MARKETING_CHECKLIST.md`](./archive/MARKETING_CHECKLIST.md) | Old marketing/pricing framing |

Use only as historical context. Never override Blueprint or V2 architecture docs.

---

## Reading order (new engineer)

1. [`product/REFRACT_MASTER_OVERVIEW.md`](./product/REFRACT_MASTER_OVERVIEW.md) or Blueprint  
2. [`product/FOUNDATION_LOCKS.md`](./product/FOUNDATION_LOCKS.md)  
3. [`architecture/README.md`](./architecture/README.md) → Engine + Repo structure  
4. [`architecture/DEVREFRACT_V2_IMPLEMENTATION_EXECUTION_PLAN.md`](./architecture/DEVREFRACT_V2_IMPLEMENTATION_EXECUTION_PLAN.md)  
5. [`design/DEVREFRACT_DESIGN_SYSTEM.md`](./design/DEVREFRACT_DESIGN_SYSTEM.md)  

---

## Who updates what

| Change type | Update |
|-------------|--------|
| Identity / Non-Negotiables | `product/PRODUCT_BLUEPRINT.md` |
| New founder lock | `product/FOUNDATION_LOCKS.md` + owning contract |
| V2 build order | `architecture/DEVREFRACT_V2_IMPLEMENTATION_EXECUTION_PLAN.md` |
| Engine / monorepo / schema | `architecture/*` |
| Visual language | `design/DEVREFRACT_DESIGN_SYSTEM.md` |
| Voice | `design/COPY_GUIDELINES.md` |
