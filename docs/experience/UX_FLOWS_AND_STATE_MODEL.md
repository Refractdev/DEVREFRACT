# Refract — UX Flows & State Model

**Status:** Locked — behavioural contract for Refract UX flows and state transitions  
**Authority:** Subordinate to [`PRODUCT_BLUEPRINT.md`](./PRODUCT_BLUEPRINT.md), [`FOUNDATION_LOCKS.md`](./FOUNDATION_LOCKS.md), [`PRODUCT_EXPERIENCE_STRATEGY.md`](./PRODUCT_EXPERIENCE_STRATEGY.md), [`PRODUCT_EXPERIENCE_DEFINITION.md`](./PRODUCT_EXPERIENCE_DEFINITION.md). Aligns with [`PR_PRODUCT_CONTRACT.md`](./PR_PRODUCT_CONTRACT.md), [`GATE_POSTURE.md`](./GATE_POSTURE.md), [`VALIDATION_CONTRACT.md`](./VALIDATION_CONTRACT.md), [`CONFIDENCE_MODEL.md`](./CONFIDENCE_MODEL.md).  
**Purpose:** Define Refract **behaviour** — journeys, states, transitions, decision points, trust boundaries — **before** UI design and implementation.  
**Not:** Screens · React · tickets · dashboards · scores · inboxes · new pillars.

**Official vocabulary:** Signature · Instance · Correction · Evidence · Outcome · Verdict (PRVerdict) · Gate (GateEffect) · Confidence · InstallState · Posture · Act · ImprovementPlan · ChangeSet.

**Product loop (Phase G.2):** Understand → Plan → Prepare → Approve (GitHub) → Validate → Deliver/Rollback → History. Web explains and prepares; GitHub remains the Accept surface. See [`../architecture/PHASE_G2_PRODUCT_LOOP.md`](../architecture/PHASE_G2_PRODUCT_LOOP.md).

**Reference systems (principles extracted, not UI copied):** GitHub PRs/Checks · Dependabot/CodeQL · Vercel deployments · Linear workflows · Sentry issue lifecycle · Supabase calm ops · Stripe status honesty.

---

## 0. Purpose

This document is the **behavioural contract** of Refract.

It defines:

| Concern | What this doc locks |
|---------|---------------------|
| **User journeys** | What a developer experiences from install through Confidence memory |
| **System states** | Named states for PR Verdict, Correction lifecycle, Install/Gate |
| **Transitions** | What moves a state, and what never may |
| **Decision points** | Where humans must act (Accept / Dismiss / Override) |
| **Trust boundaries** | What Refract may claim; what it must refuse to claim |

**Design and engineering may not invent alternate lifecycles.** If a screen or API implies a state or transition not listed here, it is out of contract.

**Extracted platform principles (applied below):**

| Source | Principle adopted |
|--------|-------------------|
| GitHub Checks | One authoritative check; description matches reality; required ≠ installed |
| Dependabot / CodeQL | Remediation is explicit; advisory ≠ auto-fix; human remains accountable |
| Vercel | Pending / ready / error are legible; failure never looks like success |
| Linear | Few states; opinionated transitions; no parallel status cosmologies |
| Sentry | Context and severity of uncertainty; history teaches; no fake “resolved” |
| Supabase | Calm operational copy; mechanism visible when trust is at stake |
| Stripe | Status communication is precise; degraded ≠ healthy |

---

## 1. Core product lifecycle

```text
Installation
    ↓
Repository connection
    ↓
First PR
    ↓
Analysis
    ↓
Verdict
    ↓
Evidence
    ↓
Correction / Advice
    ↓
Accept or Dismiss
    ↓
Revalidation
    ↓
Merge
    ↓
Outcome
    ↓
Confidence history
```

Primary surface for Analysis → Revalidation: **GitHub PR**.  
Web Trust Cockpit owns **Outcome → Confidence history**.  
Account / Installation is **utility**, not the story.

