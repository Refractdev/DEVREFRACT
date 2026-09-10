# Refract — Vision & Market (working memory)

> **Status:** Working memory from a founder reasoning session · **NOT product law**
> **Date:** 2026-09-10 · **Branch:** `claude/refract-usability-analysis-p1yg66`
> **Authority:** None. This file decides nothing and overrides nothing.
> It exists so this thinking is not re-derived from scratch next session.
> If it ever conflicts with [`../product/PRODUCT_BLUEPRINT.md`](../product/PRODUCT_BLUEPRINT.md),
> the Blueprint wins — but §5 lists places where the Blueprint may itself need revisiting.
> **Language:** English to match the other 93 docs. The founder's own words are quoted verbatim (PT).
>
> **Companion:** [`PRODUCT_AUDIT_2026-09.md`](./PRODUCT_AUDIT_2026-09.md) — the full screen-by-screen
> audit of `apps/web`. Its headline findings are folded into §2 and its proposal into §6;
> read the audit itself for the per-screen detail and file references.

---

## 1 — What Refract is (founder, this session)

> "o refract não é um PR review. a minha missão é diminuir a dívida técnica,
> transformar o código gerado por IA em código limpo e fácil de manter.
> **refract refatora. analisa. monitora** — o código mantendo sempre 100% seguro."

Four verbs. Not an event, not a gate, not a reviewer:

| Verb | Meaning |
|------|---------|
| **Analisa** | understands the repository structurally |
| **Refatora** | actually changes the code |
| **Monitora** | stays on the repo over time; debt does not creep back |
| **Seguro** | every change validated, reversible, never speculative |

**Shape of the product:** a permanent maintenance layer on a repository.
Closest honest metaphor: not a *judge*, not an *inbox* — a *maintainer that never leaves*.

**Category:** technical-debt reduction for AI-generated TypeScript/React.
**Not** the AI-code-review category (CodeRabbit / Greptile / Qodo). That was a misread earlier
in the session and is recorded here so it is not repeated.

---

## 2 — Built vs. exposed (the actual gap)

The engine implements all four verbs. The UI exposes roughly half of one.

| Verb | Engine (`packages/engine/src/`) | Exposed to a user? |
|------|--------------------------------|--------------------|
| Analisa | `parsing` → `structural` → `graph` → `understanding` → `detection` | **Only via a pull request** |
| Refatora | `transforms` · `changeset` · `restructure` · `planning` | **Preview only — never delivered** |
| Monitora | `history` / events / confidence | Monitors **PR verdicts**, not **code health** |
| Seguro | `validation` · `trust` · rollback | ✅ genuinely shipped |

### Evidence

| # | Fact | Where |
|---|------|-------|
| 1 | The **only** trigger creating analysis work is the GitHub webhook | `apps/api/src/ingestPullRequest.ts`, wired at `apps/api/src/server.ts:94` |
| 2 | Connecting a repository **enqueues nothing** | `POST /v1/repositories/connect` — `apps/api/src/memory/productRoutes.ts:141` |
| 3 | The engine does **not** need a PR: *"Analyze an in-memory repository HEAD. Pure intelligence — no GitHub, DB, network, or LLM."* | `packages/engine/src/analyzeHead.ts` — only non-test caller is `apps/worker/src/processAnalysisJob.ts` |
| 4 | Improvement Plans are hostage to PRs — empty state reads *"Ordered steps appear after the next PR analysis"* | `apps/web/src/pages/RepositoryPage.tsx:364` |
| 5 | `prepare` produces a ChangeSet preview and stops — no route turns it into a branch/commit/PR | `apps/api/src/memory/productRoutes.ts:273` |
| 6 | **18 GET routes. 4 write handlers.** The writes are: claim installation, change posture, workspace invites, `prepare`. | `apps/api/src/**` |
| 7 | **No API route changes the user's code.** Only Accept-on-GitHub mutates anything. | derived from 6 |
| 8 | Nothing is visible before the GitHub App is installed | `RequireOnboarded` — `apps/web/src/App.tsx:173–181` |
| 9 | The "try before install" path is a 6-line stub | `apps/web/src/pages/install/InstallDemoPage.tsx` |

