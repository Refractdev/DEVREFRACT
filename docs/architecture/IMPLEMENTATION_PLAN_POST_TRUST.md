# Implementation Plan — Post-Trust (Horizons 1–2)

> **Status:** Engineering plan · Product law amendments from the gap audit are **landed** — Engine code for Horizons 1+ begins with Phase A  
> **Depends on:** [`ARCHITECTURE_GAP_REPORT.md`](./ARCHITECTURE_GAP_REPORT.md) · [`PRODUCT_VISION_LONG_TERM.md`](../product/PRODUCT_VISION_LONG_TERM.md) · [`ROADMAP.md`](../product/ROADMAP.md)  
> **Rule:** Do not expand Correct automation without Evidence. Prefer refusals.

---

## Phase A — Understanding Layer (Horizon 1) ✅ Engine 0.6.0

1. **Scoped full-repo loader** — `packages/github` `DEFAULT_TREE_CAP=500`, configurable `treeCap`; configs (`package.json`, `tsconfig`, framework configs) included for Understanding signals; scoped PR loads merge root configs when `includeConfigs` (default true).
2. **Graph v2** — import→export symbols, `importedBy`, graded Understanding edges, `computeBlastRadius()` for multi-file Correct/Restructure foundation. Path `..` resolution fixed.
3. **`AnalyzeHeadResult.understanding`** — RepositoryMap · UnderstandingGraph · Ownership · Domains · graded claims (proven/qualified/unknown).

**Exit tests:** `src/understanding/understanding.test.ts` — map, graph, ownership, mixed checkout domain, flat-repo unknowns. Trust kernel + product smoke still green.

**Does not include (later phases):** ImprovementPlan object, multi-file Correct apply, project validate/rollback, security domain.

---

## Phase B — Project Validation Adapter (Horizon 1) ✅ Engine **0.7.1** (complete)

1. **`validateProject(workspace)`** — detect package scripts; run `tsc --noEmit`, `test`, `lint`, `build` when present; honest `unknown` when absent.
2. **Validation object** — `ValidationRecord` with steps, verdict (pass/warn/fail), Evidence, confidence before/after.
3. **Mutation lifecycle** — snapshot → isolated apply → validate → compare → verified \| FileMap rollback.
4. **Live Accept integration** — worker always loads FileMap → bot commit → project validate → `verified` \| enqueue `rollback_correction`.
5. **Trust split** — Engine Tier A/B/C (sandbox) ≠ Delivery confidence (ValidationRecord). **Tier A ≠ unattended merge.**

**Exit tests:** worker Accept + rollback enqueue; smoke `productionAcceptFlows`; mutation unit tests.

**Does not include (Phase C+):** ImprovementPlan, multi-file Correct, Restructure, Security domain.

---

## Phase C — ImprovementPlan v0 (Horizon 1→2) ✅ Engine **0.8.0** (complete)

1. Shared ontology: `ImprovementPlan`, `PlanStep` (instanceIds, act, optional correctionId, order, risk, evidence).
2. Engine: fold Instances into a plan (severity × blast × dependencies × domains).
3. Attach plan to `analyzeHead` result; APIs `generateImprovementPlan` / `getImprovementPlan`.
4. Smoke: planning-checkout benchmark — domain narrative, deterministic order, folding.

**Exit:** Plan object in analyze result; no multi-file apply yet; no plan execution.

**Does not include (Phase D+):** Multi-file Correct, Restructure execution, GitHub plan comments, Web Plans UI.

---

## Phase D — Multi-file Correct (Horizon 2) ✅ Engine **0.9.0** (complete)

1. `PackagedCorrection.files: { path, newContent }[]` (+ ChangeSet ontology).
2. GitHub bot commit multi-path.
3. First multi-file transforms: cross-file pure duplicate → shared utility; extractable fetch → service module.
4. Sandbox + project validate over all touched files; rollback on fail.

**Exit:** Multi-file Correct in smoke with ChangeSet + validate/rollback.

**Does not include (Phase E+):** Restructure execution, plan-level Accept UX.

---

## Phase E — Restructure Plan steps (Horizon 2) ✅ Engine **0.10.0** (complete)

1. `RestructurePlan` / `RestructureOperation` ontology (MOVE / EXTRACT / CREATE_BOUNDARY / RELOCATE).
2. Generated from ImprovementPlan PlanSteps with Understanding Evidence gates.
3. Materialize → ChangeSet → Phase B validate / rollback.
4. Never unattended-safe (confidence ≤ 88, human approval required).

**Exit:** Smoke moves a util module, rewrites imports, validate green; boundary proposals refuse inventing rewrites without ready ChangeSet.

**Does not include (Phase F+):** Security domain, plan Accept UX.

---

## Phase F — Security domain admission (Engine 0.11.0) — **DONE**

1. Product admits Security Signatures under catalog domain `security` (not a separate scanner).
2. First set (Advise-only): `secret_in_source`, `dangerous_code_execution`, `unsafe_command_execution`, `sql_injection_risk`, `weak_cryptography`.
3. Findings fold into ImprovementPlan via `security_integrity` steps.
4. Mechanical Correct deferred — trust over automation count. No Block-by-default.

**Exit met:** Security Instances on smoke fixtures; false-positive control; same Instance/Evidence/Plan lifecycle.

**Does not include (still open):** Security Correct transforms, Plan Accept UX, CVE/dependency DB.

---

## Sequencing constraint

```text
A (understanding) → B (real validate + rollback) → C (plans)
        → D (multi-file) → E (restructure) → F (security)
```

Do **not** start F or E before B.  
Do **not** ship multi-file Correct without rollback.

---

## Non-goals for this plan

- Generative Correct
- Auto-merge
- Replacing v1 11 structural Signatures
- Unattended production Tier B
