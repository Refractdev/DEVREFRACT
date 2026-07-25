# Refract — Product Experience Definition

**Status:** Locked for UX planning  
**Source:** [`PRODUCT_EXPERIENCE_STRATEGY.md`](./PRODUCT_EXPERIENCE_STRATEGY.md) (Product Experience Strategy & UX Vision)  
**Purpose:** Define IA, navigation, surfaces, interactions, components and visual language before UI design and implementation.

**Authority:** Subordinate to [`PRODUCT_BLUEPRINT.md`](./PRODUCT_BLUEPRINT.md) and [`FOUNDATION_LOCKS.md`](./FOUNDATION_LOCKS.md). Implements the experience direction set by [`PRODUCT_EXPERIENCE_STRATEGY.md`](./PRODUCT_EXPERIENCE_STRATEGY.md). Does not redefine product law. Does not contain implementation tickets, React components, or visual mock specifications beyond product-level visual language.

**Official vocabulary:** Signature · Instance · Correction · Evidence · Outcome · Verdict (PRVerdict) · Gate (GateEffect) · Confidence.

---

## 0. Hard product decisions (locked)

| Decision | Choice |
|----------|--------|
| Ecosystem | **GitHub App + Web App** are paired first-class UIs (one product, two surfaces) |
| Action UI | **GitHub PR** (Check + comment) — default **Accept / Dismiss** lives here |
| Product UI (Web) | **Trust / memory cockpit** — Login → install → Confidence → Repos → Account; craft bar Linear/Vercel |
| Not a demotion | Web is **not** “secondary / optional chrome”; shell ≠ shipped UI |
| Account / install / posture | Part of Web product UI — utility tone, still designed |
| Deprecated as identity | Transforms inbox, health score, multi-pillar dashboard |
| Object users manipulate | **Instance → Correction → Accept/Dismiss** |
| Object users never manage | Detector lists, proposal queues as “home”, KPI strips |
| Density | **PR: surgical. Web home: editorial. Diff: dense.** |
| Navigation depth | **≤3 destinations** that define the mental model |
| Screen inventory | [`WEB_APP_SCREEN_INVENTORY.md`](./WEB_APP_SCREEN_INVENTORY.md) — **incomplete until Product/Design closes every row** |

---

# 1. Information Architecture

## 1.1 Mental model → IA map

```text
Ecosystem
├── GitHub App (action UI)
│   └── Pull Request
│       ├── DevRefract Check       → GateEffect (pass / warn / fail) + state
│       └── DevRefract Summary     → PRVerdict hierarchy
│           ├── Healthy (minimal)
│           └── Attention
│               ├── Signature Instance(s)
│               ├── Act (Correct | Advise | Refuse)
│               ├── Correction + Evidence (when Correct)
│               └── Accept | Dismiss | Override
│
└── Web App (product UI — trust over time + entry)
    ├── Auth (Login / signup / session)   → Supabase email/password — shipped
    ├── Install / bind                     → first attach — still OPEN/Partial
    ├── Confidence (Overview)              → “Can I trust AI-speed change here?”
    ├── Repositories                       → which repos, state, trend
    │   └── Repository
    │       ├── Overview (thin mirror of live verdict posture)
    │       ├── History                    → Outcomes + HistoryEvents
    │       └── Posture & install          → Balanced default, Enforce CTA
    ├── Account
    │   ├── Profile
    │   ├── Billing
    │   └── Integrations (MCP/API) ← demoted, not peer nav
    └── [Strangler only] Review            → optional power mirror of open Corrections
                                             (not in primary nav once PR Accept ships)
```

## 1.2 Destinations that exist

| ID | Name | One question | Primary object |
|----|------|--------------|----------------|
| **PR-SUM** | PR Summary | What is the merge decision? | PRVerdict |
| **PR-CHK** | PR Check | What is the gate effect? | GateEffect |
| **AUTH-*** | Login / signup / session | Who am I; can I enter? | User session (Supabase) |
| **INST-*** | Install / bind | How do I attach repos? | Installation |
| **HOME** | Confidence | Is trust in AI-speed change improving? | Outcomes / Confidence read |
| **REPOS** | Repositories | Which repos need attention? | Repository + state |
| **REPO** | Repository | What is this repo’s immune story? | HistoryEvent + live InstallState |
| **POSTURE** | Posture & installation | How strict / is it Enforced? | Posture, InstallState |
| **ACCOUNT** | Account | Identity, plan, keys | User |

