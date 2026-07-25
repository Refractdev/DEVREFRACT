# Refract — Product Interface Architecture Proposal

**Status:** Locked for UX / pre-Figma planning  
**Audience:** Product Design, Product, Engineering leadership  
**Mode:** Design document — not implementation, not tickets, not a redesign of today’s Transforms UI  

**Sources of truth (locked):**  
[`PRODUCT_EXPERIENCE_STRATEGY.md`](./PRODUCT_EXPERIENCE_STRATEGY.md) · [`PRODUCT_EXPERIENCE_DEFINITION.md`](./PRODUCT_EXPERIENCE_DEFINITION.md) · [`UX_FLOWS_AND_STATE_MODEL.md`](./UX_FLOWS_AND_STATE_MODEL.md) · PR / Gate / Validation / Confidence contracts  

**Thesis carried forward:** Refract is the **merge-time immune system for AI-generated code**. The interface exists to make **Verdict → Evidence → Accept/Dismiss → Outcome → Confidence** legible — not to host a findings dashboard.

**Lexicon rule:** Locked **product concepts** (Signature, Instance, Correction, Evidence, Outcome, Verdict, Confidence, Gate, Posture, Act, …) remain unchanged in contracts and architecture. **User-facing copy** follows the approved UI vocabulary in § Naming principles and throughout this document. Internal IDs (EXP-*, GateEffect, PRVerdict, component PascalCase, etc.) must not leak into UI labels.

---

## 0. Design mandate

This architecture answers one question:

> What interfaces must exist so Refract’s behavioural contract can be experienced without becoming a chatbot, a linter inbox, or an analytics product?

**Assumptions rejected:**
- That “the app” is a project workspace with a proposal queue  
- That value requires opening Refract to Accept  
- That trust is communicated with scores, KPIs, or AI personality  

**Assumptions accepted:**
- GitHub already owns review chrome; Refract **inserts** judgment  
- The web app builds **long-term trust** (Outcomes → Confidence narrative) — memory and merge-check settings, not the factory floor  
- Healthy = **almost no UI**  

---

## 1. Product surface architecture

### 1.1 Experience map (what exists)

```text
┌─────────────────────────────────────────────────────────────┐
│  SURFACE 0 — GitHub native (owned by GitHub)                │
│  Pull request · Checks · Diff · Merge box                   │
└───────────────────────────┬─────────────────────────────────┘
                            │ Refract inserts
            ┌───────────────┴───────────────┐
            ▼                               ▼
┌───────────────────────┐     ┌───────────────────────────────┐
│  PR Check             │     │  PR comment (Verdict surface) │
│  Machine-readable     │     │  Human decision surface       │
│  check / GateEffect   │     │  (primary for humans)         │
│  (primary for CI)     │     │                               │
└───────────────────────┘     └───────────────┬───────────────┘
                                              │ optional quiet link
                                              ▼
┌─────────────────────────────────────────────────────────────┐
│  SURFACE 1 — Web app (trust over time)                      │
│                                                             │
│  Overview          ← Outcomes / Confidence narrative        │
│  Repositories                                               │
│  Repository        ← Overview · History · Merge checks      │
│  Account           ← Profile · Billing · Integrations       │
│  Install flow                                               │
│  [Interim] Corrections — temporary in-app mirror only       │
└─────────────────────────────────────────────────────────────┘
```

*Internal architecture IDs (EXP-A…H) may be used in design/engineering discussion; they are not user-facing names.*

### 1.2 Responsibility of each experience

