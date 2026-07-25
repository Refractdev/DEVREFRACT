# Refract — Product Architecture Audit

> **Status:** Historical audit + F0 errata  
> **Against:** Product Blueprint + Foundation Locks (constitution)  
> **Date:** 2026-07-11 (errata 2026-07-12)  
> **Rule:** Current code is historical evidence, not product truth.

---

## F0 errata (2026-07-12) — DO NOT re-implement shipped spine

The July 11 body below is **stale** for the PR-native runtime. As of the foundation migration working tree:

| Claim in original audit | Actual (verify in code) |
|-------------------------|-------------------------|
| PR Accept/Dismiss missing | **Shipped** — `api/pr/accept|confirm|dismiss`, comment commands, bot commit |
| Gate from health score | **Shipped** — `computePrVerdict` + Check Runs (`Refract`) |
| Signature layer missing | **Shipped** — catalog + `signature_id`/`act` on issues/proposals |
| Outcomes missing | **Shipped writer** — merge attribution in `outcomeService` |
| Monitor feed as product | **Gone (410)** — `api/monitor/feed.ts` |

**Still remaining (see Foundation Migration Roadmap F1–F7):** InstallState detection, draft Check cap, Override, Evidence harden, Confidence read model, entitlement surface, score writer sunset. Transforms UI demotion is a **separate UI project**.

---

## Executive summary (historical — 2026-07-11)

**The Refract we have today** is a **dashboard-centric Transforms product**: scan a repo → inbox of **proposals** (often advisory) → accept in the web app → execute → open PR / commit. Detection is largely **deterministic AST**. GitHub webhooks post **health scores** and quality-gate statuses. The UI has been partially collapsed (Issues/Fixes/Security nav removed), but the **core ontology and metrics remain pre-constitution**.

**The Refract we must become** is a **PR-native immune system**: Detector → **Signature** → **Instance** → Act → deterministic **Correction** + **Evidence grades** → Accept/Dismiss on the PR → **Outcome** (Avoided/Shipped/Neutral) → **Confidence** from history — with Installed≠Enforced, no vanity 0–100 health score, and React/TS + GitHub-first honesty.

**Gap in one line (updated):** Runtime PR spine largely shipped; remaining Trust fraud is score writers, missing Enforced detection, and no Confidence read model. Dashboard Accept remains strangler secondary.

---

# Part 1 — Inventory of the current product

## Perceived product (from code/UI)

| Question | Today |
|----------|--------|
| **Promise** | Find structural issues in a repo and propose fixes you accept in Refract, then ship via PR/commit |
| **Problem** | Code quality / AI-ish structural debt in TS/React-ish codebases (mixed with generic lint-class detectors demoted in feed) |
| **Primary flow** | Auth → Onboarding (GitHub/sample) → Projects → **Transforms** (scan → review proposals → accept → execute → deliver) |
| **Primary user** | Individual developer / small team using the **web app** as the work surface |
| **Primary concepts** | Project, Issue, **Proposal**, Hunk, Diff, Pipeline (Propose→Accept→Execute→Deliver), Health Snapshot, Score, Detector/Category, Drift (orphaned) |

## Live surfaces

| Area | Location | State |
|------|----------|--------|
| Auth | `src/pages/AuthPage.tsx` | Complete |
| Onboarding | `src/pages/OnboardingFlow.tsx` | Partial (2 real steps; stale i18n “issues”) |
| Workspace repos | `src/pages/ProjectsPage.tsx` | Complete |
| Billing | `src/pages/workspace/BillingPage.tsx` | Complete |
| Help | `src/pages/HelpPage.tsx` | Complete |
| Account settings | `src/pages/workspace/settings/*` | Complete |
| **Transforms** | `src/pages/project/transforms/TransformsPage.tsx` + `src/components/transforms/*` | Complete (core value today) |
| Project settings | general / git / danger | Partial vs posture/Enforce |
| Activity | `src/pages/project/activity/ActivityPage.tsx` | **Dead UI** (orphaned file) |
| Issues / Fixes / Security pages | deleted | Dead |
| Govern UI | deleted | Dead |
| Confidence Home | — | **Missing** |
| PR-native Accept/Dismiss | — | **Missing** (web accept only) |

## Features (selected)