### From the full audit (2026-09-10)

The audit measured the two surfaces against each other:

| Surface | Buttons that change the user's code |
|---------|-------------------------------------|
| **GitHub Check run** | **3** — `Accept Correction`, `Accept Restructure`, `Dismiss` (`packages/engine/src/verdict/publishCopy.ts:305–338`) |
| **The entire React web app** | **0** |

API-calling action handlers per page: `WorkspacePage` **10** (all team-admin) ·
`RepositoryPage` 6 (all `prepare`, which stops at a preview) · `ProtectionSettings` 1 ·
**Overview 0 · Repositories 0 · Pull requests 0 · Insights 0**.

> The most interactive screen in a refactoring product is its invite-a-colleague panel.

Ten systemic holes are catalogued in the audit (§3 there). The ones that decide the product:

| ID | Hole |
|----|------|
| **H1** | Analysis exists only as a reaction to a webhook — no PR, no product, ever |
| **H2** | No route turns a prepared ChangeSet into a branch/commit/PR — the refactoring verb cannot complete |
| **H3** | The UI says "Accept on GitHub" ~12 times and contains **exactly one** GitHub deep link, pointing at `/settings/branches`. It never links to a PR or a Check |
| **H4** | Cold start `CONFIDENCE_COLD_START_N = 5` (`packages/shared/src/index.ts:86`) hides both trend surfaces until 5 analyzed merges |
| **H6** | `Protected` is a hand-set flag the app never verifies — *"Web does not change GitHub branch protection… then mark it here"* (`ProtectionSettingsPage.tsx`). State presented as fact and never checked |
| **H7** | Nothing anywhere counts debt, which is the stated mission |

The single worst line, `apps/web/src/pages/RepositoryPage.tsx:159` — the one real verb succeeds and
then says it did nothing:

```ts
setPrepareNote("ChangeSet prepared for GitHub Accept. Web does not apply code.");
```

Also recorded: two pages misrepresent themselves. `/pull-requests` shows merge history, not pull
requests, and every row navigates to `/repositories/:id` instead of the PR. `/insights` is the
metrics dashboard `PRODUCT_BLUEPRINT.md` §1 says Refract is not.

> **One-line diagnosis:** the expensive part (the deterministic engine) is built and correct.
> The cheap part (~3,000 lines of React + a few routes) points it at the wrong surface.
> This is a wiring and exposure problem, not a rewrite.

> **Founder's words, confirmed by measurement:** *"parece que o GitHub App é o app principal
> onde tem tudo."* It is. The Check has more product capability than the web app.

---

## 3 — The market (researched 2026-09-10, real sources in §10)

### The category Refract is actually in

| Fact | Figure |
|------|--------|
| Technical debt as share of global IT spend | **21–40%** |
| Projected global IT spend 2026 | $6.15 trillion |
| Implied annual cost of technical debt | **$1.3–2.5 trillion** (Deloitte 2026 Global Technology Leadership Study) |
| Share of IT budget allocated to debt remediation | ~15% |
| Dev capacity dedicated to debt reduction (ongoing, not projects) | 15–25% |
| **Architectural debt as share of all technical debt by 2027** | **80%** |

Gartner runs a **Magic Quadrant for Technical Debt Management Tools** as of 2026
(Leaders: Sonar, Software Improvement Group). Consequence: **the budget line already exists.**
No category education needed.

**Why the 80% figure matters most:** architectural debt — debt cutting across layers and systems —
is precisely Refract's active catalog: `layer_violation`, `business_logic_in_ui`, `prop_drilling`,
`duplicate_logic` ([`../product/SIGNATURE_CATALOG_V1.md`](../product/SIGNATURE_CATALOG_V1.md)).
Refract is aimed at the growing part of the problem, not the commodity part.

