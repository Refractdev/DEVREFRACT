# Refract — Implementation Plan

> **Status:** Execution companion to the Product Blueprint  
> **Owner:** Engineering (with Product + Design partners)  
> **Authority:** Translates [`PRODUCT_BLUEPRINT.md`](./PRODUCT_BLUEPRINT.md) into sequenced engineering work. **Does not redefine the product.** If this plan conflicts with the Blueprint, the Blueprint wins. For Phase 2+ *dependency order* (what must land before what), [`TRANSFORMATION_PLAN.md`](./TRANSFORMATION_PLAN.md) wins over this file.  
> **How to use:** Derive tickets from each phase. Update this file as phases land. Do not invent product direction here.

**Ground truth:** current codebase + locked product law in [`FOUNDATION_LOCKS.md`](./FOUNDATION_LOCKS.md) and companion contracts. Destination is fixed by the Blueprint. Migration path is fixed by the Transformation Plan. **Do not invent mechanism behavior that contradicts a Locked row.**

---

## How to read this document

Each phase uses the same template:

| Section | Meaning |
|---------|---------|
| Objective | Why this phase exists |
| Product goals | Outcomes the Blueprint demands |
| UX goals | Experience outcomes (not visual tokens) |
| Frontend / Backend / Infrastructure | Where work lives |
| Files/components likely affected | Starting map — not exhaustive forever |
| Remove / Refactor / Build | Explicit work types |
| Acceptance criteria | Observable “done” |
| Risks | What can go wrong |
| Definition of Done | Merge bar for the phase |

---

## Guiding constraints (all phases)

1. **Do not break the working core.** Pipeline `detect → propose → approve → execute → test → deliver` must keep its tests green (`src/core/__tests__/*`, Vitest suite).
2. **Blueprint Decision Framework on every feature.** Failures do not ship.
3. **Remove before build.** Do not start Phase *N+1* primary surfaces until Phase *N* Definition of Done is met.
4. **One design system.** No second visual language; themes via `data-theme` only.
5. **Trust is sacrificial-proof.** No auto-applied correction without typecheck + sandbox tests + revertibility.
6. **Keep green:** `npm test` and `npm run typecheck` (frontend) at every merge. Treat pre-existing `typecheck:api` baseline separately; do not regress it further.

---

## Workstreams (cross-phase)

| ID | Name | Focus |
|----|------|--------|
| W1 | Product Surface | Navigation, pages, flows |
| W2 | PR Experience | GitHub checks, summary comment, correction commit |
| W3 | Intelligence Engine | Detectors, corrections, confidence model, signatures |
| W4 | Design System | Tokens, theme correctness, unifying surfaces |
| W5 | Foundation / Cleanup | Dead code, settings collapse, terminology |

---

## Current-state snapshot (as of Phase 1 landing)

**Largely complete in Phase 1 (verify before reopening tickets):**