| Internal ID | User-facing experience | Responsibility | Not responsible for |
|-------------|------------------------|----------------|---------------------|
| **EXP-A** | **PR Check** | Machine-readable check conclusion (GateEffect); pending honesty; Enforced semantics for CI | Essays, Signature catalogs, Accept UX detail |
| **EXP-B** | **PR comment** (Verdict surface) | Human merge decision in ≤5s; Signature / Correction / Evidence / Accept | Confidence charts, billing, detector config |
| **EXP-C** | **Overview** (web home) | Long-term trust narrative from Outcomes (Confidence model) | Live Accept, scan controls, vanity KPIs |
| **EXP-D** | **Repositories** | Which repos need attention / install state | Inbox of Instances |
| **EXP-E** | **Repository** | Install state, open PR verdicts (links), History, Merge checks utility | Becoming a second PR product |
| **EXP-F** | **Account** | Identity, plan, keys | Product story |
| **EXP-G** | **Install flow** | Install → repo bound → path to first PR | Demo proposal theater as “success” |
| **EXP-H** | **Corrections** (interim) | Temporary Correct preview if PR Accept not live | Primary nav identity |

### 1.3 What should never exist

- Multi-pillar nav (Security / Govern / Activity / Insights as peers)  
- Health score / quality threshold surfaces  
- Proposal/Transform inbox as home  
- Confidence % badges / score-shaped chrome  
- Chat assistant surface  
- Detector settings catalogs  
- Org analytics suites  
- “Usage” as co-equal product destination with Overview  
- Dual Scan/Rescan as product identity  
- Pipeline stepper Propose→Execute→Deliver as user IA  
- Strategy metaphors in chrome (“Trust Cockpit”, “guardian”)  

### 1.4 Movement between contexts

| From | To | How | Default? |
|------|-----|-----|----------|
| GitHub PR | — | Stay; Accept/Dismiss in place | **Yes — primary loop** |
| PR comment | Overview / Repository | Quiet text link | Optional |
| Overview | Repository / GitHub PR | **Needs attention** → repo or PR URL | When needs human |
| Repositories | Repository | Row select | Yes |
| Repository Overview | GitHub open PRs | External links | For action |
| Repository | **Merge checks** (utility) | In-repo utility, not global pillar | When changing Strictness |
| Anywhere web | Overview | App nav / back from Account | Returning user home* |
| Install flow | Repository Overview or “open a PR” instruction | Exit | First-run |

\*Home = **Overview** if cold-start Outcomes cleared; else **Repositories** with install/first-PR emphasis.

**Law:** Crossing to web must never be required to complete Accept.

### 1.5 Approved web navigation labels

| Slot | User-facing label |
|------|-------------------|
| Primary home | **Overview** |
| Repo list | **Repositories** |
| Utility menu | **Account** |
| Repo tabs | **Overview** · **History** |
| Posture / Enforce surface | **Merge checks** (or **Strictness**) — not “Posture” as chrome |
| ⌘K | **Jump to…** |
| Interim mirror | **Corrections** (explicitly interim) |

---

## 2. Interface inventory

### PR Check

| | |
|--|--|
| **User question** | What does CI / merge protection think Refract says? |
| **Must be visible** | Check conclusion aligned with GateEffect (`pass` / `warn` / `block`); pending vs terminal; short Verdict-aligned description |
| **Must stay hidden** | Score; Instance lists; Evidence essays; Signature catalog; words GateEffect / PRVerdict |
| **Primary action** | None (machine); optional details → PR comment |
| **Secondary** | Retries via GitHub re-run if applicable |
| **Success** | Description matches reality; Enforced teams can rely on required check |
| **Empty** | N/A — check always has a state once published |
| **Error** | Fail/pending with **Error** language — never green Healthy |
| **Loading** | **Analyzing…** — no fake partial pass |

---

### PR comment (Verdict surface)