### The AI-generated-debt wedge

| Fact | Figure |
|------|--------|
| Technical debt increase after AI tool adoption (study of 8.1M PRs) | **+30% to 41%** |
| Sprint capacity spent on AI-code bugs by day 90 of vibe-coded projects | 20–30% |
| Startups that built production apps with AI tools by end of 2025 | ~10,000 |
| Of those, needing partial rebuild or rescue engineering by mid-2026 | **>8,000** |
| Current price of human "vibe coding cleanup specialists" | **$150–400/hour** |

The rescue market is being served by **consultants billing hourly**. There is no product there.

### Where the code lives (settles an open question)

GitHub is the right substrate, not a liability:
Lovable syncs to GitHub by default; **v0** added full Git, GitHub sync, branches and PRs in its
February 2026 relaunch; Bolt likewise. AI-generated codebases already land on GitHub.

> **The dependency to fix is not GitHub-as-substrate. It is GitHub-as-interface.**
> GitHub should be the pipe (where code lives, where changes land), never the screen
> (where the user has to go to get value).

---

## 4 — Moderne / OpenRewrite: the proof and the gap

The closest structural analogue in the market.

| Moderne | Detail |
|---------|--------|
| Approach | Lossless Semantic Tree + **deterministic recipes**; *"every change is auditable and safe"* |
| Funding | $30M Series B (Feb 2025), ~$50M total |
| Traction | +250% customers in 2024; Walmart, Allstate, Choice Hotels |
| Distribution | Engine embedded in **AWS Amazon Q**, **GitHub Copilot**, Broadcom App Advisor |
| Limitation | *"For mostly mechanical, **JVM-centered** work, the OpenRewrite/Moderne axis is the reference."* |

**Two conclusions:**

1. **Refract's deterministic bet is validated.** No LLM authoring fixes, auditable transforms,
   validate-and-rollback — a $50M-funded company proved that shape sells to Fortune 500.
   [`../product/INTELLIGENCE_PHILOSOPHY.md`](../product/INTELLIGENCE_PHILOSOPHY.md) is not a
   limitation to apologise for; it is the moat.
2. **TypeScript/React is unowned in this category.** And it is exactly where AI generates code,
   and exactly what [`../product/LAUNCH_SCOPE.md`](../product/LAUNCH_SCOPE.md) LS1 already scopes.

### Candidate positioning line

> **Moderne is OpenRewrite for enterprise Java. Refract is that shape of product for
> AI-written TypeScript/React.**

Compare to what ships today in [`../site/landing.md`](../site/landing.md):
*"watches your pull requests, flags risky changes, and offers a fix you Accept on GitHub."*
Three passive verbs. The copy already reflects what the architecture became.

---

## 5 — Contradictions found inside existing product law

Not corrections — flags. Each needs a Product decision, not an edit by an agent.

**5.1 — The law already permits more than the code does.**
Blueprint **NN#17**: *"Whole-repo understanding and Improvement Plans **may surface on Web**;
production mutation stays Accept-gated."* And LS2: *"Web may present Plans / Confidence /
Understanding."* A web-first, repo-first experience is **already legal**. What is forbidden is a
**findings inbox**. Those two got collapsed during implementation.

Useful distinction for the future:
> **Inbox** = the human decides item by item. **Worklist** = the human says yes once.

**5.2 — "Confidence" vs. the mission.**
NN#5: *"We optimize for confidence, not issue count."* Mission: *reduce technical debt.*
Debt reduction **is** a count — it cannot be proven otherwise. The real distinction is not
counting vs. not counting:
- 200 findings listed = work handed to the user → invoice ❌
- "31 debt instances removed for you this month" = work done → receipt ✅

Also note `LAUNCH_SCOPE.md` lists *"Sonar-style score platforms"* as out of scope, while the shipped
Overview leads with a Confidence line — an unfalsifiable score. **Candidate change: measure debt,
not confidence.** Debt is countable, provable, and is the mission written on a Y axis.

