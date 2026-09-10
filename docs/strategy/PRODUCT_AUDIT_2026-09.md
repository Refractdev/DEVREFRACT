# Refract — Complete Product Audit (2026-09-10)

> **Status:** Audit · evidence-based · **not product law**
> **Method:** every route in `apps/web/src`, every API handler in `apps/api/src`,
> the GitHub Check copy in `packages/engine/src/verdict/publishCopy.ts`, read in full.
> Every claim below carries a file reference. Nothing is inferred from documentation.
> **Companion:** [`REFRACT_VISION_AND_MARKET_MEMORY.md`](./REFRACT_VISION_AND_MARKET_MEMORY.md)
> **Nothing here has been changed in code.** This is diagnosis + a proposed shape.

---

## 0 — The verdict in one measurement

The founder's instinct was: *"parece que o GitHub App é o app principal onde tem tudo."*

That is measurably true.

| Surface | Buttons that change the user's code |
|---------|-------------------------------------|
| **GitHub Check run** | **3** — `Accept Correction`, `Accept Restructure`, `Dismiss` (`packages/engine/src/verdict/publishCopy.ts:305–338`) |
| **The entire React web app** | **0** |

Action handlers that call the API, counted per page:

| Page | Real actions |
|------|--------------|
| `WorkspacePage.tsx` | 10 — *all of them invite/remove/role: team admin* |
| `RepositoryPage.tsx` | 6 — *all `prepare`, which produces a preview and stops* |
| `ProtectionSettingsPage.tsx` | 1 — posture / a self-declared "protected" flag |
| **`OverviewPage.tsx`** | **0** |
| **`RepositoriesPage.tsx`** | **0** |
| **`PullRequestsPage.tsx`** | **0** |
| **`InsightsPage.tsx`** | **0** |
| `ScopeSettingsPage.tsx` · `AccountSettingsPage.tsx` | 0 |

**The four primary product pages have zero actions between them.**

> The GitHub Check is not a companion surface. It is the product.
> The web app is a viewer that was built around it.

---

## 1 — The single worst line in the codebase

`apps/web/src/pages/RepositoryPage.tsx:159`

```ts
setPrepareNote("ChangeSet prepared for GitHub Accept. Web does not apply code.");
```

The one real verb in the entire product succeeds, and then tells the user it did nothing.

It gets worse: after that message, the app offers **no link to where the user must go.**
A repository-wide search for GitHub deep links in `apps/web/src` returns **exactly one** result:

```
apps/web/src/pages/settings/ProtectionSettingsPage.tsx:112
  https://github.com/{owner}/{repo}/settings/branches
```

That is a link to branch-protection settings. There is **no link to a pull request, a Check run,
or an Accept button anywhere in the web app.**

Meanwhile the phrase "Accept on GitHub" (or a variant) appears **at least 12 times** across the UI —
in the Overview empty state, the Repositories empty state, the Pull requests toolbar, the Repository
toolbar, the Improvement-plan footer, the Protection settings header, and the prepare note.

> **The app instructs the user to leave, a dozen times, and never once tells them where to go.**
> This is the largest usability hole in the product, and it is a missing `<a href>`.

---

## 2 — Screen-by-screen audit

Legend — **✅** works · **⚠️** works but wrong for the vision · **❌** hole or dead end

### 2.1 `/` — Overview (`OverviewPage.tsx`, 293 lines)

| Aspect | Finding |
|---|---|
| Actions | **0** ❌ |
| Primary CTA | "View findings" → `/repositories/:id` — a page that also has no fix action ❌ |
| Empty-state copy | *"Install the GitHub App and pick repositories so Refract can **review pull requests**."* — the product describes itself as a PR reviewer, contradicting the vision ⚠️ |
| "Recent" rows | render `item.signatureId` raw — the user reads `fetch_in_component` ❌ |
| "Trust" card | blocked by cold start: *"Quiet until 5 complete merges can make the trend honest"* (`CONFIDENCE_COLD_START_N = 5`, `packages/shared/src/index.ts:86`) ❌ |
| Footer | *"0/1 repos **claim** a required check"* — "claim" is load-bearing; see §2.6 ⚠️ |

**Verdict:** three cards, none actionable, two empty for the first 5 merges. A new user's home
screen is a status page for a status that does not exist yet.

### 2.2 `/repositories` — Repositories (`RepositoriesPage.tsx`, 148 lines)

| Aspect | Finding |
|---|---|
| Actions | **0** ❌ |
| Only button | "Add repositories" → back into the install flow |
| Per-row data | a bare `openPrCount` integer with no label, a "Fix ready" chip that leads nowhere actionable ❌ |
| Copy | *"Choose repositories so Refract can start **reviewing pull requests**"* ⚠️ |