| | |
|--|--|
| **User question** | Am I safe to merge? If not, what Signature, and what do I Accept or Dismiss? |
| **Must be visible (attention)** | Verdict sentence; check-aware gate line (Enforced-aware); Signature + location (+ Act as **Correct** / **Advisory**); **Correction** when Correct-ready; **Evidence**; **Accept** / **Dismiss** |
| **Must stay hidden** | Detector names as headlines; confidence %; issue counts; “View inbox”; “Instance” as a row label; second Refract comment; pipeline stage jargon; component names |
| **Primary action** | **Accept** (when Correct-ready) or merge quietly (**Healthy**) |
| **Secondary** | **Dismiss**; **Override** (Strict + error only); expand Evidence; open Diff; quiet web links |
| **Success — Healthy** | Single calm line; no list; no CTA |
| **Success — after Accept** | Analyzing… → updated Verdict; understated confirmation; never “applied” on failure |
| **Empty** | Healthy is the empty-of-work state — by design |
| **Error** | **Error** apex; retry; Override only if allowed; never Healthy |
| **Loading** | **Analyzing…**; hierarchy frozen; no speculative Accept |

**Fixed hierarchy (never rearrange):**  
Verdict → Attribution / Signature → items → Correction + Evidence → Actions → check / gate line  

**Approved PR state language:** **Healthy** · **Corrections ready** · **Needs judgment** · **Error** · **Analyzing…**  
(Internal state ids such as `corrections_ready`, `pending`, `needs_judgment` remain in contracts — UI shows the phrases above.)

---

### Overview (web home — Confidence narrative)

| | |
|--|--|
| **User question** | Can I trust AI-speed change here — and is that improving? |
| **Must be visible** | Lead sentence (Confidence / Outcomes read); chart **Avoided vs shipped**; **Common patterns** / **Top signatures**; **Needs attention** (sparse); empty state when N&lt;5 Outcomes |
| **Must stay hidden** | Title “Confidence Home”; open-issue KPIs; scan counts; MCP usage; billing hero; proposal inbox; fake curve; PascalCase component names |
| **Primary action** | Read / understand trend; follow attention to GitHub |
| **Secondary** | Jump to repository; **Require check** if Installed-only pain |
| **Success** | Editorial clarity; one chart one job |
| **Empty / cold start** | **Not enough merge history yet**; CTA to PR path — no synthetic Confidence |
| **Error** | Honest inability to load Outcomes — not a green empty chart |
| **Loading** | Skeleton for lead + curve — no staged “AI thinking” theater |

*Concept **Confidence** stays locked (Outcomes-based). Nav and page chrome use **Overview**, not “Confidence” as a score-shaped place name.*

---

### Repositories

| | |
|--|--|
| **User question** | Which repos are under control / need attention? |
| **Must be visible** | Name; **Installed** / **Enforced**; attention signal; trend from Outcomes (word — not score) |
| **Must stay hidden** | Open-issue sort gravity; health deltas; monitoring copy |
| **Primary action** | Open Repository |
| **Secondary** | Add / install repo |
| **Success** | Attention-first ordering |
| **Empty** | Install/connect — forward to first PR, not “monitor health” |
| **Error** | Load failure with retry |
| **Loading** | Row skeletons |

---

### Repository

**Overview**

| | |
|--|--|
| **User question** | What is this repo’s live merge-check posture? |
| **Visible** | Installed / Enforced; Strictness summary; open PR verdict links to GitHub |
| **Hidden** | Full Instance inbox; scan theater; “Posture” as page brand |
| **Primary** | Follow PR needing judgment on GitHub |
| **Secondary** | Open **Merge checks**; interim **Corrections** link if required |
| **States** | Empty open PRs = calm; honest install state |

**History**

| | |
|--|--|
| **User question** | What did we Avoid / Ship over time? |
| **Visible** | Append-only events; Outcome labels **Avoided** · **Shipped** · **Neutral**; Signature names |
| **Hidden** | Live KPIs; editable “fix history” |
| **Primary** | Scan memory |
| **Empty** | No Outcomes yet — point to first merges |
| **Error/Loading** | Standard honesty |

**Merge checks** (utility — locked concept **Posture** + InstallState / Enforce)

| | |
|--|--|
| **User question** | How strict? Is the check required? |
| **Visible** | **Relaxed / Balanced / Strict**; **Require check**; Installed ≠ Enforced copy |
| **Hidden** | Exception catalogs; per-detector thresholds; title “Posture” |
| **Primary** | Change Strictness / Require check |
| **Confirmation** | Soft for Strictness; clear for Require check implications |