Full Web rows + status: [`WEB_APP_SCREEN_INVENTORY.md`](./WEB_APP_SCREEN_INVENTORY.md).

## 1.3 Destinations that do **not** exist

- Activity / Monitor / Drift feed  
- Issues / Fixes / Queue / Security pillar  
- Transforms as a product noun or top-level home  
- Org-wide Govern analytics  
- Detector settings catalogs  
- “Usage dashboard” as a peer to Confidence  

**Billing** lives under Account, not as equal nav to Confidence.

## 1.4 Object model in the IA (user-facing)

| Object | Where it lives |
|--------|----------------|
| Signature | Named in PR summary + Confidence “dominant patterns” |
| Instance | Line items under PR attention; History rows |
| Correction | Expandable under Instance when Act=Correct |
| Evidence | Nested under Correction — progressive |
| PRVerdict | Apex of PR summary |
| Outcome | History + Confidence curve input |
| Repository | Repos list + repo shell |

**Issue / Proposal / Transform / Hunk** are not IA nouns.

## 1.5 Hierarchy rules

1. **GitHub outranks Web for Accept/Dismiss action** — not for product importance. Both UIs are first-class.  
2. **Confidence outranks Repositories** for “why DevRefract exists” inside Web.  
3. **Repository History outranks live inbox** inside a repo.  
4. **Posture is settings-adjacent**, not a fourth product pillar.  
5. Any **Review mirror** is an escape hatch, never co-equal with Confidence.  
6. **Auth / Install are entry product**, not afterthoughts — must be in the closed screen inventory.

---

# 2. Navigation Model

## 2.1 Two-layer navigation (by design)

### Layer A — GitHub (no Refract chrome)

User is already in PR. Navigation is GitHub’s. Refract **inserts** one check + one summary. No Refract sidebar. No “open app to continue” as default CTA.

**Primary CTA on PR:** Accept / Dismiss (in-comment or check action).  
**Web links:** “View Confidence” / “Repository” — quiet, but Web itself is a full product surface (not optional product).

### Layer B — Web app

```text
┌─────────────────────────────────────────────┐
│  Refract                    [⌘K]  [avatar]  │
├──────────┬──────────────────────────────────┤
│ Confidence│                                 │
│ Repos     │         Surface                 │
│           │                                 │
│ ───────   │                                 │
│ Account ▾ │  (Profile · Billing · Keys)     │
└──────────┴──────────────────────────────────┘
```

**Three visible primary items max:** Confidence · Repositories · (Account as utility).

**Not in primary rail:** Integrations, Help, Review, Billing (Billing under Account).

## 2.2 Navigation behaviour

| Behaviour | Decision |
|-----------|----------|
| Default landing (returning user) | **Confidence** if ≥ cold-start Outcomes; else **Repositories** with “install / first PR” emphasis |
| After onboarding | Deep-link to **first repo’s live state** or GitHub install confirmation — **not** an empty Transforms inbox |
| Repo entry | Opens **Repository** (Overview + History tabs), not a proposal queue |
| Cross-link from PR | Lands on Repository History filtered to that PR’s Outcome when available |
| ⌘K | Jump: Confidence, Repos, specific repo, Posture, Account, Billing — **not** fake “search codebase” |
| Back | Browser back; Account has “Back to app” → Confidence |
| Breadcrumbs | **Repo surfaces only:** `Repos / {name}` — nowhere else |

## 2.3 Project switching

- From Repos list (primary).  
- ⌘K repo jump.  
- **No** persistent multi-repo switcher chrome inside Confidence (keeps home editorial).  
- Inside Repository: repo name is identity; switch via Repos or ⌘K.

## 2.4 Strangler navigation (temporary)

Until PR Accept is live, a single **Review** item may appear **under the repo**, labeled explicitly as interim (“Review corrections in-app — moving to PR”). It must **not** appear in the global rail. Removal is a milestone, not a maybe.

---

# 3. Core Surfaces

## 3.1 Surface A — PR Summary (canonical)

**Job:** Merge decision in ≤5 seconds.

### Structure (fixed hierarchy — never rearrange)

1. **Verdict line** — one sentence state (`Healthy` · `Corrections ready` · `Needs judgment` · `Pending` · `Error`).  
2. **Attribution** — AI-structural framing (“This change introduces…” / Signature name).  
3. **Instances** — list of Signature · location · Act.  
4. **Correction block** (only if Correct + C8) — short what-changes + link/diff affordance + Evidence summary (one line grades).  
5. **Actions** — Accept · Dismiss · (Override if Strict+error).  
6. **Gate line** — Pass/Warn/Fail language gated by Enforced.