---

### 1.1 Installation

| Dimension | Definition |
|-----------|------------|
| **User goal** | Make Refract able to see and speak on their GitHub repos |
| **System responsibility** | Complete GitHub App install; record InstallState = **Installed** (not Enforced) |
| **Visible state** | Installed — analyzes, comments, publishes check; copy must **not** say “protected” / “merge blocked” |
| **Allowed actions** | Install App; select org/repos; continue to first repo |
| **Forbidden assumptions** | That install equals branch protection; that first value requires web inbox |
| **Success condition** | App can receive PR webhooks and publish check + summary for at least one repo |

---

### 1.2 Repository connection

| Dimension | Definition |
|-----------|------------|
| **User goal** | Attach the repo they care about |
| **System responsibility** | Bind repo to Refract; default **Posture = Balanced**; show InstallState honestly |
| **Visible state** | Repository known; InstallState Installed; optional Enforce CTA |
| **Allowed actions** | Confirm repo; open Posture & installation; Enforce later |
| **Forbidden assumptions** | Detector configuration; multi-pillar setup; “monitoring dashboard” as success |
| **Success condition** | Next PR on that repo can be analyzed |

---

### 1.3 First PR

| Dimension | Definition |
|-----------|------------|
| **User goal** | Get value in the workflow they already use |
| **System responsibility** | Trigger analysis on open/synchronize; publish **one** check + **one** summary (updated in place) |
| **Visible state** | PRVerdict starts as `pending` |
| **Allowed actions** | Wait; open Refract summary on the PR |
| **Forbidden assumptions** | User must visit web app to proceed; draft/fork get fake Accept |
| **Success condition** | Verdict reaches a terminal analysis state (`healthy` \| `corrections_ready` \| `needs_judgment` \| `error`) without score language |

*(Draft / fork / no-commit: degrade per P1-G — analyze; no fake fully-ready Accept.)*

---

### 1.4 Analysis

| Dimension | Definition |
|-----------|------------|
| **User goal** | Know Refract is working — not what the final judgment is yet |
| **System responsibility** | Run detect → Signature/Instance/Act → Correction packaging when C8 allows; fail closed on infra |
| **Visible state** | `pending` (“Analyzing…”) — no partial Healthy, no score |
| **Allowed actions** | None required; optional cancel is not a product promise |
| **Forbidden assumptions** | Partial Instance lists as final Verdict; “tests pass” without running tests |
| **Success condition** | Analysis completes or surfaces `error` — never silent Pass-as-Healthy |

---

### 1.5 Verdict

| Dimension | Definition |
|-----------|------------|
| **User goal** | Answer: am I safe to merge, or what must I decide? |
| **System responsibility** | Emit PRVerdict from Instances/Acts/Evidence completeness + Posture mapping to GateEffect |
| **Visible state** | Apex VerdictLine: `healthy` \| `corrections_ready` \| `needs_judgment` \| `blocked`* \| `error` \| (`pending` while running) |
| **Allowed actions** | Determined by state (see §2, §4) |
| **Forbidden assumptions** | Score thresholds; issue counts as Verdict; `blocked` copy without **Enforced** |
| **Success condition** | User can read merge posture in ≤5 seconds |

\*User-facing “merge blocked” **only if Enforced** (G7). Otherwise prefer Corrections ready / Warn language even if check fails.

**Precedence (locked):** `error` > `blocked` > `corrections_ready` > `needs_judgment` > `healthy` > `pending`.

---

### 1.6 Evidence

| Dimension | Definition |
|-----------|------------|
| **User goal** | Know what Refract actually proved before consenting |
| **System responsibility** | Attach grades per claim: `proven` \| `qualified` \| `unknown` \| `contradicted`; weakest grade wins combined claims |
| **Visible state** | EvidenceRollup by default; expandable EvidenceList |
| **Allowed actions** | Inspect; expand; do not Accept if contradicted / C8 incomplete |
| **Forbidden assumptions** | Unknown ⇒ success; % confidence as Evidence; skipped tests ⇒ “tests still pass” |
| **Success condition** | Every Correct-ready claim is graded; missing evidence is visible as `unknown` |