---

### Account

| | |
|--|--|
| **User question** | Who am I / what’s my plan / where are keys? |
| **Visible** | Profile; Billing (usage inside); Integrations demoted; Danger zone |
| **Hidden** | Product marketing heroes; Overview widgets |
| **Primary** | Save profile / manage billing |
| **Tone** | Utility settings — not the product |

---

### Install flow

| | |
|--|--|
| **User question** | How do I get first merge-time value? |
| **Visible** | Install GitHub App → bind repo; secondary sample allowed |
| **Hidden** | Detector tours; multi-step pillar setup; “Onboarding” as a brand |
| **Primary** | Install + confirm |
| **Success** | Path to first PR / Repository Overview with Installed — not demo inbox as identity |
| **Error** | OAuth/permission failures — precise, recoverable |

---

### Corrections (interim only)

| | |
|--|--|
| **User question** | Can I inspect a Correction before PR Accept exists? |
| **Visible** | Explicit interim labeling; Diff; Accept only if still needed as bridge |
| **Hidden** | Global rail placement; “Transforms”; “Review” as product noun |
| **Primary** | Temporary; removal is a milestone |
| **Anti-goal** | Must not re-center product gravity |

---

## 3. Information hierarchy

### 3.1 Attention tiers

| Tier | Content | Rule |
|------|---------|------|
| **T0 — Apex** | Verdict / check conclusion | Always first when merge is in play |
| **T1 — Decision** | Signature · Correct/Advisory · Accept/Dismiss | Only when not Healthy |
| **T2 — Consent detail** | Diff · Evidence (rollup → list) | On demand or when Accept is offered |
| **T3 — Trust memory** | Outcomes · Overview lead · History | Web secondary surface |
| **T4 — Utility** | Merge checks · Account · Integrations | Never compete with T0–T1 |

### 3.2 Progressive disclosure

| Default | Reveal on intent |
|---------|------------------|
| Evidence one-line rollup | Full evidence list |
| Signature name + short why | Longer rationale / location detail |
| Correction “what changes” | Full diff |
| Check / gate line | Installed vs Enforced explanation |
| Overview lead + curve | Per-Signature Outcome drill |

### 3.3 What disappears when Healthy

- Instance lists (and any “Instance” labeling)  
- Accept / Dismiss  
- Evidence / Correction blocks  
- Attention noise  
- “0 issues” / celebration spam  
- Any score or count theater  

**Healthy UI budget:** one Verdict line + passing check. Everything else is a bug.

### 3.4 Density map

| Context | Density |
|---------|---------|
| PR judgment chrome | Calm, spaced sentences |
| Diff | Dense allowed |
| Overview | Editorial / spacious — one idea per band |
| Repositories / History lists | Medium, scannable |
| Account | Standard settings density |

---

## 4. Interaction architecture

### 4.1 Where humans decide

| Moment | Interaction | Confirm? |
|--------|-------------|----------|
| **Accept** | Explicit CTA on PR (optional thin confirm if multi-file) | Thin confirm allowed; not theater |
| **Dismiss** | Quiet secondary | No modal by default |
| **Override** | Rare, Strict + error | Must feel serious |
| **Strictness change** | Merge checks control | Soft |
| **Require check** | CTA | Clear implication |
| **Danger** | Delete account/repo | Hard confirm |

### 4.2 Where automation is allowed

Detect · Signature map · Act default/descend · Evidence grade · publish check/comment · Outcome on merge · Confidence aggregation (after cold start) · bot commit **only after Accept** · revalidate after Accept/push (user-visible as **Analyzing…** / **Updating check…**).

### 4.3 Where confirmation is required vs forbidden

| Required | Forbidden as fake consent |
|----------|---------------------------|
| Accept before code lands | Auto-accept |
| Danger deletes | “Applying changes” for mere approve |
| Require check understanding | Accept on Advisory |