### States

| State | Surface behaviour |
|-------|-------------------|
| `healthy` | Single affirmative line. No Instance list. No CTA. |
| `pending` | “Analyzing…” — no fake partial verdict. |
| `corrections_ready` | Instances + Accept primary. |
| `needs_judgment` | Advise-forward; no Accept on Advise. |
| `blocked` | Same as corrections_ready urgency **only if Enforced**; else “Corrections ready”. |
| `error` | Honest failure + retry; never Healthy. |

### Anti-patterns on this surface

Score, issue counts, “View in Refract /issues”, confidence %, multi-paragraph essays, second Refract comment.

## 3.2 Surface B — PR Check

**Job:** Machine-readable gate; mirrors verdict without duplicating the essay.

- Context name can remain `refract/quality-gate` during migration; **description** is verdict language, not `Score 72/100`.  
- Detail URL → same summary / thin confirm-diff if needed.

## 3.3 Surface C — Confidence (web home)

**Job:** Answer *“Can I trust AI writing my code, and is that improving?”*

### Composition (editorial, not dashboard)

1. **Lead sentence** — human Confidence read (template-driven from Outcomes).  
2. **Curve** — debt **Avoided vs Shipped** only (one chart, one job).  
3. **Dominant Signatures** — 3–5 names with counts of Avoided/Shipped — not severity pies.  
4. **Needs attention** — repos or open PR verdicts requiring human — sparse list.  

**Cold start (N&lt;5 Outcomes):** Explicit empty Confidence — “Not enough merge outcomes yet” + CTA to install/Enforce/open PR. **No fake curve.**

**Forbidden on Home:** open issue KPIs, scan counts, MCP usage, billing upsell as hero, proposal inbox.

## 3.4 Surface D — Repositories

**Job:** Which repos are under control?

Each row: **Name · InstallState · Verdict trend (word or spark from Outcomes) · Needs attention?**  

Sort: attention first, not “most open issues.”

Empty: Connect GitHub / install app — forward, not “monitoring health.”

## 3.5 Surface E — Repository

**Tabs (exactly two + utility):**

| Tab | Question |
|-----|----------|
| **Overview** | Live InstallState, Posture, current open PR verdicts (links out to GitHub). Thin. |
| **History** | Append-only Outcomes / HistoryEvents — memory, not live KPIs. |

**Utility (not a tab):** Posture & installation — single posture control + Enforce CTA + honesty copy.

**No third tab** for “Inbox/Transforms.” Strangler Review is a tertiary link in Overview footer if required.

## 3.6 Surface F — Account

Profile, Billing/Usage, Integrations (MCP/API), Danger.  
Visual weight: **utility settings**, not product marketing.

## 3.7 Surface G — Onboarding

Two beats only: **Install GitHub App → pick repo / confirm**.  
Sample path allowed as secondary.  
Exit: first PR instruction or repo Overview with InstallState — **not** a demo proposal queue as the definition of success.

---

# 4. Interaction Patterns

## 4.1 Pattern: Verdict-first

Every attention surface opens on **state**, then evidence. Never metrics-first.

## 4.2 Pattern: Accept

1. User sees Correction (diff available).  
2. Optional thin confirm.  
3. Accept → pending → bot commit → revalidate → new verdict.  
4. Failure → `error` / `needs_judgment` — copy never says “applied.”

**Partial Accept:** select Instance/Correction spans — not “hunk product.” Language: “Include in Accept” / file chips.

**Accept-all:** Only when system marks a non-overlapping safe set; otherwise hidden.

## 4.3 Pattern: Dismiss

One action, PR-scoped, recomputes verdict. No “teach the model,” no global ignore list UI.

## 4.4 Pattern: Progressive Evidence

Default: one-line Evidence rollup (`3 proven · 1 unknown`).  
Expand: per-claim grades.  
Never lead with a 0–100 score.

## 4.5 Pattern: Diff inspection

Side-by-side or unified — **read-only**. Consent is Accept, not inline edit.  
Synced scroll retained. Density allowed.

## 4.6 Pattern: Silence

Healthy PR: no Instance UI, no “0 issues” celebration spam.  
Healthy Confidence period: calm sentence, not fireworks.

