# Refract — Transformation Plan

**Status:** Binding migration order from current codebase → constitution.  
**Authority:** Subordinate to [`PRODUCT_BLUEPRINT.md`](./PRODUCT_BLUEPRINT.md) and [`FOUNDATION_LOCKS.md`](./FOUNDATION_LOCKS.md). Supersedes Phase 2+ *ordering* narrative in [`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md) where they conflict; Implementation Plan still owns phase tickets and file lists.  
**Sources:** [`PRODUCT_ARCHITECTURE_AUDIT.md`](./PRODUCT_ARCHITECTURE_AUDIT.md), [`CORE_OBJECTS.md`](./CORE_OBJECTS.md), [`SIGNATURE_CATALOG_V1.md`](./SIGNATURE_CATALOG_V1.md).

**Constraint:** Do not destroy the working kernel in `src/core/`, `src/workers/detectors/`, `src/engine/`, `api/_lib/pipelineScan.ts`, `api/pipeline/`, `api/webhooks/github.ts`. Use a **strangler**: new canonical objects alongside Issue/Proposal until cutover.

This document is the product-dependency map for *how* Refract becomes the PR-native constitution. It is not a ticket dump and not a UI redesign brief.

---

## Part 1 — Dependency mapping

For each current concept: depends on / used by / can die? / substitute.

| Concept | Depends on | Used by | Fate | Substitute |
|---------|------------|---------|------|------------|
| **Health Score** (`computeScore` in pipelineScan) | Issue severity counts | health_snapshots, webhook status, drift, PR comments, sample seed | **Die as product truth** | PRVerdict + GateEffect from posture |
| **Proposal** | Issue + diff | Transforms UI, approve/execute/deliver | **Deprecate then replace** | Correction (+ Evidence) |
| **Issue** | Detectors | Proposals, DB `project_issues` | **Deprecate as product noun** | Instance (Signature-linked); keep row as storage during strangler |
| **Transform** (user noun / stepper) | Proposal pipeline | Product IA | **Deprecate naming** | Correction / pipeline stages without “Transform” identity |
| **Hunk** | Proposal diff UI | Approve MODIFY | **Deprecate as product noun** | Partial Accept of Correction files/spans (internal diff structure may remain) |
| **Detector** | AST workers | Detect | **Keep forever (internal)** | Maps to Signature via catalog |
| **Execute** | Accepted proposals | Deliver | **Keep** | Input becomes Correction |
| **Deliver** | Execute + GitHub | DeliverModal / PR path | **Keep and retarget** | Accept-on-PR commits via same Git Data path (`api/_lib/githubPr.ts`) |
| **Dashboard / Transforms inbox** | Proposals | Primary UX today | **Demote center of gravity** (interim secondary) | PR comment/check as primary surface |
| **Activity** | Orphan page + score KPIs | — | **Kill immediately** | — |
| **Tests stage** | Disabled (`TEST_GENERATION_ENABLED=false`) | Soft claims | **Refactor into Evidence/C8** | Run real tests when present; never claim pass on skip |
| **Security** | Engine live; UI dead | Scanners | **Keep engine** | Map to S-OBJ-1 advisory Instances; never gate/Confidence |
| **Gate** (`refract/quality-gate`) | Score | Webhook status | **Refactor** | GateEffect(PRVerdict, Posture, Enforced) |

```mermaid
flowchart TB
  subgraph today [Today]
    Det[Detector]
    Iss[Issue]
    Prop[Proposal]
    Score[HealthScore]
    Dash[TransformsDashboard]
    Wh[WebhookStatus]
    Det --> Iss --> Prop --> Dash
    Iss --> Score --> Wh
  end
  subgraph target [Target]
    Det2[Detector]
    Sig[Signature]
    Inst[Instance]
    Act[Act]
    Corr[Correction]
    Ev[Evidence]
    Verdict[PRVerdict]
    Gate[GateEffect]
    Out[Outcome]
    Det2 --> Sig --> Inst --> Act
    Act --> Corr --> Ev
    Inst --> Verdict --> Gate
    Corr --> Out
  end
  today --> target
```

---

## Part 2 — Transformation order (product dependency)

**Wrong:** UI-first redesign.

**Correct sequence:**

1. **Stop lying** — score/drift/proposal-% no longer product or gate truth; fail-closed claims; kill orphan Activity/demo score teaching.
2. **Ontology** — Signature catalog runtime mapping + Instance identity + Act assignment (CAT-R defaults, descend-only).
3. **Correction packaging** — Proposal strangler emits Correction + Evidence grades (C8); maintain≠author / blast as laws on propose path.
4. **PRVerdict + Posture + InstallState** — compute verdict from Instances/Acts; default Balanced; Installed vs Enforced model.
5. **GitHub surface** — rewrite comment/status from score dump to constitution hierarchy; GateEffect; draft/fork rules (P1-G).
6. **Accept/Dismiss on PR** — bot commit (P1-B), revalidate (P1-R), wire through existing execute/deliver primitives.
7. **Outcomes + HistoryEvents** — Avoided/Shipped/Neutral on merge; stop treating health_snapshots as confidence.
8. **Demote Transforms** — secondary/power-user or thin mirror of PR objects (no new dashboard product).
9. **Later (not v1 blocker)** — Confidence Home, Repo History UI, Metrics windows.

---

## Part 3 — REMOVE plan

### Kill immediately (unblocks honesty; does not require new ontology)

- Health score as merge/product truth (`api/_lib/pipelineScan.ts`, webhook status, drift).
- Drift-on-score alerts as product signal.
- Proposal `% confidence` as user-facing Confidence (`TransformsPage.tsx`).
- Orphan `ActivityPage.tsx` + unused `useMonitorFeed` / vanity MetricCards.
- Score-centric sample seeds teaching issue counts / health (`sampleDemo*`, `sampleSeed*`).
- Active product status of `genericNaming` (Demote per CAT-R).
- Stale “protected” / monitor URL copy without Enforced.

### Deprecate (internal temporary)

| Concept | Why it exists | Why it dies | Replaced by |
|---------|---------------|-------------|-------------|
| **Proposal** | Shipping unit today | Wrong noun/center | Correction |
| **Hunk** (product language) | Partial accept UI | Constitution uses partial Accept | Correction partial accept |
| **Transform** naming | Accreted IA | Unsettled vocabulary | Correction / pipeline verbs |
| **health_snapshots** | History store | Score history ≠ CF-R | HistoryEvent + Outcomes (snapshots may linger empty/unused until dropped) |
| **Issue as product noun** | DB spine | Signature/Instance | Instance (row may keep `project_issues` shaped during strangler with `signature_id`) |

---

## Part 4 — REFACTOR plan

### Detection

- **Today:** Detector → Issue.
- **Target:** Detector → Signature → Instance.
- **Work:** Catalog map in code from [`SIGNATURE_CATALOG_V1.md`](./SIGNATURE_CATALOG_V1.md); stamp `signature_id` at detect; demote non-catalog AI detectors; keep generics out of primary path.

### Correction

- **Today:** Issue → Proposal (patch/transform/advisory).
- **Target:** Instance → Act → Correction → Evidence.
- **Work:** Classify Act from catalog defaults + runtime descend; only fully-ready Correct when C8 satisfied; Advisories explicit; no LLM diffs (INT-R).

### Validation

- **Today:** Soft typecheck + tests always skip + score.
- **Target:** Evidence grades + C8 packaging.
- **Work:** Attach `proven|qualified|unknown|contradicted` per claim; never “tests still pass” on skip; incomplete analysis → error/needs_judgment semantics (V6).

### GitHub

- **Today:** Webhook → score status + issue comment → humans leave for dashboard.
- **Target:** PRVerdict comment/check → Accept/Dismiss → bot commit → full revalidate.
- **Work:** Retarget `processWebhookEvent` / status helper; reuse `githubPr.ts` for Accept commits; Enforced detection for “merge blocked” copy (G7).

### Storage

**Survive (strangler):** `project_issues`, `project_proposals`, `project_decisions`, `execution_artifacts`, auth/projects, `security_findings` (as advisory class).

**Add (canonical):** Signature registry (code or table), Instance fields (`signature_id`, act, evidence), Correction linkage, Outcome, HistoryEvent, InstallState, Posture (per repo).

**Stop writing as truth:** score into snapshots/statuses; drift_alerts on score.

---

## Part 5 — BUILD order

### P0 — Without this, Refract is not the constitution

1. **Kill score-as-truth + vanity surfaces** — Deps: none. Risk: low if status becomes pending/fail-closed. Impact: stops Trust fraud.
2. **Signature→Instance→Act in detect/propose path** — Deps: CAT-R. Risk: medium mapping bugs. Impact: product vocabulary exists.
3. **Evidence grades + C8 packaging on Correct** — Deps: Act/Correction. Risk: fewer “ready” fixes (honest). Impact: Validation Contract live.
4. **PRVerdict + GateEffect + Posture default Balanced** — Deps: Instances/Acts. Risk: medium. Impact: gate meaning without score.
5. **InstallState Installed/Enforced** — Deps: GitHub App metadata. Risk: permission edge cases. Impact: G7 honesty.

### P1 — Required for beta (PR-native value)

6. **Constitution PR comment + status** — Deps: PRVerdict. Risk: comment noise if wrong. Impact: in-flow value.
7. **Accept / Dismiss / Override on PR + bot commit + revalidate** — Deps: Correction, githubPr, P1-R. Risk: **highest** (trust + permissions). Impact: PR is the product.
8. **Outcomes on merge + HistoryEvents** — Deps: Accept/Dismiss + merge webhook. Risk: medium attribution of terminal state. Impact: CF-R data plane.
9. **Draft/fork/no-commit degradation (P1-G)** — Deps: PR surface. Risk: low. Impact: no fake Accept.

### P2 — After beta kernel

10. Confidence computation + cold start N=5 (no Home UI required yet).
11. Demote/remove Transforms-as-identity; optional thin mirror.
12. Confidence Home / Repo History (Phase 3 constitution)—only after outcomes exist.
13. Enable real test runs in C8 when suites exist (careful flakes policy).

**Mapping to Implementation Plan phases:** P0–P1 ≈ Phase 2 execution (ordered by this document). P2 items 10–13 ≈ Phase 3 prerequisites then Phase 3 UI. Do not start Phase 3 Confidence Home until Outcomes exist (item 8).

---

## Part 6 — Final decisions

### The new Refract architecture

**Before:** Transform dashboard — scan repo, triage proposals, accept in-app, deliver PR; gate by health score.

**After:** PR-native immune system — static Detector maps to curated Signature; Instance gets Act; Correct carries Evidence; PR shows PRVerdict; human Accept/Dismiss; bot commit; revalidate; Outcome feeds Confidence history. Web app builds trust over time, not a findings inbox.

### Top 5 irreversible decisions

1. Score is never again the merge/product truth.
2. Signature catalog (not detectors) is the user-facing failure vocabulary.
3. Corrections stay deterministic in v1 (no generative Correct).
4. Primary Accept lives on the PR (dashboard cannot remain the center).
5. Confidence is Outcomes (Avoided/Shipped/Neutral), never gauges or finding counts.

### Top 5 things we must NOT build

1. Confidence Home / charts before Outcomes exist.
2. Generative LLM Correct path.
3. Restoring Security/Govern/Activity pillars.
4. Exception catalogs / per-detector settings / numeric thresholds.
5. Multi-host or non-React/TS expansion before v1 wedge works.

### First realistic milestone

**“Honest gate + Signature Instances on scan”**

- Score removed from status/comment/product claims.
- Detect emits Signature-linked Instances with Acts.
- Webhook posts fail-closed PRVerdict-shaped signal (even if Accept-on-PR is not done yet).
- Kernel scan/deliver still works; Transforms may still exist but no longer defines Refract.

That milestone is the minimum coherent step from audit RED Validation/Signatures/Confidence toward constitution without requiring full PR Accept in one leap.

---

## Related documents

- [`PRODUCT_ARCHITECTURE_AUDIT.md`](./PRODUCT_ARCHITECTURE_AUDIT.md) — keep / refactor / remove / build inventory
- [`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md) — phase tickets; follow this plan’s dependency order for Phase 2+
- [`CORE_OBJECTS.md`](./CORE_OBJECTS.md) — target ontology
- [`SIGNATURE_CATALOG_V1.md`](./SIGNATURE_CATALOG_V1.md) — CAT-R mapping source
- [`PR_PRODUCT_CONTRACT.md`](./PR_PRODUCT_CONTRACT.md) — Accept/Dismiss / bot / degradation
- [`GATE_POSTURE.md`](./GATE_POSTURE.md) — GateEffect / Enforced
- [`VALIDATION_CONTRACT.md`](./VALIDATION_CONTRACT.md) / [`CORRECTION_SYSTEM.md`](./CORRECTION_SYSTEM.md) — Evidence / C8