**Verdict:** a list of names. For a product whose job is refactoring, this page never says how much
debt any repository carries.

### 2.3 `/pull-requests` — Pull requests (`PullRequestsPage.tsx`, 188 lines)

| Aspect | Finding |
|---|---|
| Actions | **0** ❌ |
| **Does not show pull requests** | Rows come from `mergedAt` history. Empty state: *"After **merges** with complete analysis, reviews appear here."* There is no list of open PRs anywhere in the product ❌ |
| Row target | every row links to `/repositories/:id`, **not** to the PR on GitHub ❌ |
| Toolbar | the "action" slot renders the static text *"Accept & dismiss on GitHub"* — the page states its own uselessness ❌ |
| Filters | All / Caught / **Shipped** / Skipped — "Shipped" means debt that got merged. A filter for your own failures, with nothing to do about them ⚠️ |

**Verdict:** a page named after an object it does not contain, whose rows navigate away from that
object. **Strongest candidate for deletion.**

### 2.4 `/repositories/:id` — Repository (`RepositoryPage.tsx`, 568 lines)

The closest thing to a real product page, and where the vision is most visible — and most blocked.

| Aspect | Finding |
|---|---|
| Actions | 6 — all `prepareStep`, which ends at a preview (§1) ⚠️ |
| Improvement plan empty state | *"No plan yet. Ordered steps appear after the **next PR analysis**."* — the refactoring plan is hostage to a PR event ❌ |
| Steps that can't prepare | *"Explain-only — no safe packaged Correct yet."* — a row that does nothing ⚠️ |
| Raw internals leaked | `{step.act}` (`Correct`/`Advise`/`Refuse`), `risk {step.risk}`, `min confidence 95%`, `p.signatureId` in mono, and `<code>{highlightInstanceId}</code>` — **an internal UUID rendered to the user** ❌ |
| `integrity.unknowns` | `"Unknown: " + unknowns.join("; ")` — raw engine uncertainty strings dumped into the UI ❌ |
| Metrics trio | "open findings · correct-ready · security" — issue counts with no action; precisely the Sonar-style surface `LAUNCH_SCOPE.md` lists as out of scope ⚠️ |
| "Accept on GitHub" | appears **3 times on this single page** (toolbar hint, plan footer, activity empty state) ❌ |

**Verdict:** this page understands the repository correctly and then refuses to act on it.
It is the whole product problem in one file.

### 2.5 `/insights` — Insights (`InsightsPage.tsx`, 311 lines)

| Aspect | Finding |
|---|---|
| Actions | **0** ❌ |
| Content | "Trust over time" chart, three domain counters, "Attention areas", a "Coverage" table of six integers, "Recurring patterns" listing raw `signatureId`s |
| Cold start | *"Needs 5 complete analyzed merges before the chart can be honest. You have 0."* — the entire page is empty until 5 merges ❌ |
| Category | this is a code-quality metrics dashboard, which `PRODUCT_BLUEPRINT.md` §1 explicitly says Refract is not ("It is **not** a metrics dashboard") ❌ |

**Verdict:** the page the product law forbids, gated behind a threshold most solo users never reach.

### 2.6 `/settings/protection` — Protection (`ProtectionSettingsPage.tsx`, 214 lines)

The most misleading surface in the product.

```
"Web does not change GitHub branch protection.
 Require the DevRefract check on GitHub, then mark it here."
```

