# Refract — Product Roadmap

> **Status:** Directional · post–0.5 trust foundation  
> **Authority:** Subordinate to Blueprint + [`PRODUCT_VISION_LONG_TERM.md`](./PRODUCT_VISION_LONG_TERM.md)  
> **Detail plan:** [`../architecture/IMPLEMENTATION_PLAN_POST_TRUST.md`](../architecture/IMPLEMENTATION_PLAN_POST_TRUST.md)  
> **Mission filter (next work):** [`../strategy/TRANSFORMATION_CAPABILITY_AUDIT.md`](../strategy/TRANSFORMATION_CAPABILITY_AUDIT.md) — optimize for validated debt reduction, not more detectors

---

## Horizon 0 — Trust kernel (done)

**Engine 0.1 → 0.5**

- 11 structural Signatures (runtime)
- Evidence, Act descend, scarce Corrects
- Trust tiers A/B/C + sandbox boost + audit trail
- Smoke/benchmark with refuse cases
- Local file store / memory loop

**Outcome:** Engineers can believe ready Corrections. Not yet full product vision.

---

## Horizon 1 — Understanding + real validation (in progress)

**Goal:** Whole-repo (or honest large-slice) understanding + project-class Evidence.

- [x] **Phase A (Engine 0.6):** Understanding Layer — repository map, graph v2, ownership, domains, blast radius, graded claims
- [x] **Phase B (Engine 0.7.1):** Project validate + Accept rollback — ValidationRecord, delivery confidence, live Accept wire-up
- [x] **Phase C (Engine 0.8.0):** ImprovementPlan v0 — domain folding, deterministic order, Evidence on every step; recommendation only
- [x] **Phase D (Engine 0.9.0):** Multi-file Correct — ChangeSet, extract utility/service, atomic validate/rollback
- [x] **Phase E (Engine 0.10.0):** Controlled Restructure — RestructurePlan/Operation → ChangeSet; never unattended-safe
- [x] **Phase F (Engine 0.11.0):** Security domain — Advise-first integrity Signatures; ImprovementPlan folding; no CVE scanner
- [x] **Phase G.1:** Productize ImprovementPlan — persist, API integrity/plan, Repository explanation, PR plan section
- [x] **Phase G.2:** Complete product loop — store-backed connect, plan-step prepare, ChangeSet preview, Accept preference, repository memory events
- [x] **Engine 0.12.0 — Transform capacity:** widen fetch/duplicate packaging; `business_logic_in_ui` domain extract; MOVE_MODULE packaged for prepare/Accept
- [x] **Engine 0.13.0 — P2 Corrects:** `missing_timeout` AbortController wiring; `state_explosion` removes fully unused useState only
- [x] **Engine 0.14.0 — Transform capacity:** wider fetch/biz-logic/timeout/write-only→ref Corrects; package backed EXTRACT/BOUNDARY

**Exit:** Tier A / verified for local Corrects; Plans + Restructure explain and (when approved) execute bounded structure changes with validate/rollback; Security findings share the same lifecycle; **humans can see plans and prepare safe Corrects when packaged**; **more AI-debt patterns convert to real improvements**.

---

## Horizon 2 — Plans + multi-file Correct

**Goal:** Execute approved multi-file mechanical changes guided by ImprovementPlans.

- [x] `ImprovementPlan` + `PlanStep` ontology + planner (Engine 0.8.0)
- [x] Multi-file Correction / ChangeSet + multi-file bot commit (Engine 0.9.0)
- [x] Controlled RestructurePlans → ChangeSets (Engine 0.10.0)
- [x] Plan visibility on PR + Web (Phase G.1) — persist ImprovementPlan; integrity summary; Accept still Correction-only
- [x] Plan-step prepare + ChangeSet preview (Phase G.2) — select step → prepare packaged Correct; Accept still GitHub-only
- Plan Accept UX (GitHub-first) — dedicated Plan/Restructure Accept identifiers (beyond Correction Accept)
- **Transform capacity (mission filter):** deepen Correct/Restructure for existing AI-debt families before catalog breadth — see [`TRANSFORMATION_CAPABILITY_AUDIT.md`](../strategy/TRANSFORMATION_CAPABILITY_AUDIT.md)
- Catalog admission process for new structural/quality Signatures (beyond frozen v1 set) — admit only with a transform design

**Exit:** A plan can land multiple safe commits with validation between steps.

---

## Horizon 3 — Architecture + security domains

**Goal:** Architecture and security as first-class domains under trust law.

- Architecture Plans (Advise → Plan → Approve → Restructure)
- [x] Security domain catalog (Engine 0.11.0): secrets, dangerous eval, unsafe shell, SQL string-build, weak crypto — **Advise-first**
- Security Correct only when mechanical + local + high Evidence (not yet enabled)
- Web surfaces for Plans/Confidence (Accept remains production-gated on GitHub)

**Exit:** Refract improves organization and security posture without becoming Sonar.

---

## Horizon 4 — Delivery at scale

**Goal:** Continuous repository integrity.

- Cross-PR memory of Plans and validated abstractions
- Stronger behavior preservation Evidence
- Host expansion only by amendment (still GitHub-first)
- Language expansion only by amendment (React/TS remains home)

---

## Explicit non-goals (still)

- LLM-authored Correct diffs
- Auto-merge
- Issue-count vanity dashboards
- Replacing GitHub as the review platform
- Unattended production apply of Tier B/C

---

## Version naming

| Label | Meaning |
|-------|---------|
| Engine 0.5.x | Trust kernel |
| Engine 0.6+ | Horizon 1 |
| Engine 0.7+ | Horizon 2 |
| Engine 0.8+ | Horizon 3 |
| Catalog `1.x` | Structural v1 core |
| Catalog `2.x` | Multi-domain |