---

### 1.7 Correction / Advice

| Dimension | Definition |
|-----------|------------|
| **User goal** | See either a shippable Correction or an honest Advise/Refuse |
| **System responsibility** | Act from catalog defaults; descend only; Correct only when C8 + Evidence allow; Advise when not |
| **Visible state** | SignatureItem + Act; CorrectionBlock only when Act=Correct and ready |
| **Allowed actions** | Preview diff; Accept (Correct-ready only); Dismiss; read Advise without Accept CTA |
| **Forbidden assumptions** | Generative Correct; Accept on Advise; elevating Act at runtime |
| **Success condition** | User never confuses Advise with a failed product — Advise is disciplined restraint |

---

### 1.8 Accept or Dismiss

| Dimension | Definition |
|-----------|------------|
| **User goal** | Make an accountable merge-path decision |
| **System responsibility** | Accept → atomic bot commit of eligible Corrections; Dismiss → PR-scoped remove from open set; recompute Verdict |
| **Visible state** | Actions on PR summary/check; then `pending` during apply/revalidate |
| **Allowed actions** | Accept; partial Accept (inclusion set); Dismiss; Override only when allowed (§4) |
| **Forbidden assumptions** | Auto-accept; “applied” after failed commit; dashboard Accept as definition of product |
| **Success condition** | Human consent recorded; system proceeds to revalidation (Accept) or recomputed Verdict (Dismiss) |

---

### 1.9 Revalidation

| Dimension | Definition |
|-----------|------------|
| **User goal** | Trust that the gate reflects HEAD after Accept (or push) |
| **System responsibility** | Full re-analysis after Accept success, push/sync, retry after error, posture change; during run ⇒ `pending`; failure ⇒ `error` |
| **Visible state** | `pending` → new Verdict + GateEffect |
| **Allowed actions** | Wait; retry on error |
| **Forbidden assumptions** | Accept complete without revalidate; Healthy invented after error |
| **Success condition** | Verdict and check match post-commit reality |

---

### 1.10 Merge

| Dimension | Definition |
|-----------|------------|
| **User goal** | Ship with an honest gate |
| **System responsibility** | Observe merge; do not merge the PR as bot; attribute terminal Instance/Correction decisions into Outcomes |
| **Visible state** | GitHub merge; Refract check as last known GateEffect under InstallState |
| **Allowed actions** | Merge per GitHub + Enforced rules |
| **Forbidden assumptions** | Refract force-merge; Override creating Healthy |
| **Success condition** | Merge completes under rules the InstallState promised |

---

### 1.11 Outcome

| Dimension | Definition |
|-----------|------------|
| **User goal** | Later understand what happened to structural debt |
| **System responsibility** | Record Outcome: **Avoided** \| **Shipped** \| **Neutral** (+ HistoryEvent append-only) |
| **Visible state** | Not required on the PR at merge time; appears in Repository History / Confidence inputs |
| **Allowed actions** | None in the moment — memory forms silently |
| **Forbidden assumptions** | Backfilling Outcomes from health scores; guessing Accept/Dismiss |
| **Success condition** | Each relevant Instance reaches a terminal Outcome attribution |

---

### 1.12 Confidence history

| Dimension | Definition |
|-----------|------------|
| **User goal** | Answer whether trust in AI-speed change is improving |
| **System responsibility** | Aggregate Outcomes into Confidence read + Avoided vs Shipped curve after cold start |
| **Visible state** | Web Confidence Home (secondary surface) |
| **Allowed actions** | Read; drill to dominant Signatures; follow Needs attention to GitHub |
| **Forbidden assumptions** | Confidence before cold start; gauges; issue-count KPIs as Confidence |
| **Success condition** | Confidence claims only after cold-start clearance; otherwise ColdStartNotice |