- Dead pages/hooks removed or unreferenced (Landing, issues/*, fixes/*, placeholders, orphaned monitor/govern endpoints as applicable).
- Security retired as a nav pillar; scanner engine retained under `src/security/*`.
- Generic detectors tagged `detectorClass: 'generic' | 'ai-specific'`; Transforms feed defaults to AI-specific.
- Govern UI/API client paths removed; Activity demoted from primary nav.
- Project settings collapsed toward General / Git / Danger; guidelines/alerts/integrations UI removed.
- Transforms-related surfaces ported off inline hex onto design tokens; DeliverModal de-emphasizes commit-direct vs Open PR.
- Onboarding copy simplified (2 real steps; rail metaphor dropped from primary paths).

**Still the destination IA (Blueprint §6) — not fully built:** Confidence Home · Repositories · Repository History · Posture & Installation · Account. Primary value surface remains GitHub PR (Phase 2 — see [`TRANSFORMATION_PLAN.md`](./TRANSFORMATION_PLAN.md)).

**Engine still live:** `src/core/*`, `src/workers/detectors/*`, `api/pipeline/*`, security scanners as engine capability.

---

# PHASE 1 — Foundation and Removal

### Objective

Erase the old product identity so the new one can be built without contradiction. Subtractive phase.

### Product goals

- Navigation no longer presents Security, Govern, or Activity as co-equal product pillars.
- Primary results path surfaces AI-specific debt only by default.
- Settings no longer advertise thresholds, guidelines JSON, or alert catalogs.
- User-facing vocabulary moves toward verdict / correction / confidence / posture (full retirement of legacy nouns may complete in Phase 2 copy pass).

### UX goals

- One visual language on remaining project surfaces (light + dark).
- Less chrome, fewer destinations, honest empty states.
- Open PR visually primary over commit-direct where delivery choices remain.

### Frontend work

- Confirm IA collapse in `routes.ts`, `ProjectSidebar`, `ProjectLayout`, settings layout.
- Confirm Transforms (interim surface) uses design tokens; no inline hex regressions.
- Confirm onboarding matches real steps and Blueprint voice direction.
- Keep `ActivityPage.tsx` only as reference or delete once Repository History replaces it — do not re-nav it.

### Backend work

- Confirm orphaned endpoints stay unreachable; no new Govern/Alerts UI clients.
- Keep alert *dispatch* internals if pipeline still needs them; no settings UI for them.
- Keep `loadSecurityGateForProject` / security engine; findings feed unified issue set, not a pillar page.

### Infrastructure work

- Migrations only if detector tagging / schema fields are not yet applied in all environments (`detector_class` or equivalent).
- No new SaaS config surfaces.

### Files / components likely affected

- `src/lib/routes.ts`, `src/components/shell/ProjectSidebar.tsx`, `src/layouts/ProjectLayout.tsx`
- `src/pages/project/transforms/*`, `src/components/transforms/*`
- `src/pages/OnboardingFlow.tsx`, `src/hooks/usePipeline.ts`
- `src/workers/detectors/index.ts`, `src/core/detectorClassification.ts`, `src/core/adapters/fromLegacyIssue.ts`
- `src/lib/api.ts`, `packages/cli`, `packages/mcp` (remove dead govern commands/tools)
- `supabase/migrations/*` as needed for issue tagging

### Things to remove

- Security page / `useSecurity` as destinations
- Govern bundle UI and dead govern API surfaces
- Guidelines / Alerts / Integrations settings pages; GuidelinesEditor if unused
- Activity as top-level nav
- Commodity detectors from *primary* feed (not necessarily delete source files)
- User-facing “rail” / mismatched onboarding steppers

### Things to refactor

- Detector registration → explicit AI-specific vs generic groups + tagging
- Legacy redirects in `routes.ts` → point historical URLs at surviving destinations
- Transforms copy: proposal/hunk → transform/edit (types may remain until Phase 2 rename)

### Things to build

- Minimal: classification field + default filter only. **No new product surfaces in Phase 1.**

### Acceptance criteria

- [ ] Nav matches interim reduced IA (Transforms + Settings essentials; no Security/Govern/Activity pillars).
- [ ] Default Transforms feed is AI-specific-only.
- [ ] One design system on core surfaces; light + dark smoke check.
- [ ] `npm test` green; frontend `typecheck` green.
- [ ] Grep shows no live imports of deleted Security/Govern settings surfaces.
- [ ] A new hire can state what Refract does in one sentence after seeing the app.

### Risks

| Risk | Mitigation |
|------|------------|
| Perceived feature loss | Frame as focus; engine intact; history data retained for Phase 3 |
| Attachment to removed work | Blueprint §7 is the permanent record |
| Half-deleted routes | Redirect maps + grep for dead exports |

### Definition of Done

Phase 1 is Done when acceptance criteria are checked, Blueprint Non-Negotiables are not violated by remaining UI, and Phase 2 can start without resurrecting removed pillars.

**Status note:** Treat Phase 1 as *landed pending final checklist sign-off* against the working tree; reopen only for regressions.

**What NOT to do:** build Confidence Home, PR checks, posture selector UI, or signature naming in this phase.

---

# PHASE 2 — PR-First Experience

> **Ordering authority:** Execute Phase 2 work in the P0 → P1 sequence in [`TRANSFORMATION_PLAN.md`](./TRANSFORMATION_PLAN.md). Do not jump to Accept-on-PR or Confidence before score-as-truth is dead and Signature→Instance→Act + Evidence/C8 exist. First coherent milestone: **“Honest gate + Signature Instances on scan.”**

### Objective

Make the GitHub pull request the core product: PRVerdict + Correction + GateEffect, with InstallState honesty and install → first PR value — while strangling Issue/Proposal without destroying detect/propose/execute/deliver.

### Product goals

- Score/drift/proposal-% are no longer product or gate truth (Transformation Plan Part 3 kill list).
- Detect emits Signature-linked Instances with Acts (CAT-R); Correct only when C8 Evidence is satisfied.
- Install-to-first-value without leaving GitHub; Installed ≠ Enforced (G7).
- Single status check + single summary comment (updated in place) from PRVerdict, not health score.
- Corrections apply as revertible bot commits on the PR branch; full revalidate (P1-R).
- Outcomes (Avoided/Shipped/Neutral) recorded on merge — data plane for Confidence, not yet Home UI.
- Official voice: blame the AI; silence on healthy PRs.

### UX goals

- PR information hierarchy matches Blueprint §3 Layer 2 / PR Product Contract.
- Healthy PR = one green line.
- Onboarding: Install on GitHub → repos → first real PR value; no config theater.
- Web Transforms demoted to interim secondary; must not define Refract or be the place to “find issues.”

### Frontend work

- Rebuild `OnboardingFlow.tsx` around GitHub App install (not session-OAuth-as-primary).
- Kill vanity/orphan surfaces per Transformation Plan (Activity, score demos, false “protected” copy).
- Demote Transforms copy/IA; thin mirror of PR objects only — no new dashboard product.
- Account / billing essentials only; no Confidence Home in this phase.

### Backend work

- Stop writing score as truth into statuses/snapshots/drift; fail-closed gate semantics.
- Signature catalog map at detect; stamp `signature_id` / Act; Proposal strangler → Correction + Evidence.
- PRVerdict + GateEffect(Posture default Balanced, Enforced); InstallState model.
- PR webhook path: opened/synchronized → scoped engine run → constitution comment/status.
- Correction Accept/Dismiss/Override on PR → commit via `api/_lib/githubPr.ts` / deliver → re-check.
- Draft/fork/no-commit degradation (P1-G); no fake Accept.
- Outcomes + HistoryEvents on merge; do not treat `health_snapshots` as Confidence.
- Evidence grades: never “tests still pass” on skip; incomplete analysis → V6 semantics.

### Infrastructure work

- GitHub App credentials, permissions, webhook reliability; Enforced detection for gate copy.
- Rate limits / idempotency for comment updates and checks.
- Observability for false-positive / correction-failure rates (internal; not vanity UI).

### Files / components likely affected

- `api/webhooks/github*`, `@octokit/auth-app` usage, `api/_lib/githubPr.ts`, `api/_lib/processWebhookEvent.ts`
- `api/pipeline/deliver.ts`, `api/_lib/pipelineScan.ts`, `src/core/test/*`, `src/core/execute/snapshot.ts`
- Detectors + propose path; `src/core/detectorClassification.ts` / Signature catalog mapping
- `src/pages/OnboardingFlow.tsx`, auth/install flows; Transforms surfaces (demote only)
- Copy surfaces for PR templates (see `COPY_GUIDELINES.md`)

### Things to remove

- Health score as merge/product truth; drift-on-score; proposal `% confidence` as Confidence
- Orphan Activity / vanity MetricCards / score-centric sample seeds
- Session-OAuth-as-primary onboarding narrative
- Any path that requires visiting the web app to accept a correction for the default flow
- Fake progress / decorative scan theater in PR-adjacent UI
- Active product status of `genericNaming` (Demote per CAT-R)

### Things to refactor

- Detector → Issue → Detector → Signature → Instance (strangler on `project_issues`)
- Proposal → Correction + Evidence (C8); Act classification descend-only
- Deliver path → first-class Accept correction on PR branch
- Gate status → GateEffect(PRVerdict, Posture, Enforced)
- Interim “proposal” / “transform” / “hunk” product nouns → gradual rename (avoid big-bang if risky)

### Things to build

- Signature registry mapping (code or table) from `SIGNATURE_CATALOG_V1.md`
- PRVerdict + GateEffect + InstallState / Posture persistence
- Constitution PR comment + status publisher
- Accept / Dismiss / Override + bot commit + revalidate loop
- Outcomes + HistoryEvents on merge
- Draft/fork/no-commit degradation paths
- Advisory-only marking for non-Correct Acts (incl. S-OBJ-1 security class)

### Acceptance criteria

- [ ] Score removed from status/comment/product claims; gate is fail-closed / PRVerdict-shaped.
- [ ] Detect emits Signature-linked Instances with Acts; primary path is catalog Signatures.
- [ ] Correct packaging attaches Evidence grades; no false “tests pass” on skip.
- [ ] Install → first PR value without required context switch out of GitHub for default Accept.
- [ ] Healthy PRs produce single-line silent output.
- [ ] Accepting a correction lands a revertible bot commit and full revalidate.
- [ ] Outcomes recorded on merge (even if Confidence Home is not built).
- [ ] Transforms no longer positioned as the product center.
- [ ] Copy passes `COPY_GUIDELINES.md` (AI attribution, no developer blame); G7 honesty on Enforced.

### Risks

| Risk | Mitigation |
|------|------------|
| Wrong confident correction destroys trust | C8 Evidence; conservative Correct; easy Dismiss/revert; highest scrutiny on Accept path |
| Jumping to PR UI before ontology | Follow Transformation Plan P0 before P1 |
| GitHub platform dependency | Accept for launch; keep engine host-agnostic internally |
| Comment noise / check flakiness | One comment; idempotent updates; clear pending states |
| Mapping bugs (detector → Signature) | CAT-R table + tests; demote non-catalog |

### Definition of Done

A developer can install Refract, open or sync a PR, see a constitution PRVerdict (not a score), accept a Correction, and merge with GateEffect honest about Enforced — without configuring detectors or visiting a findings inbox. Kernel scan/deliver still works under the strangler. Outcomes exist for Phase 3.

**What NOT to build:** Confidence Home / charts before Outcomes; generative LLM Correct; Security/Govern/Activity pillars; exception catalogs / numeric thresholds UI; line-by-line review walls.

---

# PHASE 3 — Category Creation (Trust Cockpit)

> **Prerequisite:** Transformation Plan P1 item 8 (Outcomes + HistoryEvents) must exist. Do not build Confidence Home or Repo History UI against health_snapshots or finding counts. See Transformation Plan P2 items 10–13.

### Objective

Build the Confidence Home and accumulated intelligence competitors cannot copy.

### Product goals

- Answer *“Can I trust AI writing my code, and is that trust improving?”* in seconds.
- Confidence curve (debt avoided vs. shipped) replaces count metrics as the headline.
- Named AI signatures become shared vocabulary.
- Weekly (lead) / monthly (manager) summaries *pull* people to the cockpit.

### UX goals

- Editorial Confidence Home per `DESIGN_PRINCIPLES.md` (one question, no vanity metrics).
- Repositories list: name · state · trend only.
- Repository History: memory, not live KPI widgets.
- Posture & Installation: single posture control + repo install management.

### Frontend work

- Implement target IA from Blueprint §6; retire interim Transforms-as-home if still present.
- Confidence Home: summary sentence, curve, signatures, needs-attention (links to GitHub PRs).
- Repositories + Repository History pages.
- Posture & Installation settings surface (replace scattered project settings).

### Backend work

- Confidence model from PR outcomes + retained history/snapshots.
- Signature aggregation and stable naming taxonomy.
- Summary delivery (email/Slack) with deep links to cockpit — not attachment dumps.
- Optional MCP forward edge remains optional and non-blocking.

### Infrastructure work

- Aggregation jobs / cron for confidence and signatures.
- Data retention suitable for trends without turning into a metrics warehouse product.
- Channel credentials for summaries (fail soft).

### Files / components likely affected

- New: Confidence home, Repositories, Repository History, Posture pages under `src/pages/`
- `src/layouts/*`, `src/components/shell/*`, `src/lib/routes.ts`
- History/snapshot readers (`src/core/monitor/*` or successors)
- Aggregation APIs under `api/`
- `packages/mcp` (optional power-user path only)

### Things to remove

- Interim Transforms-as-primary destination (or demote to power-user)
- Any remaining KPI strips, severity charts, card grids
- Leftover Activity page if History supersedes it

### Things to refactor

- Nav model from project-centric “tools” to trust-centric IA
- Stored issue/correction outcomes → inputs for confidence formula
- Billing/plan copy to match posture + repos (not six pillars)

### Things to build

- Confidence computation + API
- Signature naming + aggregation
- Confidence Home UI
- Repositories + History UI
- Posture selector UI
- Weekly/monthly summary pipeline

### Acceptance criteria

- [ ] Tech lead answers “is our AI debt improving?” in ~5 seconds on home.
- [ ] Headline is confidence/trend — not issue count.
- [ ] Signatures are named, countable, and actionable (link to history/PRs).
- [ ] Needs-attention items deep-link to GitHub.
- [ ] No vanity charts without a decision (see Design Principles).
- [ ] Decision Framework written for every new surface.

### Risks

| Risk | Mitigation |
|------|------------|
| Re-inflating with vanity metrics | Non-Negotiables + Design Principles review |
| Chasing enterprise too early | Defer RBAC/SSO/Govern |
| Uncomparable confidence across repo sizes | Normalize formula; document openly |

### Definition of Done

The web app is a Trust Cockpit that answers the trust question with unique AI intelligence; the PR remains the action surface; competitors cannot replicate the signature/confidence narrative without our outcome data.

**What NOT to build:** generic dashboards; six-product platform; premature governance suite.

---

## Sequencing

| Phase | Primary tracks | Net effect |
|-------|----------------|------------|
| 1 — Foundation & Removal | W5, W3 (focus), W1 (collapse), W4 (unify) | Old identity gone; smaller coherent product |
| 2 — PR-First | W2, W3 (safety), W1 (onboarding) | PR is the product; value in-flow |
| 3 — Category | W3 (confidence + signatures), W1 (cockpit) | Trust Cockpit; defensible category |

**Enforced order:** Phase 2 does not start until Phase 1 DoD. Within Phase 2, follow [`TRANSFORMATION_PLAN.md`](./TRANSFORMATION_PLAN.md) P0 → P1 (honest gate + ontology before Accept-on-PR). Phase 3 does not start Confidence Home until Phase 2 produces Outcomes (Avoided/Shipped/Neutral) the confidence model needs.

---

## Open questions (resolve with short decision records)

Append decisions below; do not block Phase 1 removals on them.

### Phase 1

- Exact retained history schema for future confidence curve.
- Billing/plan mapping after Govern removal.

### Phase 2

- GitHub App permission scope (minimum viable).
- Correction-commit authorship / attribution model.
- Block vs. warn defaults per posture.

### Phase 3

- Confidence formula normalization across repo sizes.
- Signature taxonomy and naming rules.
- Summary cadence and default channels.

---

## Decision log

| Date | Phase | Decision | Owner |
|------|-------|----------|-------|
| — | — | *(append here)* | — |

---

*End of Implementation Plan. Destination fixed by `PRODUCT_BLUEPRINT.md`. Voice: `COPY_GUIDELINES.md`. UX thinking: `DESIGN_PRINCIPLES.md`.*