| Feature | Location | Does today | Problem it tries to solve | State |
|---------|----------|------------|---------------------------|--------|
| Repo scan (detect+propose) | `api/_lib/pipelineScan.ts`, `api/analysis/rescan.ts`, `src/core/detect`, `src/core/propose` | Persist issues + proposals | Find + package fixes | Complete |
| Detector classification | `src/core/detectorClassification.ts`, workers index | Tag ai-specific vs generic; filter Transforms feed | Reduce lint noise | Partial (product Signature layer missing) |
| Proposal review UI | TransformsPage, ProposalDiffViewer | Inbox + hunk accept | Human review of fixes | Complete (wrong center of gravity) |
| Approve API | `api/pipeline/approve.ts` | ACCEPT/REJECT/IGNORE/SNOOZE/MODIFY | Decisions | Complete |
| Execute | `src/core/execute/*`, `api/pipeline/execute.ts` | Apply diffs + soft safety gate | Safe apply | Complete |
| Deliver PR/commit | `api/pipeline/deliver.ts`, `api/_lib/githubPr.ts` | Git Data API PR or direct commit | Ship fixes | Complete |
| Test stage | `src/core/test/index.ts` | **Always skip** (`TEST_GENERATION_ENABLED=false`) | Validate corrections | Experimental/disabled |
| Typecheck gate | `src/core/safety/gate.ts` | Soft virtual typecheck | Safety | Partial |
| GitHub webhook scan | `api/webhooks/github.ts`, `processWebhookEvent.ts` | Clone + scan on push/PR | Continuous protection | Complete |
| Commit status | `postCommitStatus` → `refract/quality-gate` | Pass/fail from **score** | Merge gate | Partial (wrong signal) |
| PR comment | webhook path | Score / issues / security narrative | In-PR visibility | Partial (not constitution hierarchy) |
| Health snapshots | DB + pipelineScan | 0–100 score history | Trend/health | Complete (vanity vs CF-R) |
| Drift alerts | `api/_lib/drift.ts`, monitor feed | Score drop alerts | Regression | Partial / wrong metric |
| Security scanners | `src/security/*`, `api/security/index.ts` | RLS/auth/secrets/etc. | Security debt | Engine complete; product pillar removed |
| Govern policy core | `src/core/govern/index.ts` | Still evaluated in scan | Policy | Orphan capability |
| Monitor feed API | `api/monitor/feed.ts` | Feed + drift | Activity | Partial; UI dead |
| Sample/demo | `sampleDemo*`, `sampleSeed*` | Fake issues/scores | Onboarding wow | Complete (teaches wrong product) |
| MCP / CLI | `packages/mcp`, `packages/cli` | Agent tools (govern stripped) | Agent access | Partial |
| LLM copy/arch | `api/ai.ts`, architecture engine | Briefing, explain, arch rewrite | Assist | Complete; mostly off Transforms path |
| Alerts settings API | `api/settings/alerts.ts` | Persist alert config | Notifications | Backend lives; UI removed |

---

# Part 2 — Audit vs constitution

## Validation — **RED**

| Question | Today | Desired |
|----------|-------|---------|
| Evidence grades? | **No** (`proven/qualified/unknown/contradicted` docs-only) | Required |
| tests vs typecheck vs unknown? | Soft typecheck; tests **always skip**; no graded packaging | V5=C |
| Overclaims? | Risk: UI/PR may imply strength; proposal shows unrelated “% confidence” | Fail-closed claims |
| Fail-closed on incomplete? | Webhook/status use **score**, not V6 error/needs_judgment semantics | V6 |

**Classification: RED** — contradicts Validation Contract at the claim/evidence layer (typecheck partial only).

---

## Correction System — **REFACTOR**

| Question | Today |
|----------|-------|
| How generated? | Detector patches + deterministic engine transforms (`src/engine`) + advisory fallback |
| Deterministic? | **Yes** for primary Transforms path |
| Free LLM Correct? | **No** on main propose path (architecture LLM optional elsewhere) |
| Maintain vs author? | **Not modeled** as product law |
| Blast control? | Engine safety filters; not constitution blast matrix |
| Validation before Correct? | Soft typecheck at execute/deliver; **no C8 packaging**; tests disabled |