### 4.4 How trust is preserved in interaction

1. Diff is unit of consent  
2. Failed apply ≠ “applied”  
3. Revalidation completes Accept (behaviour); UI says Analyzing… / Updating check…  
4. Pending is visible during apply/revalidate  
5. Unknown/error never paint as Healthy  
6. Keyboard power (j/k, a, d) on lists without permanent chrome noise  
7. ⌘K = **Jump to…**, never fake codebase search  

### 4.5 Decision flow (canonical)

```text
See Verdict
  ├─ Healthy → silence → merge
  ├─ Analyzing… → wait
  ├─ Error → retry / Override?
  ├─ Needs judgment → read Advisory → Dismiss or manual fix
  └─ Corrections ready → inspect Diff/Evidence → Accept | Dismiss
         Accept → Applying → Analyzing… → new Verdict
```

---

## 5. Component philosophy

Not a generic Button/Card kit. **Product concepts as architecture components** — names below are **internal**. User-facing copy uses § approved vocabulary.

### 5.1 Decision components (internal IDs)

| Internal component | User-facing role |
|--------------------|------------------|
| VerdictLine | Apex Verdict sentence |
| GateLine | Check status sentence (Enforced-aware) |
| SignatureItem | Signature + Correct/Advisory + location (no “Instance” label) |
| CorrectionBlock | Correction section + path to Diff + Accept |
| EvidenceRollup / EvidenceList | **Evidence** without scores |
| AcceptControl | **Accept** |
| DismissControl | **Dismiss** |
| OverrideControl | **Override** |
| InclusionChip | File/path include chips |

### 5.2 Trust / memory components (internal IDs)

| Internal component | User-facing role |
|--------------------|------------------|
| ConfidenceLead | Lead sentence on Overview |
| OutcomesCurve | **Avoided vs shipped** chart |
| SignatureDominance | **Common patterns** / **Top signatures** |
| AttentionList | **Needs attention** |
| HistoryEventRow | History line |
| ColdStartNotice | **Not enough merge history yet** |
| InstallStateBadge | **Installed** / **Enforced** |

### 5.3 Shell / system (internal IDs)

| Internal component | User-facing role |
|--------------------|------------------|
| AppRail | **Overview** · **Repositories** · **Account** |
| RepoHeader | Repo identity + install badge + GitHub links |
| CommandJump | **Jump to…** |
| DiffPane | Diff |
| PostureControl / EnforceCTA | Strictness control · **Require check** |

### 5.4 Explicitly not product UI

MetricCard · PipelineStepper · ProposalRow · Confidence%Chip · HealthTrend · SeverityPie · ComingSoon filler · Emoji primary actions · “Trust Cockpit” · “Confidence Home” as chrome  

### 5.5 Recurring interaction patterns

| Pattern | Use |
|---------|-----|
| Verdict-first | Every attention surface |
| Silence-on-healthy | PR + check |
| Rollup→expand | Evidence |
| Externalize action | Web links out to GitHub for Accept when PR-native |
| Interim labeling | Corrections (interim) only |

---

## 6. Visual direction

### 6.1 Personality

**Precise instrument. Calm. Dark-first. Border-defined. Colour only for state.**  
Guardian seriousness in behaviour — not playful AI, not enterprise grey sludge, not purple glow SaaS. Do not put “guardian” in the UI.

### 6.2 Density

Judgment chrome breathes; code is dense; Overview is editorial; lists are medium.

### 6.3 Typography

| Role | Approach |
|------|----------|
| Verdict / Overview lead | Sentence case, medium weight — **the hero is the sentence** |
| Signature names | Product titles (`Fetch-in-Component`) |
| Paths / SHAs | Mono |
| Meta | Smaller muted — never fights Verdict |
| PR comment | Respect GitHub; short paragraphs |

No marketing display type that overpowers trust language on Overview.

### 6.4 Layout philosophy