---

## 2. PR experience flows

### 2.1 Healthy PR

**References (behaviour):** GitHub green check that does not spam; Vercel “Ready” without a novel.

| Aspect | Behaviour |
|--------|-----------|
| **What appears** | One calm Verdict line (`healthy`); check Pass; optional minimal affirmation |
| **What disappears** | Instance list; Accept/Dismiss; Evidence expand; CorrectionBlock; “0 issues” celebration; score |
| **Why silence matters** | Strategy law: healthy = quiet. Noise trains uninstall. Trust is proven when Refract does **not** invent work |
| **User expectation** | Merge with conscience; no Refract homework |
| **Forbidden** | Advisories breaking the Healthy one-liner by default; converting empty analysis into Healthy after `error` |

Advisories may exist laterally but **do not** own the Healthy apex (Validation V5b).

---

### 2.2 Correction ready

**References (behaviour):** Dependabot “this PR updates X” remediation clarity; GitHub review consent on the diff; check must be re-run after change.

| Step | Behaviour |
|------|-----------|
| **Detection** | Detectors emit candidates → Signature catalog → Instances with default Act |
| **Signature naming** | User sees product Signature (e.g. Fetch-in-Component), never detector id as headline |
| **Evidence display** | Rollup grades; Correct only if C8 satisfied and no `contradicted` on required claims |
| **Correction preview** | Short what-changes; maintain ≠ author |
| **Diff consent** | Diff is the unit of consent; read-only inspect; inclusion set for partial Accept |
| **Accept** | Explicit human authorization on PR |
| **Bot commit** | One atomic Refract bot commit; message `refract: apply <Signature> correction` + trailer; no force-push |
| **Revalidation** | Full re-analysis → new Verdict; failure ⇒ `error` / `needs_judgment` — never “applied” |

**During apply/revalidate:** Verdict/`pending`; check description pending — Vercel-like honesty.

---

### 2.3 Advisory flow

| Aspect | Behaviour |
|--------|-----------|
| **Why Refract refuses to Correct** | No deterministic safe fix; C8 incomplete; catalog default Advise; descend from Correct; blast/authoring laws |
| **How uncertainty is communicated** | Act=Advise or Refuse; Verdict often `needs_judgment`; Evidence shows `unknown` / `qualified`; **no Accept CTA** on Advise |
| **Why Advise is not failure** | Restraint is the trust product. Fake Correct is failure. Advise is the immune system declining to operate without proof |
| **User actions** | Dismiss (PR-scoped); fix manually; leave open as judgment; do not expect bot commit |
| **Gate** | Per Posture: typically Warn (Balanced/Strict) or Pass/light (Relaxed) — **never** pretend Correct-ready |

---

### 2.4 Error flow

**References (behaviour):** Vercel failed deployment (clear cause, not “Ready”); GitHub check failure that is not a soft pass.

| Error class | Behaviour |
|-------------|-----------|
| **Analysis / infra error** | Verdict `error`; GateEffect Warn (Relaxed/Balanced) or Block+Override (Strict); **never Healthy** |
| **Permission / no commit** | No fake Accept CTA; Advise/diff only (P1-G); honest failure if push denied |
| **Unavailable evidence** | Claims stay `unknown`; Correct packaging withheld; no “fully validated” |
| **Revalidation failure** | `error` or `needs_judgment`; prior Accept must not be narrated as verified success |
| **Stale after new push** | Invalidate stale Corrections; re-enter `pending` |

**Law:** Errors must never become healthy states. Soft greens after crash are contract violations.

---

## 3. State machine

### 3.1 PR analysis / Verdict states

Canonical PRVerdict states (P1-S). User-facing “analyzing” **is** `pending`.