## 4.7 Pattern: Command

⌘K for navigation jumps.  
On PR: GitHub-native actions dominate; no competing Refract command palette inside comment HTML.

## 4.8 Pattern: Keyboard (web Review strangler / History)

If a list of Instances exists: **j/k** move, **Enter** open, **a** Accept (only when Correct-ready), **d** Dismiss.  
Hints once, not permanent chrome noise.

## 4.9 Pattern: System states

| State | Interaction |
|-------|-------------|
| Loading | Skeleton or single pending line — no staged “theater” progress that implies apply |
| Empty Confidence | Explanation + next action |
| Error | Cause + Retry; no green |
| Success (Accept) | Understated confirmation in PR + updated check |

## 4.10 Pattern: Confirmation

- **Accept:** allowed thin confirm when multi-file.  
- **Dismiss:** no modal by default.  
- **Danger (delete repo/account):** hard confirm.  
- **Reject/Dismiss is not “Reject proposal”** vocabulary.

## 4.11 Anti-patterns (banned)

- Accept All → “Applying changes” progress theater  
- Dual Scan + Rescan as peer controls  
- Global pipeline stepper Propose→Accept→Execute→Deliver as user IA  
- Confidence % badges  
- Hover-only critical information  

---

# 5. Component System (product components — not React API)

Named for design/engineering parity. These are **Refract’s components**, not generic Card/Table.

### 5.1 Decision components

| Component | Role |
|-----------|------|
| **VerdictLine** | Single-state apex string + optional GateEffect clause |
| **SignatureItem** | Name + Act chip + location |
| **CorrectionBlock** | What changes + open diff + Accept |
| **EvidenceRollup** | Grade counts; expands to EvidenceList |
| **EvidenceList** | Claim · grade · note |
| **GateLine** | Pass/Warn/Fail with Enforced-aware wording |
| **AcceptControl** | Primary; disabled unless Correct-ready |
| **DismissControl** | Secondary quiet |
| **OverrideControl** | Rare; Strict+error only |

### 5.2 Trust / memory components

| Component | Role |
|-----------|------|
| **ConfidenceLead** | Editorial sentence |
| **OutcomesCurve** | Avoided vs Shipped only |
| **SignatureDominance** | Named patterns list |
| **AttentionList** | Sparse needs-human rows |
| **HistoryEventRow** | Append-only event (analysis, accept, dismiss, merge, outcome) |
| **ColdStartNotice** | Blocks fake Confidence |

### 5.3 Repo / install components

| Component | Role |
|-----------|------|
| **RepoRow** | Name · InstallState · attention |
| **InstallStateBadge** | Installed / Enforced only (no “Protected” lie) |
| **PostureControl** | Three values, Balanced default — **one control** |
| **EnforceCTA** | Single path to required check |

### 5.4 Diff components

| Component | Role |
|-----------|------|
| **DiffPane** | Before/after or unified |
| **InclusionChip** | File/span in/out of Accept set |

### 5.5 Shell components

| Component | Role |
|-----------|------|
| **AppRail** | Confidence · Repos · Account |
| **RepoHeader** | Name · branch · InstallState · link to open PRs on GitHub |
| **CommandJump** | ⌘K navigation |
| **UtilityMenu** | Theme, sign out, docs |

### 5.6 Explicitly **not** in the system

MetricCard · Severity pie · HealthTrend as product · PipelineStepper · Proposal inbox row · “% confidence” chip · ComingSoon as product surface filler · dual-icon emoji action bars as primary pattern.

### 5.7 Primitives underneath (implementation may reuse)

Button (primary/secondary/ghost/danger) · Input · Dialog · Toast · Skeleton · Badge (status only) · Text styles from type ramp.

**Rule:** Product meaning is expressed with **Decision/Trust components** first; primitives only compose them.

---

# 6. Visual Language

## 6.1 Character

**Calm instrument. Dark-first. Border-defined. Colour only for state.**  
Closer to Vercel deploy clarity + Linear hierarchy than to analytics SaaS.

Not: purple AI glow, cream editorial brochure, newspaper density, playful illustration home.

## 6.2 Structure

| Rule | Decision |
|------|----------|
| Layout | Full-bleed app chrome; **Confidence is editorial column** (readable measure), not a widget grid |
| Cards | **Default: no cards.** Cards only when they bound an action (Accept block, Enforce CTA) |
| Hero | Web Confidence: brand mark quiet; **lead sentence is the hero** — not a chart |
| PR | GitHub-native typography; Refract summary uses short paragraphs + monospace paths |
| Tables | Repos as rows, not card grids |