The `Protected` / `Installed` state shown on Repositories, on Overview ("N repos claim a required
check"), on the Repository page, and in Scope — is a **boolean the user sets by hand**. Nothing
verifies it. A user can mark a repository "Protected" with no required check configured anywhere.

> This is not read-only. It is **worse than read-only: state the UI presents as fact and never checks.**
> Posture (`relaxed`/`balanced`/`strict`) is the one genuinely functional lever in Settings.

### 2.7 `/settings/scope`, `/settings/account`

0 actions each (`ScopeSettingsPage.tsx`, `AccountSettingsPage.tsx`). Scope is a read-only list whose
only button bounces back into the install flow.

### 2.8 `/workspace` — People (`WorkspacePage.tsx`, 323 lines)

**10 action handlers — the most interactive page in the product.** All of them are invites, role
changes, and member removal.

> The most functional screen in a refactoring tool is its team-admin panel.
> Its own subtitle reads: *"Who can see this Refract. Accept and merge stay on GitHub."*

### 2.9 Install flow

| Route | Finding |
|---|---|
| `/install` | leaves the product to github.com, returns, requires a manual "I've installed" verification click ⚠️ |
| `/install/repos` | pick repositories |
| `/install/done` → `/` | **lands on an empty Overview** ❌ |
| `/install/demo` | `InstallDemoPage.tsx` is 6 lines: `<Navigate to="/" replace />` — the "try before you buy" path is a stub ❌ |
| `POST /v1/repositories/connect` | records rows and **enqueues no analysis** (`productRoutes.ts:141`) ❌ |

**The gate:** `RequireOnboarded` (`App.tsx:173–181`) — nothing at all is visible before the GitHub
App is installed and ≥1 repo picked.

### 2.10 Navigation (`AppShell.tsx:11–22`)

Six destinations: Overview · Repositories · Pull requests · Insights · **People** · Settings.

Ranked by actions available: People (10) > Settings (1) > everything else (0).
**The information architecture is inverted against usefulness.**

⌘K exists and navigates between the same six read-only pages. A command palette whose every
command is "go look at something".

---

## 3 — Systemic holes (cut across every screen)

| # | Hole | Consequence |
|---|------|-------------|
| **H1** | Analysis only exists as a reaction to a GitHub webhook (`ingestPullRequest.ts` → `server.ts:94`) | A user who never opens a PR never sees anything, ever |
| **H2** | No route turns a prepared ChangeSet into a branch/commit/PR | The refactoring verb cannot complete. The engine's whole output is trapped |
| **H3** | Zero deep links to PRs or Checks | The app's own instruction is unfollowable (§1) |
| **H4** | Cold start N=5 merges gates both trend surfaces | "Monitora" is invisible for the first 5 merges — possibly forever, for a solo user |
| **H5** | Internal vocabulary is the UI vocabulary | `fetch_in_component`, `Correct`, `Advise`, `Refuse`, `posture`, `Signature`, instance UUIDs, `installState` |
| **H6** | Self-declared "Protected" state is never verified | The UI can display a protection claim that is false (§2.6) |
| **H7** | Nothing measures debt | Every counter is findings/outcomes/confidence. The mission is debt reduction; nothing counts debt or shows it falling |
| **H8** | Two identity ceremonies | Supabase email+password, then GitHub App authorisation. GitHub OAuth explicitly rejected (`CURRENT_PRODUCT.md`) |
| **H9** | The app never sees a whole repository | `analyzeHead` is repo-capable and is only ever handed PR heads (`processAnalysisJob.ts`) |
| **H10** | No progress, no queue, no "working" state | Nothing in the UI ever says Refract is *doing* something right now |

---

## 4 — What the app says about itself

Copy is a symptom. These are verbatim strings from the shipped UI:

- *"…so Refract can **review pull requests**."* — Overview + Repositories empty states
- *"Accept & dismiss on GitHub"* — Pull requests toolbar
- *"Approval and apply stay on GitHub Checks."* — Improvement plan footer
- *"**Web does not apply code.**"* — prepare note
- *"**Web does not change GitHub branch protection.**"* — Protection settings
- *"Who can see this Refract. Accept and merge stay on GitHub."* — People page
- *"Open PRs are reviewed on GitHub Checks."* — Repository activity empty state

Five of seven are the product telling the user what it will **not** do.
And `docs/site/landing.md` matches: *"watches your pull requests, flags risky changes, and offers a
fix you Accept on GitHub."* — watch, flag, offer.

Against the founder's sentence: **analisa · refatora · monitora.**

---

## 5 — Vision vs. reality, verb by verb

| Verb | Engine | Reachable by a user? | Gap |
|------|--------|----------------------|-----|
| **Analisa** | `parsing` → `structural` → `graph` → `understanding` → `detection` ✅ | Only as a reaction to a PR | **H1, H9** — a trigger |
| **Refatora** | `transforms` · `changeset` · `restructure` · `planning` ✅ | Preview only; delivery is on GitHub | **H2, H3** — a last mile |
| **Monitora** | history · events · confidence ⚠️ | Blocked for 5 merges; measures verdicts, not code health | **H4, H7** — a wrong metric |
| **Seguro** | `validation` · `trust` · rollback ✅ | Yes — genuinely shipped ✅ | none |

> **The engine implements four verbs. The UI exposes one, and that one is `seguro` — the invisible one.**

This is not a rewrite. It is a trigger, a delivery route, a metric change, and a much smaller UI.

---

## 6 — The proposed shape: fastest, simplest, not read-only

### 6.1 The principle

> Refract does the work. GitHub is the pipe, never the screen.
> The user's own merge button is the Accept.

That satisfies **NN#16** (nothing applies without an explicit human Accept), **NN#4** (we never
rebuild GitHub), and **NN#17** (Plans may surface on Web) — while giving the web app a verb.

### 6.2 The path

**Today — 7 steps to an empty room, then wait for an event the user may never produce.**

**Proposed:**

```
1. Connect GitHub  (one identity — see §7)
2. Pick a repo
3. → scan starts immediately; result in under a minute
4. → "Refactor safely"  → Refract opens ONE pull request
5. → the user presses the green merge button they already know
```