- **PR:** Stacked hierarchy inside one comment — not a mini-app  
- **Overview:** Single editorial column; one band = one idea; **default no cards**  
- **Repositories:** Rows, not card grids  
- **Cards only** when they bound an action (Accept block, Require check)  
- Full-bleed web chrome; no dashboard widget mash  

### 6.5 Motion philosophy

Only three product motions:

1. Verdict update after revalidate  
2. Accept → pending → resolved  
3. Avoided vs shipped curve settling  

Banned: scan theater, “AI typing,” fake apply progress for approve-only.

### 6.6 How it differs from typical AI SaaS

| Typical AI SaaS | Refract |
|-----------------|---------|
| Chat as center | PR check + comment as center |
| Confidence scores | Evidence grades + Outcomes |
| Busy dashboards | Silence when Healthy |
| Purple/glow “magic” | Neutral instrument + semantic colour only |
| Feature pillars | Tiny IA (Overview · Repositories · Account) |
| Auto-apply bravado | Scarce Correction + human Accept |

---

## 7. Competitive inspiration analysis

### GitHub PRs & Checks

| Learn | Avoid |
|-------|-------|
| Diff as consent culture; one check authority; required ≠ installed | Comment spam; wall of annotations as product; score-like “quality” narratives |

**Refract apply:** One comment, one check, Accept in-flow, Installed ≠ Enforced honesty.

### Linear

| Learn | Avoid |
|-------|-------|
| Few states; ruthless hierarchy; keyboard without clutter | Issue-tracker identity; status cosmologies that multiply |

**Refract apply:** Tiny nav; lists with optional j/k; no six-product shell.

### Vercel Deployments

| Learn | Avoid |
|-------|-------|
| Pending/Ready/Error legibility; failure never looks Ready | Treating every event as a celebration page |

**Refract apply:** Analyzing… / Healthy silence / Error fail-closed.

### Stripe (status & ops)

| Learn | Avoid |
|-------|-------|
| Precise degraded-mode language; trust through accuracy | Over-alerting; status pages as vanity |

**Refract apply:** Installed≠Enforced copy; Override rarity; never soft-green after crash.

### Supabase Dashboard

| Learn | Avoid |
|-------|-------|
| Calm infra; mechanism visible when trust matters | Dense multi-product home as default story |

**Refract apply:** Evidence transparency; Merge checks calm; Overview editorial not ops maze.

### Sentry

| Learn | Avoid |
|-------|-------|
| Uncertainty with context; history as learning; no fake resolved | Issue inbox as forever home; volume metrics as success |

**Refract apply:** Evidence grades; Outcome memory; Advisory ≠ failure; Needs attention sparse.

### Dependabot / CodeQL

| Learn | Avoid |
|-------|-------|
| Remediation explicit; advisory ≠ auto-fix | Noise; security theater as identity |

**Refract apply:** Corrections ready vs Advisory; security advisory-only in v1.

---

## 8. Anti-patterns (identity destroyers)

| Anti-pattern | Why it destroys Refract |
|--------------|-------------------------|
| Web inbox as default Accept home | Contradicts PR-as-product |
| Health score / % confidence UI | False Confidence; Validation fraud |
| Chatbot “fix my PR” surface | Wrong object of consent; unverifiable |
| Healthy PR with Instance spam | Breaks silence law; trains uninstall |
| “Applying changes” for approve-only | Trust theater |
| MetricCard home / severity pies | Analytics impostor |
| Multi-pillar IA return | Platform mush |
| Fake Confidence before cold start | Strategy violation |
| “Protected” when only Installed | G7 lie |
| Accept on Advisory / auto-accept | Consent death |
| Generative Correct as default UI path | Blast + authorship |
| Emoji-primary action language | Undercuts instrument personality |
| Search that isn’t search | Affordance fraud |
| Interim Corrections in global rail | Gravity leak |
| Leaking EXP IDs / GateEffect / AttentionList into UI | Internal language breaks trust |

---

## 9. Pre-Figma checklist