```text
                    ┌──────────────┐
                    │   pending    │
                    └──────┬───────┘
           analysis result │
     ┌─────────┬───────────┼───────────┬────────────┐
     ▼         ▼           ▼           ▼            ▼
 healthy  corrections  needs_judgment  blocked*    error
              _ready
     │         │           │           │            │
     └──── push / Accept path / retry / posture ────┘
                      → pending (re-enter)
```

\* `blocked` = Posture concludes Block. User copy “merge blocked” only if **Enforced**.

| State | Meaning | User expectation | Next transitions |
|-------|---------|------------------|------------------|
| `pending` | Analysis or revalidation running | Wait; no final merge judgment yet | → any terminal below; stay pending |
| `healthy` | V5b satisfied | Quiet merge OK from Refract’s structural view | → `pending` on push/sync/posture/revalidate trigger |
| `corrections_ready` | ≥1 Correct fully ready open | Decide Accept or Dismiss | → `pending` (Accept/revalidate/push); → other terminals after recompute |
| `needs_judgment` | Advise/uncertainty without ready Correct | Human judgment; no Accept-on-Advise | → `pending` on push/retry; → other after Dismiss/recompute |
| `blocked` | Enforcement semantics under Posture | Address Corrections / Override if eligible | → `pending` on action/push; Enforced copy rules apply |
| `error` | Incomplete analysis / infra (V6) | Not Healthy; retry; Override only if Strict+error | → `pending` on retry; never → `healthy` without new successful analysis |

**Forbidden transitions:** `error` → `healthy` without successful completed analysis; any state → Healthy while required Evidence is `unknown`/`contradicted` for that claim set.

---

### 3.2 Correction lifecycle

Per Correction (Eligible Correct-ready unit):

```text
available → accepted → applying → revalidating → verified
                │            │            │
                └────────────┴────────────┴→ failed
```

| State | Meaning | User expectation | Next |
|-------|---------|------------------|------|
| `available` | Packaged, C8 satisfied, awaiting Accept | May Accept / partial-include / Dismiss Instance | → `accepted` or removed via Dismiss (leaves lifecycle) |
| `accepted` | Human authorized this Correction set | Bot commit about to run | → `applying` |
| `applying` | Bot commit in progress | Do not claim verified | → `revalidating` or `failed` |
| `revalidating` | Full re-analysis on new HEAD | Verdict pending | → `verified` or `failed` |
| `verified` | Revalidation completed; Verdict updated from reality | Trust gate refresh | Terminal for this Accept cycle (new push may create new Instances) |
| `failed` | Commit and/or revalidation failed | Not “applied”; may be `error` / `needs_judgment` | Retry path → `pending` analysis; no silent verified |

**Forbidden:** `available` → `verified` skipping Accept; `failed` narrated as success; Accept on non-`available` Advise.

---

### 3.3 Install & Gate states

**InstallState (G7) — what is true about the integration:**

```text
not_installed → installed → enforced
```

| State | Meaning | User expectation | Next |
|-------|---------|------------------|------|
| `not_installed` | No App (or no repo access) | Install to get value | → `installed` |
| `installed` | Analyzes, comments, publishes check | Value without “protected” claims | → `enforced` via native required check / ruleset |
| `enforced` | Refract check **required** on protected branch | “Merge blocked” language allowed when Gate Blocks | May revert if requirement removed → `installed` |

**GateEffect (what the check communicates this run):** `pass` \| `warn` \| `block`  
Derived from PRVerdict + Posture + InstallState (copy rules). Not a fourth product pillar.

| GateEffect | Meaning | Developer sees | Team can trust |
|------------|---------|----------------|----------------|
| `pass` | No structural Correct-ready debt blocking under posture | Green / quiet | Merge OK from Refract structural gate |
| `warn` | Attention without Enforced block copy (or Relaxed/infra policy) | Check may be neutral/fail-soft; summary says Corrections ready / judgment / infra warn | Soft signal — not “protected” |
| `block` | Posture says Block | Fail check; **“merge blocked” only if Enforced** | Only Enforced teams should treat as hard merge guardian |