Value lands at step 3, before any decision. Step 4 is the product. Step 5 is GitHub doing its job.

For a public repository this can start **before signup**: paste a URL → scan → show the debt →
*"want this fixed? connect your GitHub."* Value first, ceremony second. This also finally gives
`/install/demo` a reason to exist.

### 6.3 The home screen

One screen, one number, one button:

```
  owner/myapp                                    [ Refactor safely ]

  47 debt instances · 31 can be fixed safely right now

  ▸ 12 components fetching data directly              safe to fix
  ▸  8 effects with no cleanup                        safe to fix
  ▸  6 duplicated blocks across 4 files               safe to fix
  ▸  5 pieces of business logic inside UI             safe to fix
  ▸ 16 others                                         needs your call

  Last checked 2 minutes ago  ·  debt down 18% in 30 days  ▁▂▃▄▅
```

- The list is **short and grouped**, never per-instance. See the inbox/worklist line in §6.5.
- Every row is plain language. No `signatureId`, no `Act`, no confidence percentages.
- The trend measures **debt**, not confidence — countable, falsifiable, and the mission on a Y axis.
- The button prepares every safe ChangeSet and opens **one** pull request.

### 6.4 Navigation: six destinations → two

| Today | Proposed |
|-------|----------|
| Overview | *becomes the repository list, each row carrying its debt count* |
| Repositories | **Repositories** ← the product |
| Pull requests | *deleted* — history folds into the repo page |
| Insights | *deleted* — the trend lives on the repo page |
| People | *into Settings* |
| Settings | **Settings** |

### 6.5 The line that must not be crossed

**NN#2** forbids a findings inbox, and that protection is correct. The distinction to hold:

> **Inbox** = the human decides item by item. → forbidden
> **Worklist** = the human says yes once, to a batch. → this is delegation, and is what **NN#7** asks for

If the screen ever shows 40 rows each needing a judgement, the design has failed.

### 6.6 The open question, answered as a recommendation

The founder has not decided between *gardener* (Refract acts, you see the result) and *assistant*
(Refract asks first). Recommendation:

> **Assistant that batches — with an opt-in path to gardener.**
> One approval per batch, not per finding. Later, "fix the safe ones every week automatically"
> becomes a setting the user turns on. That keeps NN#16 intact, and lets `monitora` become
> genuinely continuous **by the user's choice** rather than by default.

---

## 7 — Cut list (ordered by cost-to-remove vs. harm-removed)

| Cut | Why |
|-----|-----|
| `/pull-requests` page | Does not show pull requests; 0 actions; rows navigate away (§2.3) |
| `/insights` page | The metrics dashboard the Blueprint forbids; 0 actions; empty for 5 merges (§2.5) |
| Cold start N=5 gate | Debt is honest from scan #1. Trends need history; **counts do not** |
| Confidence line | Unfalsifiable. Replace with a debt line (**H7**) |
| "Mark as protected" toggle | Presents an unverified claim as fact (§2.6) |
| Raw `signatureId` / `Act` / `risk` / instance UUIDs in UI | Internal vocabulary leaking (**H5**) |
| "open findings · correct-ready · security" stat trio | Issue counts with no action; replace with "N fixable now" |
| `People` in the top-level nav | Fold into Settings; it is not a daily destination |

**Add (small, three things):**
1. A scan trigger that is not a pull request — `analyzeHead` is already repo-capable (**H1/H9**)
2. A route: prepared ChangeSet → branch → commit → **pull request** (**H2**)
3. Deep links to the PRs and Checks the app keeps pointing at (**H3**) — the cheapest fix here

---

## 8 — Decisions this audit does not make

1. Gardener vs. assistant — §6.6 recommends, the founder decides.
2. GitHub OAuth replacing email+password (**H8**).
3. Whether the PR gate survives as an optional mode for teams.
4. Repository-wide scan cadence: on connect · scheduled · on push · on demand.
5. **Refract** vs. **DevRefract** as the shipped name.
6. Whether the pricing page's "Available Today" list is corrected before launch — it currently
   claims Improvement Plans and apply→validate→rollback as shipped self-serve capability
   (see `REFRACT_VISION_AND_MARKET_MEMORY.md` §5.3).

---

## 9 — Summary

The engine is not the problem. The engine is four-for-four on the vision.

The problem is a UI built as a **viewer for a GitHub App**, when the GitHub App should have been a
**delivery channel for the product**. Three of the four primary pages have no actions at all; the
one real verb ends in a message saying it did nothing; and the app points at GitHub twelve times
without ever linking there.

> **Refract is a Formula 1 engine in a car with no pedals — and the manual keeps telling the driver
> to go push the car from outside.**

The distance to a usable v1 is a trigger, a delivery route, a metric, and a smaller UI.

*End of audit.*