**5.3 — Pricing is not too high; the product delivers nothing.**
[`../product/REFRACT_PRICING_STRATEGY.md`](../product/REFRACT_PRICING_STRATEGY.md) B2C:
$12 / $24 / $49. Against human cleanup at $150–400/hour, $49/month is *underpriced* — **if** the
product delivers refactors. Do not lower prices; ship the verb.

Also: the pricing doc's "Available Today" section lists *"Improvement Plans + Restructure Plans"*
and *"Accept → bot commit → validate → rollback"* as shipped, while §2 facts 4–7 show plans require
a PR and the web cannot deliver anything. **This is the one claim most likely to burn a paying
customer at launch.**

**5.4 — The name.**
Blueprint §1 states the product is **Refract**. The codebase, GitHub App and site say
**DevRefract**. "Dev" narrows the audience at the door, against the stated goal of reaching people
who are not hardcore developers.

**5.5 — The documentation itself.**
`docs/` holds **94 markdown files, 932 KB, 16,783 lines**, with several layers of
"this supersedes that". Product law that requires an index is hard to hold in one head. Part of the
felt drift is that the law is no longer legible.

---

## 6 — The shape proposed by the audit

Proposal, not decision. Full version in [`PRODUCT_AUDIT_2026-09.md`](./PRODUCT_AUDIT_2026-09.md) §6.

**Principle:** Refract does the work; GitHub is the pipe, never the screen. The user's own merge
button is the Accept — which keeps **NN#16** (explicit Accept), **NN#4** (never rebuild GitHub) and
**NN#17** (Plans may surface on Web) all intact while giving the web app a verb.

**The path** — today it is 7 steps to an empty room, then waiting on a PR event:

```
1. Connect GitHub
2. Pick a repo
3. → scan starts immediately; result in under a minute
4. → "Refactor safely"  → Refract opens ONE pull request
5. → the user presses the green merge button they already know
```

Value lands at step 3, before any decision. For a public repository this can run *before signup*
(paste a URL → scan → "want this fixed? connect") — which finally gives `/install/demo` a purpose.

**The home screen:** one repo, one number, one button. A short grouped list in plain language —
never per-instance, never `signatureId`. The trend measures **debt**, not confidence.

**Navigation:** six destinations → two (Repositories · Settings). `/pull-requests` and `/insights`
are deleted; history and the trend fold into the repository page; People folds into Settings.