**Map to user’s “active / warning / blocking” language:**  
- **active** = `installed` or `enforced` with check publishing  
- **warning** = GateEffect `warn`  
- **blocking** = GateEffect `block` (Enforced copy when Enforced)

---

## 4. Human decision model

### 4.1 Accept

| Question | Answer |
|----------|--------|
| **What the user is approving** | This Correction (or inclusion set): deterministic diff for named Signature Instance(s), with stated Evidence |
| **What happens afterwards** | Atomic bot commit → revalidation → new Verdict/GateEffect |
| **Trust guarantees** | Diff was inspectable; Act was Correct-ready; no auto-accept; failure will not be labeled applied; revalidate completes the act |
| **Not approving** | Future AI authorship; global policy; unrelated Advisories; security Block (v1 never) |

**Who:** Collaborators who can act on the PR.

---

### 4.2 Dismiss

| Question | Answer |
|----------|--------|
| **What it means** | “I take responsibility for leaving this Instance out of the open set on **this PR**.” |
| **Scope** | PR-scoped only — not sticky, not FP learning, not exception catalog, not global settings |
| **Effect** | Remove from open set; recompute Verdict; sandbox optional if HEAD unchanged |
| **Not** | Override; Healthy invention; teaching the model |

---

### 4.3 Override

| Question | Answer |
|----------|--------|
| **When allowed** | **Strict + error** only (infra/incomplete analysis Block path) |
| **Why rare** | Override lifts enforcement for *our* failure mode — it must not become casual unblock |
| **Effect** | Separate from Dismiss; does **not** dismiss Instances; does **not** create Healthy |
| **User expectation** | Explicit, serious control — Stripe/Vercel-grade honesty about degraded mode |

---

### 4.4 Decision points that are **not** human gates

Detection, Signature mapping, Act defaulting/descending, Evidence grading, comment/check publish, Outcome recording after merge — **automatic**. Humans are not asked to configure detectors to get first value.

---

## 5. Evidence and uncertainty model

**Grades (locked):**

| Grade | Meaning | Behavioural rule |
|-------|---------|------------------|
| `proven` | Required evidence collected and passed | May support positive claim |
| `qualified` | Weaker path only | Disclose limit; never sell as full proof |
| `unknown` | Evidence not obtained | **No positive claim**; Correct may be withheld |
| `contradicted` | Evidence failed | **Must not** make the positive claim; no Accept packaging |

**Inspired by:** Sentry’s contextual honesty; GitHub advisory “what we know / don’t know” — not by score bars.

**Never:**

- Convert `unknown` into success / Healthy / “tests still pass”  
- Show fake Confidence (% or gauges)  
- Hide missing evidence behind green UI  
- Claim Healthy after engine error  

**Weakest grade wins** for combined sentences.

---

## 6. Gate behaviour

### Installed ≠ Enforced

| | Installed | Enforced |
|--|-----------|----------|
| Analyzes / comments / check | Yes | Yes |
| Required for merge | No | Yes (native GitHub) |
| Copy “merge blocked” | **Forbidden** | Allowed when Gate Blocks |
| First-value onboarding | Default path | Single Enforce CTA later |

### What GitHub sees

- Commit/check status with GateEffect-aligned conclusion  
- Description in **Verdict language**, never health score  
- Context may remain `refract/quality-gate` during migration  

### What developers see

- Summary hierarchy: Verdict → Signature → Correction → Accept → Gate line  
- Enforced-aware Gate line  

### What teams can trust

- **Installed:** Refract will tell the truth on the PR; it may not stop merge  
- **Enforced + Balanced/Strict:** Unaddressed Correct-ready can Block; infra error behaviour per Posture matrix  
- **Security (v1):** Advisory only — never Block for Confidence  

---

## 7. Outcome memory