**KEEP** deterministic propose path.  
**REFACTOR** toward Signature defaults, Act descend-only, C8 evidence, catalog dual rules (e.g. duplicate_logic).  
**REMOVE** (as product promise) any implication that every finding has a shippable Correct.

---

## Detection / Intelligence — **YELLOW → REFACTOR**

| Question | Today |
|----------|-------|
| How findings born? | AST detectors in `src/workers/detectors/*` |
| Static? | **Yes** |
| LLM decides findings? | **No** on Transforms path — **aligned with INT-R** |
| Detectors without Signature? | **All of them** — no Signature object |
| Detector → Signature → Instance? | **Missing** — Issue/Proposal only |

**Violations of INT-R:** None on “LLM creates findings.”  
**Violations of ontology:** No Signature/Instance/Act layer; `genericNaming` still ai-specific in code while **Demoted** in CAT-R.

---

## Signatures — **RED** (docs-only)

| Question | Today |
|----------|-------|
| Product Signatures? | Only in `docs/SIGNATURE_CATALOG_V1.md` |
| Stable IDs? | Detector/category names + `issueSignature` fingerprint (dedup), not catalog IDs |
| Detector mixed with product? | **Yes** — detectors are the product vocabulary |
| Lifecycle? | No |
| Instances? | Implicit as issue rows; not Instance objects |

**Classification: RED** vs Sig1–3 / CAT-R.

---

## Confidence — **RED**

| Exists today | vs CF-R |
|--------------|---------|
| 0–100 **health score** (`computeScore`) | Forbidden gauge / vanity |
| Proposal **% confidence** heuristic | Wrong meaning of “confidence” |
| Drift / score drop | Vanity regression |
| Activity MetricCards (orphaned) | Vanity |
| Avoided/Shipped/Neutral | **Absent** |
| Cold start N=5 | Absent |

**Classification: RED.**

---

## Repository Intelligence — **YELLOW**

| Exists | Verdict |
|--------|---------|
| Embeddings / magical memory | **Absent** — GOOD vs RI-R |
| History of scores / commits | Exists — **wrong shape** (not Outcome HistoryEvents) |
| Analysis-time architecture engine | Exists separately — closer to “rediscover now” |
| “Repo memory” marketing copy | Risk |

**CORRETO:** no embeddings.  
**INCORRETO:** treating score snapshots as intelligence compounding.

---

## PR Contract — **RED** (center of gravity)

| Stage | Today | Desired |
|-------|-------|---------|
| Analysis | Webhook + dashboard rescan | OK as trigger |
| Comment | Score/issue dump | Verdict hierarchy + Signature grouping |
| Accept | **Web app** Transforms | **In-PR** Accept → bot commit |
| Dismiss | REJECT/IGNORE on proposals | PR-scoped Dismiss |
| Commit | Deliver modal (PR or direct; PR preferred visually) | Bot commit on Accept (P1-B) |
| Revalidate | Rescan / re-deliver ad hoc | Full revalidate rules P1-R |
| Installed/Enforced | Not modeled in product language | G7 |
| Draft/fork policies | Partial GitHub behavior | P1-G |

**Classification: RED** for PR-is-the-product; Transforms keep dashboard as primary work surface.

---

# Part 3 — Architecture map

## Backend (critical paths)

| Service | Responsibility | Critical? |
|---------|----------------|-----------|
| `pipelineScan` | detect+propose+persist+score+govern/monitor hooks | **Yes** — score is the poison |
| `pipeline/approve|execute|deliver` | Decision → apply → GitHub | **Yes** — keep, retarget |
| `webhooks/github` | Continuous scan + statuses + comments | **Yes** — rewrite signal |
| `security/index` | Security scan API | Keep engine; don’t restore pillar |
| `monitor/feed` | Feed API | Likely shrink/remove as product |
| `ai.ts` | LLM copy/arch | Keep within A3 bounds |
| `govern` HTTP | Deleted | Good |
| Settings alerts | Backend without UI | Decide KEEP backend vs REMOVE |

**Dependencies:** Supabase auth/DB, GitHub App, optional Groq/OpenRouter, Stripe.

## Frontend