Before any frame:

1. Which experience is this (PR Check, PR comment, Overview, Repositories, …)?  
2. Which **user question** does it answer — only one?  
3. Does Healthy stay **silent**?  
4. Does Accept remain on the **PR** for the default path?  
5. Does copy use **approved UI vocabulary** while preserving locked concepts?  
6. Does it introduce a banned anti-pattern?  
7. Are internal component/EXP names kept out of the pixels?  

If any answer fails, do not draw it.

---

## 10. Summary for leadership

**Interface architecture in one paragraph:**

Refract’s interface is a **surgical insertion into GitHub pull requests** (Check + comment) for merge decisions, plus a **quiet web app** (Overview, Repositories, Repository History, Merge checks, Account) for Outcomes memory and install honesty. Humans decide via Accept / Dismiss / Override; automation detects and packages; Evidence bounds claims; Healthy is near-invisible. Nothing else is the product.

---

## Naming principles

1. **GitHub owns merge/action vocabulary.** Prefer Check, pull request, required status, diff — Refract inserts judgment; it does not reinvent CI nouns.  
2. **Refract owns trust vocabulary.** Signature, Correction, Evidence, Outcome, Verdict, Accept — scarce, precise, earned.  
3. **Internal concepts do not automatically become UI labels.** Instance, Act, GateEffect, PRVerdict, InstallState, Posture (as a page title), EXP IDs, and PascalCase components stay in docs/code. UI shows sentences, Signature names, Correct/Advisory, Installed/Enforced, Strictness controls.  
4. **Avoid score-shaped language in chrome.** No Confidence % , health scores, or “Confidence” as a nav metric. Confidence remains the Outcomes-based *model*; Overview is the *place*.  
5. **Prefer clear sentences over status jargon.** “Corrections ready”, “Needs judgment”, “Analyzing…”, “Updating check…”, “Not enough merge history yet” — not enum dumps or cockpit metaphors.

### Approved UI vocabulary (summary)

| Area | Use |
|------|-----|
| Navigation | **Overview** · **Repositories** · **Account** |
| Repository tabs | **Overview** · **History** |
| PR states | **Healthy** · **Corrections ready** · **Needs judgment** · **Error** · **Analyzing…** |
| Actions | **Accept** · **Dismiss** · **Override** |
| Proof | **Evidence** |
| Change unit | **Correction** |
| Patterns | **Common patterns** / **Top signatures** |
| Settings surface | **Merge checks** or **Strictness** (concept Posture unchanged) |
| ⌘K | **Jump to…** |
| Attention | **Needs attention** |
| Outcomes | **Avoided** · **Shipped** · **Neutral** |
| Install | **Installed** · **Enforced** · **Require check** |

### Remains internal (examples)

Trust Cockpit · Confidence Home · EXP-* · GateEffect · PRVerdict · InstallState · AttentionList · OutcomesCurve · SignatureDominance · *Control/*Line/*Block component IDs · “Instance” as a visible row label · “Posture” as chrome title · “Revalidation” as chrome (behaviour stays)

---

## Related locked docs

- [`PRODUCT_EXPERIENCE_STRATEGY.md`](./PRODUCT_EXPERIENCE_STRATEGY.md)  
- [`PRODUCT_EXPERIENCE_DEFINITION.md`](./PRODUCT_EXPERIENCE_DEFINITION.md)  
- [`UX_FLOWS_AND_STATE_MODEL.md`](./UX_FLOWS_AND_STATE_MODEL.md)  
- [`PR_PRODUCT_CONTRACT.md`](./PR_PRODUCT_CONTRACT.md) · [`GATE_POSTURE.md`](./GATE_POSTURE.md) · [`VALIDATION_CONTRACT.md`](./VALIDATION_CONTRACT.md) · [`CONFIDENCE_MODEL.md`](./CONFIDENCE_MODEL.md) · [`CORE_OBJECTS.md`](./CORE_OBJECTS.md)