**The line that must not be crossed** (protects NN#2):

> **Inbox** = the human decides item by item → forbidden.
> **Worklist** = the human says yes once, to a batch → this is the delegation NN#7 asks for.

**Three things to add** — everything else on the list is a deletion:

1. A scan trigger that is not a pull request (`analyzeHead` is already repo-capable) — **H1/H9**
2. A route: prepared ChangeSet → branch → commit → pull request — **H2**
3. Deep links to the PRs and Checks the app already points at — **H3**, the cheapest fix in the product

**Recommendation on the open gardener/assistant question** (see §8.1):

> **Assistant that batches, with an opt-in path to gardener.** One approval per batch, not per
> finding. Later, "fix the safe ones weekly" becomes a setting the user turns on — keeping NN#16
> intact while letting `monitora` become genuinely continuous *by the user's choice*.

---

## 7 — Product direction & design revamp (this session's working consensus)

Reached by reasoning with the founder, 2026-09-10. Not product law, but this is the
direction we are building toward. A visual revamp was drafted as a design canvas
(3 dark artboards — Overview, Repository console, Activity) matching the real
`apps/web/src/styles.css` tokens; link lives with the founder.

### 7.1 The product in one idea

> **Refract is a *resident*, not a tool.** You connect your GitHub once; from then on it
> lives on your repo, always holding a live picture of your code's health, and it keeps
> the code clean. The app is the window onto that resident; GitHub is plumbing underneath.

The Steve-Jobs framing the founder asked for: stop selling the machine (signatures,
verdicts, posture, analyses) and sell the outcome — **"your code, always clean, without
you doing anything."** That is the "1,000 songs in your pocket," not the "5GB."

### 7.2 The laws that came out of the session (founder's words, kept)

- **"If my code can't get clean in 5 minutes, the app already failed."** — this is the
  product spec, with a stopwatch. Everything that doesn't serve those 5 minutes is cut.
- **"Design is how it works."** — the revamp is not decoration; it is making the app *do*.
- **Refract is the sun; GitHub is a pipe, never the screen.** The way to kill "it feels
  like a plugin" is to make all value happen *inside* Refract, GitHub invisible. A plugin
  reacts to another app's events; a resident has its own life.
- **Rich, not barren.** The earlier "one screen, one button" was wrong. Linear is rich —
  sidebar, density, depth — and still clean, because every element is a *lever*. The sin
  today is not richness; it is that everything is a **read-only label**. Keep the density,
  make every pixel act.
- **Lever, not label.** The revamp test for any element: *is this a lever or a label?*
  If it only informs and can't be acted on, it becomes a lever or it is cut.
- **Dev-real language, not baby-talk.** Grammarly/CleanMyMac were rejected as references —
  too consumer. It is a dev tool for reducing technical debt: extraordinarily functional.
  The fix for jargon is **internal-name → real dev concept**, never internal-name →
  baby-talk: `fetch_in_component` → "Data fetching inside components" (a dev reads that and
  knows exactly what it is); `Act`/`Advise`/`posture`/`verdict`/instance-UUIDs → gone.

### 7.3 Design system (confirmed, kept from `apps/web/src/styles.css`)

Dark-first near-black `#050505`, surfaces `#141414`/`#1a1a1a`, hairline borders
`rgba(255,255,255,0.06)`, text `#f5f5f5`/`#999`/`#666`, **cool-white** primary CTA
(`#f5f5f5` on `#050505`), muted state colours (`#6fbf86` success, `#d2a56a` warning,
`#e07a7a` danger — never neon), Inter + JetBrains Mono, 13px UI / 21px titles, 6px radii,
dense Cursor rhythm. **Inspiration is narrowed to exactly three: Linear, Vercel, Cursor.**
The bones of the current UI are RIGHT; the revamp keeps them.

### 7.4 The interaction model (the operational layer that replaces read-only)

The console feels like **Cursor**: it proposes fixes, you open an **inline diff**, and you
`Apply` / `Skip` per fix or `Clean all safe` in one keystroke, **Linear**-style keyboard +
multi-select. Every surface carries at least one of these verbs, or it is not a page:

> **apply · preview diff · skip · ignore rule · undo · re-scan · auto-clean on/off**

`⌘K` stops being a nav menu and becomes an **action bar** (Clean all safe · Turn on
auto-clean · Re-scan · Undo last · Ignore this pattern). A ⌘K that only navigates is a
museum map; one that executes is a console.

### 7.5 Screens (the revamp, mapped onto today's shell)

Sidebar goes six destinations → **four, each with a verb**: Overview · Repositories ·
Activity · Settings. (`Pull requests` dies — it was the PR-review tell; `Insights` dies or
folds to a single debt line; `People` folds into Settings.)

- **Overview** — every repo's live health at a glance (Vercel), the ones needing a cleanup
  surfaced with a `Clean now` button, the rest marked healthy / auto-kept. Rows are levers.
- **Repository (the console)** — the heart. Health in plain language, the debt list with an
  inline diff, `Apply` per fix + `Clean N safe fixes ⌘↵`, a debt-over-time line, and a
  "needs your call" row for bigger moves. GitHub invisible.
- **Activity** — the receipt: what Refract cleaned, **with the face of who pushed the code**
  (the team dimension), one-click `Undo`, and the org-wide auto-clean toggle.

### 7.6 Individual vs. team

Not a different app. Individual = one person watching their houses. Team = a shared
building where everyone sees the same health board and Refract is the caretaker they share
(Vercel Teams). Team-only: a face on each cleanup (visibility, not task-assignment), a
plain "healthier or worse this month?" line, and an admin who turns on auto-clean for all.

### 7.7 Metric and money follow the verb (from §5.2 / the pricing audit)

Measure **debt removed**, never confidence or PR-analysis counts. The pricing revamp that
falls out of "resident, not reviewer": analysis is free and unlimited (deterministic engine
= cheap — the founder's own margin note), **you pay when Refract fixes**; repos + delivered
refactors as the axes, seats killed in B2B (nothing is per-user), the paywall moved off the
GitHub Check and onto delivery. This is recorded here, not yet locked.

### 7.8 The name

**Refract**, not **DevRefract** — "Dev" in the name excludes the exact non-hardcore builder
the product is for. (Blueprint §1 already says the product is "Refract".)

---

## 8 — What is NOT decided

Open. Do not let a future session assume answers.

1. **Approve-then-refactor, or refactor-then-review?** STILL THE ONE OPEN HINGE.
   Working lean (§7.4/§7.5): **assistant-first** — you press Apply/Clean — with an
   **auto-clean toggle** visible so it can become gardener by the user's choice. Keeps
   **NN#16** intact. Founder has not locked which of the two is the *star* of the app.
2. **What triggers a refactor?** Repo connect · schedule · a button · every push.
3. **What is the home screen's one verb?** Today the web app has none.
4. **What does the trend line measure?** (See 5.2 — debt vs. confidence.)
5. **GitHub OAuth instead of Supabase email+password?** Removes a whole ceremony
   ([`../CURRENT_PRODUCT.md`](../CURRENT_PRODUCT.md) explicitly rejects OAuth today); costs
   scope-consent fear at signup.
6. **Does the PR gate survive as a mode?** It may be right for teams and pointless for solo users
   who merge their own PRs.
7. **Solo, team, or both?** The build answers "team". The pricing answers "solo".

---

## 9 — The test to keep using

> Someone built an app with Lovable. It is on GitHub. They have never opened a pull request.
> **How many actions, and how long, until Refract makes something about their code
> concretely and provably better?**

Today: unbounded — it depends on a PR event the user may never produce.
That number is the product metric this whole session was about.

---

## 10 — Sources (retrieved 2026-09-10)

- Gartner Peer Insights — [Technical Debt Management Tools 2026](https://www.gartner.com/reviews/market/technical-debt-management-tools)
- Zylos Research — [Technical Debt Management: Strategy, Measurement, AI-Powered Solutions 2026](https://zylos.ai/research/2026-02-07-technical-debt/)
- Software Improvement Group — [Cost of Technical Debt](https://www.softwareimprovementgroup.com/blog/cost-of-technical-debt/)
- Moderne — [Eliminate technical debt with automated code refactoring at scale](https://moderne.ai/blog/improve-developer-productivity-by-eliminating-technical-debt-at-scale)
- OpenRewrite — [Large Scale Automated Refactoring docs](https://docs.openrewrite.org/)
- DEV — [Automated Enterprise Code Refactoring Platforms: The 2026 Landscape](https://dev.to/axel_6225c422a7f5ddb4eb30/automated-enterprise-code-refactoring-platforms-the-2026-landscape-mp)
- Creatr — [Vibe Coding Technical Debt: 8,000 Startups Are Now Paying to Rebuild](https://getcreatr.com/vibe-coding-technical-debt)
- Third Rock Techkno — [Vibe Coding Cleanup Specialist: Complete Guide 2026](https://www.thirdrocktechkno.com/blog/vibe-coding-cleanup-specialist-everything-you-need-to-know/)
- Keyhole Software — [Vibe Coding Trends 2026](https://keyholesoftware.com/vibe-coding-trends-2026/)
- WZ-IT — [Lovable vs Bolt vs v0: Honest Comparison 2026](https://wz-it.com/en/blog/lovable-vs-bolt-vs-v0-comparison-2026/)

---

*End of working memory. Little here is locked. §8 is the open agenda.*
