# Refract — Implementation Sequencing Plan

**Status:** Execution roadmap (safe migration path).  
**Authority:** Subordinate to [`PRODUCT_BLUEPRINT.md`](./PRODUCT_BLUEPRINT.md), [`FOUNDATION_LOCKS.md`](./FOUNDATION_LOCKS.md), [`TRANSFORMATION_PLAN.md`](./TRANSFORMATION_PLAN.md).  
**Companion:** [`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md) owns phase tickets; this document owns **dependency-safe order**, strangler rules, and first coding milestone breakdown.  
**Scope:** Roadmap only — no product code in this document.

**Ground rule (strangler):** Never delete Issue before Instance replacement exists; never delete Proposal before Correction exists; never remove score-as-truth before PRVerdict/GateEffect replacement exists.

---

## Dependency graph (canonical)

```text
Foundation objects (Signature registry, Act defaults, Posture default Balanced)
        ↓
Detection (Detector → Signature → Instance; stamp signature_id + Act)
        ↓
Correction (Instance → Act → Correction packaging; Proposal strangler)
        ↓
Evidence (grades + C8; honest skip/unknown; no false “tests pass”)
        ↓
PRVerdict (+ GateEffect from Posture + InstallState.Enforced)
        ↓
Accept / Dismiss (PR-native; bot commit; revalidate)
        ↓
Outcome (Avoided / Shipped / Neutral on merge + HistoryEvent)
        ↓
Confidence (computation + cold start; Home UI only after Outcomes exist)
```

**Do not invert.** Accept before Evidence, Verdict before Signature Instances, or Confidence before Outcomes recreates Trust fraud.

---

## Part 1 — P0 dependency analysis (current code)

P0 items from [`TRANSFORMATION_PLAN.md`](./TRANSFORMATION_PLAN.md) Part 5. Analysis reflects the working tree as of this roadmap.

### P0-1 — Kill score-as-truth + vanity surfaces

| Dimension | Detail |
|-----------|--------|
| **Files affected** | `api/_lib/pipelineScan.ts` (`computeScore`, `health_snapshots` insert, `analysis_results.score`); `api/_lib/processWebhookEvent.ts` (threshold vs `quality_gate_score`, `postCommitStatus` `refract/quality-gate`, PR comment health dump, drift-on-snapshots); `api/_lib/drift.ts` + `api/analysis.ts` drift path; `api/_lib/projectSettings.ts` / `quality_gate_score`; `src/lib/sampleDemo.ts`, `api/_lib/sampleSeed.ts`, `api/_lib/sampleSeedData.ts`; `src/pages/project/activity/ActivityPage.tsx`, `src/hooks/useMonitorFeed.ts`; `src/pages/project/transforms/TransformsPage.tsx` (proposal `% confidence`); copy in `src/hooks/useTranslation.ts`, settings Git/quality-gate hints; routes still pointing at Activity/issues vanity |
| **Modules affected** | Pipeline persist · Webhook gate · Drift · Sample seed/demo · Activity/monitor hooks · Transforms display · Project settings |
| **Migration risk** | **Medium.** GitHub consumers may have required `refract/quality-gate` today; changing pass/fail semantics without a replacement signal causes flaky or always-green/always-red merges. Analytics/events still emit `score`. |
| **Backwards compatibility** | Keep writing `score` / `health_snapshots` columns as **legacy telemetry** (nullable or frozen formula) until PRVerdict lands — but **stop using them for status description, product copy, and drift-as-truth**. Do not drop `quality_gate_score` column in P0-1; ignore it for gate decisions once fail-closed / pending semantics land. |
| **Rollback** | Re-enable score comparison in `processWebhookEvent` behind a short-lived flag; restore prior comment template. Vanity UI deletions (Activity) are hard-rollback via git; prefer feature-flag gate copy first if production traffic is live. |

### P0-2 — Signature → Instance → Act on detect/propose path

| Dimension | Detail |
|-----------|--------|
| **Files affected** | `docs/SIGNATURE_CATALOG_V1.md` (source of truth); new runtime map (e.g. `src/core/signatures/*`); `src/workers/detectors/index.ts` + catalog detectors (`apiInComponent`, `effectNoDeps`, …); `src/core/detectorClassification.ts` (exists: ai-specific/generic — **not** Signature IDs yet); `src/core/types.ts` `Issue`; `src/core/adapters/fromLegacyIssue.ts`; `api/_lib/projectIssues.ts` + migration adding `signature_id` / `act` (alongside existing `detector_class`); `src/core/propose/*` / `buildProposal.ts`; `src/hooks/usePipeline.ts` filter defaults |
| **Modules affected** | Detect · Persist issues · Propose · Pipeline UI filters · CLI/MCP issue surfaces if they expose detector names as product vocabulary |
| **Migration risk** | **Medium.** Wrong detector→Signature map mislabels product vocabulary forever in user minds; demoting `genericNaming` changes feed contents; dual-write to `project_issues` must not break upsert/identity (`issueSignature` today is category\|file\|problem). |
| **Backwards compatibility** | Keep `Issue` type and `project_issues` rows. Add columns; do not rename table. Detectors remain internal. Generics stay detected but out of primary path. Non-catalog AI detectors stay Demoted/internal. |
| **Rollback** | Stop reading `signature_id` in UI/gate; fall back to `detectorClass` / category. Leave columns in place (additive). |

### P0-3 — Evidence grades + C8 packaging on Correct

| Dimension | Detail |
|-----------|--------|
| **Files affected** | `src/core/propose/buildProposal.ts` (numeric `confidence` today ≠ Evidence); `src/core/test/index.ts` (tests often skipped); `src/core/execute/*` / typecheck soft paths; pipeline stage flags (`TEST_GENERATION_ENABLED`); Transforms copy claiming readiness; future Correction DTO alongside `project_proposals` |
| **Modules affected** | Propose · Test/validate · Approve readiness · Deliver eligibility |
| **Migration risk** | **Medium–high for product honesty, low for kernel crash.** Fewer “ready” fixes; users may perceive regression. Risk of still saying “tests pass” if skip path not closed. |
| **Backwards compatibility** | Keep `Proposal` rows and `confidence: number` field temporarily; add Evidence structure in parallel (JSONB or sibling columns). Only mark Act=Correct when C8 satisfied; else descend to Advise (catalog descend-only). |
| **Rollback** | Ignore Evidence in readiness checks; restore previous “has patch ⇒ high confidence” heuristic behind flag (not recommended long-term). |

### P0-4 — PRVerdict + GateEffect + Posture default Balanced

| Dimension | Detail |
|-----------|--------|
| **Files affected** | New pure module (e.g. `src/core/verdict/*` or `api/_lib/prVerdict.ts`); `api/_lib/processWebhookEvent.ts` status/comment; `api/_lib/securityConfig.ts` / gate settings; project settings posture field (new); remove score threshold as decision input |
| **Modules affected** | Webhook · Gate publishing · Settings · (later) PR comment renderer |
| **Migration risk** | **Medium.** Balanced posture **Blocks** when corrections ready — stricter than today’s score≥threshold for many repos. Must not Block on security (S-OBJ-1). Engine/infra error must never map to Healthy (V6). |
| **Backwards compatibility** | Until InstallState.Enforced is known, GateEffect may Fail the check but copy must not say “merge blocked” (G7). Keep context name `refract/quality-gate` initially to avoid forcing users to re-add required checks; change description payload first. |
| **Rollback** | Revert verdict function to previous scorePassed boolean; keep Posture column unused. |

### P0-5 — InstallState Installed / Enforced

| Dimension | Detail |
|-----------|--------|
| **Files affected** | GitHub App installation / repo metadata paths; `api/_lib/githubPr.ts`; webhook + onboarding (`src/pages/OnboardingFlow.tsx`); settings Git copy (`SettingsGitPage.tsx`); any “protected” / monitor URL claims |
| **Modules affected** | Auth/install · Gate copy · Onboarding · Project settings |
| **Migration risk** | **Medium.** Mis-detecting Enforced → lying about merge block; under-detecting → weak G7. Permission/API edge cases across org vs user installs. |
| **Backwards compatibility** | Default unknown → **Installed** (fail-safe for copy). Do not invent Enforced without GitHub ruleset/required-check evidence. |
| **Rollback** | Treat all repos as Installed; remove Enforced-specific copy. |

**P0 sequencing among themselves:** P0-1 can start immediately (honesty). P0-2 before P0-3/P0-4 (verdict needs Instances/Acts). P0-3 before claiming Correct-ready in verdict. P0-4 before honest GateEffect. P0-5 can parallelize with P0-4 once check publishing exists, but Enforced copy depends on GateEffect language.

---

## Part 2 — Migration phases

### Phase S0 — Honesty cut (unblocks Trust)

| | |
|--|--|
| **Objective** | Score/drift/proposal-% are no longer product or gate truth; vanity surfaces gone; fail-closed or pending status until verdict exists. |
| **Files likely touched** | `pipelineScan.ts`, `processWebhookEvent.ts`, drift call sites, Activity page + `useMonitorFeed`, Transforms confidence label, sample demo/seed, translation/settings quality-gate copy |
| **New objects** | None required (may introduce internal `GatePublication` pending state) |
| **Old objects kept** | `computeScore` as dead/legacy field writer; `health_snapshots`; `quality_gate_score` column; Issue; Proposal; Transforms UI |
| **Acceptance criteria** | [ ] PR status/comment do not present health score as merge truth. [ ] Drift-on-score is not a product signal. [ ] No user-facing “N% confidence” as Confidence. [ ] Activity vanity path removed or unreachable. [ ] Sample seeds do not teach score-as-product. [ ] Kernel scan + deliver still succeed. |

### Phase S1 — Foundation + Detection ontology

| | |
|--|--|
| **Objective** | Runtime Signature catalog; detect stamps Signature-linked Instances with default Acts (descend-only later). |
| **Files likely touched** | New `src/core/signatures/` (catalog map), detectors, `types.ts`, `projectIssues.ts`, Supabase migration (`signature_id`, `act`), `fromLegacyIssue`, propose input tagging, `detectorClassification` (demote `genericNaming` from active product path) |
| **New objects** | Signature registry (code), Instance fields on issue rows, Act enum |
| **Old objects kept** | Issue type, `project_issues`, Detector names, `detector_class`, Proposal pipeline |
| **Acceptance criteria** | [ ] Catalog v1 (11) map covered by tests. [ ] Persist `signature_id` + `act` on scan. [ ] Generics / demoted not primary. [ ] Existing Transforms still load issues/proposals. |

### Phase S2 — Correction + Evidence (Proposal strangler)

| | |
|--|--|
| **Objective** | Propose path emits Correction-shaped payload + Evidence grades; Correct only when C8 satisfied; no LLM diffs. |
| **Files likely touched** | `src/core/propose/*`, test/typecheck validation, `project_proposals` additive columns / JSON evidence, Transforms readiness gates (read Evidence, still backed by Proposal rows) |
| **New objects** | Correction (strangler over Proposal), Evidence grades |
| **Old objects kept** | `project_proposals`, approve/execute/deliver IDs, Hunk internal diff structure |
| **Acceptance criteria** | [ ] Skipped tests ⇒ `unknown`, never “tests still pass.” [ ] Incomplete analysis ⇒ not Healthy. [ ] Act descends when C8 fails. [ ] Execute/deliver still consume existing proposal IDs. |

### Phase S3 — PRVerdict + GateEffect + InstallState

| | |
|--|--|
| **Objective** | Replace score gate with constitution verdict; default Posture Balanced; Installed vs Enforced honesty. |
| **Files likely touched** | Verdict module, `processWebhookEvent.ts`, posture persistence, GitHub App metadata → InstallState, comment/status copy |
| **New objects** | PRVerdict, GateEffect, Posture, InstallState |
| **Old objects kept** | Check context name `refract/quality-gate` (optional rename later); score columns unused for decisions; Issue/Proposal storage |
| **Acceptance criteria** | [ ] Verdict derived from Instances/Acts + Evidence readiness. [ ] Security never Blocks. [ ] Error ≠ Healthy. [ ] Enforced-only “merge blocked” copy. [ ] Balanced blocks on unaccepted ready Corrections. |

### Phase S4 — PR Accept/Dismiss + revalidate (P1)

| | |
|--|--|
| **Objective** | Primary Accept on PR; bot commit via `githubPr.ts`; full revalidate; draft/fork degradation (P1-G). |
| **Files likely touched** | `api/_lib/githubPr.ts`, `api/pipeline/deliver.ts` / execute, webhook comment actions or Check run UX, `processWebhookEvent` re-entry |
| **New objects** | PR-scoped Dismiss/Override records (HistoryEvent precursors) |
| **Old objects kept** | In-app approve/deliver as secondary; Proposal IDs as strangler keys |
| **Acceptance criteria** | [ ] Accept lands revertible bot commit. [ ] Revalidate refreshes PRVerdict. [ ] No fake Accept on draft/fork/no-permission. [ ] Dashboard not required for default flow. |

### Phase S5 — Outcomes + HistoryEvents

| | |
|--|--|
| **Objective** | Terminal Avoided/Shipped/Neutral on merge; append-only history; stop treating snapshots as Confidence. |
| **Files likely touched** | Merge webhook branch, new Outcome/History tables or columns, stop confidence semantics on `health_snapshots` |
| **New objects** | Outcome, HistoryEvent |
| **Old objects kept** | `health_snapshots` rows (unread / unused for CF-R) until dropped in a later cleanup |
| **Acceptance criteria** | [ ] Merge attributes Outcomes from Accept/Dismiss state. [ ] HistoryEvent append-only. [ ] No Confidence UI claiming snapshot scores. |

### Phase S6 — Demote Transforms + Confidence (after Outcomes)

| | |
|--|--|
| **Objective** | Transforms secondary/thin mirror; Confidence computation (+ optional Home later). |
| **Files likely touched** | Routes/IA copy, Transforms demotion, Confidence module, Phase 3 UI only after data plane exists |
| **New objects** | Confidence read-model |
| **Old objects kept** | Proposal/Issue until explicit cutover migration |
| **Acceptance criteria** | [ ] PR is product center in IA/copy. [ ] Confidence uses Outcomes only. [ ] Cold start N=5 respected. |

---

## Part 3 — Strangler preservation rules

| Forbidden | Required instead |
|-----------|------------------|
| Drop `project_issues` or stop writing Issue-shaped rows before Instance fields are populated and read | Additive `signature_id` / `act` / evidence on same spine |
| Drop `project_proposals` or break approve/execute/deliver IDs before Correction exists | Dual-write Correction fields onto proposal rows or 1:1 link table |
| Remove `computeScore` / snapshot insert **and** leave gate with no PRVerdict | First: stop *consuming* score for gate/copy; then add PRVerdict; only later stop writing score |
| Big-bang rename Transform/Hunk/Proposal in all APIs in one PR | Vocabulary strangler: new fields + copy first; rename later |
| Delete detectors that map to catalog Signatures | Keep Detector forever; map to Signature |

**Survive through S5:** `project_issues`, `project_proposals`, `project_decisions`, `execution_artifacts`, auth/projects, `security_findings` (advisory class).

---

## Part 4 — First coding milestone

### Name

**“Honest gate + Signature Instances on scan”**

Minimum coherent step from audit RED → constitution without full PR Accept.

### Required files (implementation set)

| Area | Paths |
|------|--------|
| Gate honesty | `api/_lib/processWebhookEvent.ts`, `api/_lib/pipelineScan.ts` (stop *using* score for gate/copy; optional pending status) |
| Vanity kill (scoped) | Activity route/page + `useMonitorFeed` if still reachable; Transforms `% confidence` label; sample seed/demo score teaching; quality-gate threshold copy |
| Signature map | New catalog module from `SIGNATURE_CATALOG_V1.md`; wire in detect persist path |
| Persist | `api/_lib/projectIssues.ts`, migration for `signature_id` + `act`, `src/core/types.ts`, adapters |
| Classification | `src/core/detectorClassification.ts` — demote `genericNaming` from active product primary path |
| Tests | Catalog map unit tests; persist field tests; webhook status/comment assertions (no score-as-truth); detector→signature fixtures for 11 active IDs |

### Required models (minimal)

- **Signature** — stable id + default Act (code registry).
- **Instance** — existing issue row + `signature_id` + `act` (+ location already present).
- **Act** — `correct` \| `advise` \| `refuse` (defaults from catalog; no elevate).
- **Gate publication (interim)** — fail-closed or `pending` / non-score description on `refract/quality-gate` until full PRVerdict module (milestone may ship a **thin** PRVerdict: e.g. `pending` \| `needs_judgment` \| `error` from scan completeness + instance presence, even if GateEffect matrix is incomplete).

**Explicitly not required in this milestone:** Correction C8 complete, Accept-on-PR, Outcomes, Confidence, InstallState Enforced detection (copy must still avoid false “protected”).

### Required tests

1. Catalog: each of 11 Signatures maps from expected detector(s); `generic_naming` demoted.
2. Scan persist: issues written with `signature_id` + `act` matching defaults.
3. Webhook/gate: status description and PR comment contain **no** health score / threshold framing; no “merge blocked” without Enforced.
4. Regression: `runPipelineScan` + deliver path still green on existing pipeline tests.
5. Primary feed: generics / demoted not default-visible (extend `usePipeline` / classification tests).

### Success criteria

- [ ] Score removed from status/comment/**product claims** (may still exist as unused DB columns).
- [ ] Detect emits Signature-linked Instances with Acts.
- [ ] Webhook posts fail-closed / PRVerdict-shaped signal (even if Accept-on-PR is absent).
- [ ] Kernel scan/deliver works; Transforms may exist but no longer defines Refract in copy or gate.
- [ ] Strangler intact: Issue + Proposal rows still flow.

---

## Part 5 — Dangerous refactors (do not freelance)

### Can break GitHub flow

- Changing check **context** string away from `refract/quality-gate` without migration (breaks required checks).
- Posting duplicate non-idempotent PR comments every push (noise → uninstall).
- Accept/bot commit without branch permission checks (P1-G) — corrupted PR branches or 403 loops.
- Synchronous webhook work exceeding GitHub delivery timeouts (use existing job processor patterns).
- Mapping security findings into Block GateEffect (violates S-OBJ-1; false merge blocks).
- Requiring Enforced to deliver first value (onboarding cliff).

### Can corrupt history

- Deleting/replacing `health_snapshots` or `analysis_results` in place to “fix” Confidence.
- Re-upserting `project_issues` with new identity keys that orphan `project_decisions` / proposal `issue_id` links.
- Backfilling Outcomes retrospectively with guessed Accept/Dismiss state.
- Non-append updates to future HistoryEvent store.
- Treating score time-series as Outcome/Confidence source.

### Can break existing users

- Hard-removing Transforms approve/deliver before PR Accept works (no path to ship fixes).
- Dropping Proposal/Issue APIs consumed by CLI/MCP (`packages/cli`, `packages/mcp`).
- Flipping Balanced Block on “corrections ready” while every advisory is mis-labeled Correct (merge paralysis).
- Removing sample project seeding without alternative empty-state (onboarding blank).
- Silent change of gate from score-threshold Pass to mostly-Fail without comment hierarchy explaining Corrections ready.
- Renaming routes/deep links (`/issues`, Activity) without redirects while docs/emails still point there.

---

## Part 6 — Recommended execution order (summary)

| Step | Phase | Ships |
|------|-------|-------|
| 1 | **S0** | Honest gate cut + vanity kill |
| 2 | **S1** | Signature Instances on scan ← **first milestone = S0∧S1 (thin verdict)** |
| 3 | **S2** | Correction + Evidence / C8 |
| 4 | **S3** | Full PRVerdict + GateEffect + InstallState |
| 5 | **S4** | Accept/Dismiss + bot commit + revalidate |
| 6 | **S5** | Outcomes + HistoryEvents |
| 7 | **S6** | Demote Transforms; Confidence (± Home later) |

First coding PR series should target **S0 + S1** only, meeting Part 4 success criteria, before any Accept-on-PR or Confidence work.

---

## Related documents

- [`TRANSFORMATION_PLAN.md`](./TRANSFORMATION_PLAN.md) — product dependency map (REMOVE / REFACTOR / BUILD)
- [`PRODUCT_ARCHITECTURE_AUDIT.md`](./PRODUCT_ARCHITECTURE_AUDIT.md) — keep/refactor/remove inventory
- [`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md) — Phase 2+ tickets (follow this sequencing)
- [`CORE_OBJECTS.md`](./CORE_OBJECTS.md) · [`SIGNATURE_CATALOG_V1.md`](./SIGNATURE_CATALOG_V1.md) · [`GATE_POSTURE.md`](./GATE_POSTURE.md) · [`PR_PRODUCT_CONTRACT.md`](./PR_PRODUCT_CONTRACT.md) · [`VALIDATION_CONTRACT.md`](./VALIDATION_CONTRACT.md) · [`CORRECTION_SYSTEM.md`](./CORRECTION_SYSTEM.md)