## 6.3 Typography

| Role | Use |
|------|-----|
| Lead / verdict | Medium weight, calm, slightly tracked — **sentence case** |
| Signature names | Title-style product names (`Fetch-in-Component`) |
| Paths / SHAs | Mono |
| Meta | Smaller muted — never competes with VerdictLine |
| UI chrome | 13px-class working size (existing token spirit) |

**No** display marketing type on Confidence Home that overpowers the trust sentence.

## 6.4 Colour semantics (strict)

| Colour | Means |
|--------|-------|
| Success green | Healthy / Avoided / proven (sparingly) |
| Warning amber | Needs judgment / Warn / pending work |
| Error red | Error / Enforced block / contradicted |
| Info blue | Links, focus ring — not “AI brand” |
| Neutrals | Everything else |

**Banned as meaning:** multi-color severity rainbows, score gradients, decorative timeline rainbows.

## 6.5 Space & density

| Surface | Density |
|---------|---------|
| Confidence Home | Spacious — one idea per band |
| Repos | Medium — scannable rows |
| History | Medium-dense list |
| Diff | Dense allowed |
| PR comment | Tight but ordered — GitHub comment constraints |

## 6.6 Motion

Only three product motions:

1. Verdict update after revalidate  
2. Accept → pending → resolved  
3. Outcomes curve settling on Home  

No scan theater, no fake progress for approve-only.

## 6.7 Iconography

Single system (line icons).  
**No emoji as primary actions.**  
Act chips are text labels: Correct / Advise / Refuse — not traffic-light toys.

## 6.8 Elevation

Borders > shadows. Shadows for menus/dialogs only.  
Diff uses subtle semantic washes (add/remove) — already aligned; keep restrained.

## 6.9 Light mode

Supported, secondary. Same hierarchy; never a different product.

## 6.10 Responsive

| Context | Behaviour |
|---------|-----------|
| PR | GitHub mobile — summary must degrade to stacked Verdict → actions |
| Confidence | Single column; curve full width; no multi-widget mash |
| Repos | Rows collapse meta; name + attention remain |
| Diff | Stack panes vertically on narrow — don’t ship unbroken 280+flex crush as “design” |

---

# 7. End-to-end experience (how it fits)

1. **Install** → Repository shows **Installed**.  
2. **Open PR** → Pending → Verdict.  
3. **Corrections ready** → Accept on PR → bot commit → revalidate.  
4. **Merge** → Outcome.  
5. **Return to web** → Confidence sentence moves; Signature dominance updates.  
6. **Enforce** when ready → Gate language may say blocked.  

The Transforms inbox is not in this story. If it appears during strangler, it is labeled as temporary and visually demoted (utility, not home).

---

# 8. Design QA gate (for every future screen)

A screen ships only if:

1. It has **one question**.  
2. It uses **IA nouns** from this doc.  
3. It does not pull gravity off the **PR** for default Accept.  
4. It introduces **zero** vanity metrics.  
5. It can be drawn with **Decision/Trust components** above — not MetricCards.  
6. Healthy paths stay **quiet**.  

---

## Summary of the actual Refract experience

**Refract is experienced first as a precise PR guardian, then as a quiet Confidence cockpit.**  
Navigation is tiny. Objects are Signature / Instance / Correction / Outcome. Interactions are Accept / Dismiss / revalidate. Components speak Verdict and Evidence. The visual language is calm, dark-first, anti-dashboard.

That is the product to design — not a prettier Transforms queue.

---

## Related documents

- [`PRODUCT_EXPERIENCE_STRATEGY.md`](./PRODUCT_EXPERIENCE_STRATEGY.md) — source of philosophy and identity  
- [`PRODUCT_BLUEPRINT.md`](./PRODUCT_BLUEPRINT.md)  
- [`DESIGN_PRINCIPLES.md`](./DESIGN_PRINCIPLES.md)  
- [`PR_PRODUCT_CONTRACT.md`](./PR_PRODUCT_CONTRACT.md)  
- [`CORE_OBJECTS.md`](./CORE_OBJECTS.md)  
- [`TRANSFORMATION_PLAN.md`](./TRANSFORMATION_PLAN.md) · [`IMPLEMENTATION_SEQUENCING.md`](./IMPLEMENTATION_SEQUENCING.md)