| | |
|--|--|
| Pages | Auth, Onboarding, Projects, Billing, Help, Settings, **Transforms**, Project settings |
| Main components | transforms/*, shell sidebars, DeliverModal |
| States | Proposal status machine; no PRVerdict; no InstallState |
| User flows | Dashboard-first; GitHub deliver is exit, not home |

## Database / storage

| Entity | Role vs constitution |
|--------|----------------------|
| `project_issues` + `detector_class` | Closest to Instance raw material |
| `project_proposals` | Correction-ish; not Evidence-graded |
| `project_decisions` | Accept/reject — not Outcome |
| `execution_artifacts` | Apply record |
| `health_snapshots` | **Score history — REMOVE/REPLACE for CF-R** |
| `commit_analyses`, `drift_alerts` | Score/monitor — rethink |
| `security_findings` | Engine OK; S-OBJ-1 mapping needed |
| Signature / Outcome / Evidence tables | **Missing** |

## AI layer

| Where LLM enters | INT-R risk |
|------------------|------------|
| `api/ai.ts` explain/briefing/name/refactor(msg)/arch-* | OK if copy-only; arch-rewrite must not become Correct path |
| Transforms propose | **Not LLM** — aligned |
| Risk | Using LLM architecture rewrite as silent Correct; marketing “AI fixes” overclaim |

---

# Part 4 — Final classification table

| Área | Estado atual | Estado desejado | Ação |
|------|--------------|-----------------|------|
| Deterministic detectors | Live AST | Detector under Signature | **KEEP WITH CHANGES** |
| detectorClass filter | Live in usePipeline | Feed = catalog Acts | **KEEP WITH CHANGES** |
| Propose transforms | Deterministic + advisory | C8 + catalog defaults | **REFACTOR** |
| Transforms web inbox | Primary UX | Secondary / power-user or interim | **REFACTOR** (demote center of gravity) |
| Proposal % confidence | Shown in UI | Remove / replace | **REMOVE** (as Confidence) |
| Health 0–100 score | Core to scan/webhook/gate | Forbidden | **REMOVE** |
| Drift-on-score | Live | Outcomes-based or remove | **REMOVE / REPLACE** |
| Activity page | Orphan file | Repo History later | **REMOVE** file now |
| Monitor feed API | Live | HistoryEvents or drop | **REFACTOR / REMOVE** |
| Govern HTTP | Deleted | Stay deleted | **KEEP** (absence) |
| Govern core in scan | Still runs | Explicit posture only | **REFACTOR** |
| Security engine | Live | S-OBJ-1 Advise | **KEEP WITH CHANGES** |
| Security UI pillar | Deleted | Stay deleted | **KEEP** |
| GitHub deliver PR | Live | Keep as ship path | **KEEP** |
| GitHub webhook | Live | PR verdict + Enforced semantics | **REFACTOR** |
| Commit status quality-gate | Score-based | GateEffect from PRVerdict+Posture | **REFACTOR** |
| Evidence grades | Absent | Required | **BUILD** |
| Signature catalog runtime | Absent | CAT-R | **BUILD** |
| Instance/Act model | Absent | CORE_OBJECTS | **BUILD** |
| PR Accept/Dismiss | Absent | P1 contract | **BUILD** |
| Bot commit on Accept | Partial via deliver | P1-B | **BUILD** |
| Outcomes Avoided/Shipped | Absent | CF-R | **BUILD** |
| Confidence Home | Absent | Phase 3 | **BUILD** (later) |
| Installed/Enforced | Absent | G7 | **BUILD** |
| Posture selector | Absent (old gate mode debris) | Balanced default | **BUILD** |
| Sample demo scores | Live | Signature/outcome demo | **REFACTOR** |
| Test sandbox stage | Disabled | C8 when tests exist | **BUILD / ENABLE** carefully |
| MCP/CLI | Partial | Align verbs to constitution | **KEEP WITH CHANGES** |
| Docs constitution | Locked | Law | **KEEP** |

---

# Part 5 — What must die

## Features / concepts that should die (with reason)

1. **0–100 health score as product truth** — vanity; contradicts CF-R / Trust  
2. **Proposal “N% confidence” as user Confidence** — wrong word; Trust risk  
3. **Drift alerts on score drops** — vanity regression  
4. **Activity / KPI MetricCards** — vanity dashboard (file already orphan)  
5. **Dashboard-as-primary Accept path** (long-term) — contradicts PR-is-the-product  
6. **Commit-direct as equal peer** — already de-emphasized; constitution prefers PR path  
7. **generic_naming as active AI-specific product** — Demoted in CAT-R; still in code group  
8. **Govern as product surface** — already removed; keep dead  
9. **Security as navigable pillar** — already removed; keep dead  
10. **“Protected” language without Enforced** — Trust lie (G7)  
11. **Score-based webhook status as “quality gate”** — wrong GateEffect  
12. **Demo seeds that teach health scores / issue counts** — trains wrong mental model  
13. **Legacy vocabulary in i18n** (issues, drift dashboards, health score strings) — cognitive load  
14. **Transforms as the definition of Refract** — interim tool, not identity  

---

# Part 6 — Preserve / contradictions / roadmap

## Biggest contradictions

1. **Docs say PR is the product; code makes Transforms the product.**  
2. **Docs forbid 0–100 confidence gauges; pipeline computes and gates on them.**  
3. **Docs require Signature→Instance; code has Detector→Issue→Proposal.**  
4. **Docs require Evidence grades + real tests claims; tests stage is off and grades missing.**  
5. **Docs require Avoided/Shipped; code has Accept/Reject without merge Outcomes.**  
6. **CAT-R demotes generic_naming; code still lists it ai-specific.**  
7. **INT-R largely held on detection; product narrative still “scan dashboard.”**

## Top 10 to remove (or stop treating as truth)

1. Health score as gate/input  
2. Drift-on-score  
3. Proposal % confidence UI  
4. Orphan ActivityPage + unused monitor hooks as product  
5. Score-centric sample seeds  
6. Stale “monitor” status target URLs  
7. Equal-weight commit-direct positioning (finish demotion)  
8. Active product status for `generic_naming`  
9. Vanity i18n (health score, drift dashboards)  
10. Any restored Security/Govern nav

## Top 10 to preserve

1. Deterministic detector engine (`src/workers/detectors`)  
2. Deterministic propose/transform path (`src/core/propose`, `src/engine`)  
3. `detectorClass` tagging + feed filter skeleton  
4. Execute + snapshot + deliver to GitHub  
5. GitHub App webhook clone→scan loop  
6. Soft typecheck safety gate (evolve, don’t trash)  
7. Security scanners as **engine** (not pillar)  
8. Design-token Transforms UI craft (patterns reusable)  
9. Supabase auth + project model  
10. Constitution docs / Foundation Locks  

## Transformation roadmap (non-implementation)

```text
TODAY
  Dashboard Transforms + Score gate + Proposal ontology
       ↓
CLEANUP
  Kill score-as-truth, orphan Activity, vanity demo, stale copy,
  demote generic_naming, stop overclaiming tests
       ↓
TARGET ARCHITECTURE
  Signature/Instance/Act/Evidence/Outcome/PRVerdict/InstallState
  Webhook + PR comment/check as primary surface
  HistoryEvents → Confidence (no gauge)
       ↓
PRODUCT v1
  GitHub-first · React/TS · Installed→Enforce ·
  Catalog CAT-R · deterministic Correct · Advise-heavy where needed ·
  CF-R outcomes · S-OBJ-1 security lateral
```

### Suggested sequencing (decision-level, not tickets)

1. **Stop the bleeding:** score must not be the merge/product truth; align webhook/comment language to fail-closed.  
2. **Ontology migration:** introduce Signature/Instance/Act alongside Issue/Proposal (strangler).  
3. **PR contract:** Accept/Dismiss/revalidate in GitHub; demote Transforms to secondary.  
4. **Outcomes + History:** replace health_snapshots-as-confidence.  
5. **C8 evidence:** enable honest test/typecheck packaging.  
6. **Confidence Home / History UI** (Phase 3) only after outcomes exist.

---

## Closing

The codebase already contains a **real immune-system kernel** (static detectors + deterministic patches + GitHub deliver). Phase 1 cleanup correctly **deleted pillar UI**. What remains is a **category error**: we still operate a **score-gated proposal inbox** while the constitution defines a **PR-native Signature/Outcome trust system**.

Next step after this audit (when you choose): decide which REFACTOR/BUILD items enter Implementation Plan Phase 2 — still without coding until that plan is explicit.