| Outcome | Meaning |
|---------|---------|
| **Avoided** | Structural debt Instance addressed (e.g. Accept path) before merge — debt not shipped |
| **Shipped** | Relevant debt reached main without Correction Accept (Dismissed or unaddressed per attribution rules) |
| **Neutral** | Terminal state that is neither Avoided nor Shipped credit/blame |

**References (behaviour):** Sentry history as operational memory — patterns over time, not vanity charts.

| Topic | Rule |
|-------|------|
| **How Confidence is earned** | Aggregation of Outcomes after cold start — Avoided vs Shipped narrative |
| **Why no score exists** | Scores invent Certainty; Outcomes record decisions. Score-as-truth is anti-vision |
| **Why history matters** | Trust compounds; Signature dominance becomes shared vocabulary; web cockpit earns its keep |

Outcomes feed Confidence Home **only after** data exists. HistoryEvent is append-only.

---

## 8. Cold start

| Phase | Behaviour |
|-------|-----------|
| **First installation** | InstallState Installed; no Confidence curve |
| **First PR** | Full PR flows; silence if Healthy; no “your Confidence is 82%” |
| **First Outcome** | Recorded on merge attribution; still may be below N |
| **Before enough data (N&lt;5 Outcomes)** | ColdStartNotice on Confidence; **no artificial Confidence**; CTA toward install/Enforce/PRs |

**No fake curve. No health_snapshots as Confidence.**

---

## 9. Failure principles

1. **Unknown is honest.** Missing evidence stays `unknown`.  
2. **Error is not healthy.** `error` never cosplays Pass-as-Healthy.  
3. **Human consent precedes code changes.** Accept before bot commit.  
4. **Revalidation completes acceptance.** Commit without revalidate is incomplete.  
5. **Healthy experiences stay quiet.** Noise is a bug.  
6. **Advise is not product failure.** Fake Correct is.  
7. **Installed is not Enforced.** Copy must match.  
8. **Dismiss is not Override.** Override is not Healthy.  
9. **Failed apply is never “applied.”**  
10. **Stale Corrections die on new push.** Reality wins.

---

## 10. Final UX laws (immutable behavioural contract)

1. The **PR is the default action surface**; the web app does not redefine Accept.  
2. **PRVerdict** is the only apex merge narrative — no parallel score cosmology.  
3. **Evidence grades** bound every trust claim.  
4. **Correct is scarce**; Act may descend, never inflate at runtime.  
5. **Accept → bot commit → revalidate** is atomic in meaning.  
6. **Dismiss** is PR-scoped responsibility, not learning or settings.  
7. **Override** is rare (Strict+error), never a casual unblock.  
8. **GateEffect × InstallState** govern language; G7 is non-negotiable.  
9. **Outcomes** are the only path to **Confidence**.  
10. **Cold start** forbids synthetic Confidence.  
11. **Silence** on Healthy is mandatory product behaviour.  
12. **Errors fail closed** on claims.  
13. **No dashboards, scores, inboxes, or new pillars** may be introduced as behavioural substitutes for this contract.  
14. **Strangler** may keep internal Proposal/Issue storage; it may not redefine user-facing lifecycle nouns.  
15. If behaviour conflicts with this document, **this document wins for UX behaviour** until formally amended with Blueprint/Locks.

---

## Related documents

- [`PRODUCT_EXPERIENCE_STRATEGY.md`](./PRODUCT_EXPERIENCE_STRATEGY.md)  
- [`PRODUCT_EXPERIENCE_DEFINITION.md`](./PRODUCT_EXPERIENCE_DEFINITION.md)  
- [`PR_PRODUCT_CONTRACT.md`](./PR_PRODUCT_CONTRACT.md)  
- [`GATE_POSTURE.md`](./GATE_POSTURE.md)  
- [`VALIDATION_CONTRACT.md`](./VALIDATION_CONTRACT.md)  
- [`CORRECTION_SYSTEM.md`](./CORRECTION_SYSTEM.md)  
- [`CONFIDENCE_MODEL.md`](./CONFIDENCE_MODEL.md)
