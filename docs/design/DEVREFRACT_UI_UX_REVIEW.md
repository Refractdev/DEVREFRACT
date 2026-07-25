# DevRefract — Web UI Spec

> **Status:** Active · shipped in `apps/web`  
> **Owner:** Product Design + Frontend  
> **Audience:** Product, Design, Frontend  
> **Authority:** Serves [`../product/PRODUCT_BLUEPRINT.md`](../product/PRODUCT_BLUEPRINT.md) and [`DEVREFRACT_DESIGN_SYSTEM.md`](./DEVREFRACT_DESIGN_SYSTEM.md).  
> **Scope:** Web App UI/UX — information architecture, routes, page jobs, terminology, onboarding.  
> **Not:** backend, API, or engine contracts.

This document describes the **current** Web product UI. It used to be a pre-implementation review; Steps 1–6 are implemented. When the app changes, update this file.

**Guiding references (not skins):** Linear · Vercel · Supabase · Cursor Dashboard (shell/spacing) · Raycast (⌘K only).

---

## Table of contents

1. [Product laws](#1--product-laws)
2. [Shell and navigation](#2--shell-and-navigation)
3. [Routes and page jobs](#3--routes-and-page-jobs)
4. [Terminology](#4--terminology)
5. [Onboarding](#5--onboarding)
6. [Visual system](#6--visual-system)
7. [Implementation map](#7--implementation-map)
8. [Remaining (not IA)](#8--remaining-not-ia)
9. [Non-goals](#9--non-goals)

---

## 1 — Product laws

These bind every Web screen:

| Law | Meaning |
|-----|---------|
| Accept / Dismiss on GitHub only | Web never becomes a findings inbox |
| No vanity KPIs | Sentence-first; counts support, never hero tiles |
| Honest cold start | No fake trends before enough analyzed merges |
| Installed ≠ enforced | “Installed” vs “Protected” / required check — never claim more than is true |
| Silence on Healthy | Quiet success; depth on reach |

---

## 2 — Shell and navigation

**Primary nav = persistent sidebar.** ⌘K accelerates; it does not replace the map.

```
┌──────────────┬──────────────────────────┐
│ DevRefract   │  Search…            ⌘K   │
│              │                          │
│ Overview     │  (page content)          │
│ Repositories │                          │
│ Pull requests│                          │
│ Insights     │                          │
│ Settings     │                          │
│              │                          │
│ ● profile    │                          │
│   Settings   │                          │
│   Sign out   │                          │
└──────────────┴──────────────────────────┘
```

| Principle | Application |
|-----------|-------------|
| Linear | Sidebar; one job per page; ⌘K as accelerator |
| Vercel | Project-centric repository page; Settings obvious |
| Supabase | Clear product areas without chaos |
| GitHub | Familiar nouns: repository, pull request, settings |
| Raycast | Instant command surface — never the only way to move |

Code: [`AppShell.tsx`](../../apps/web/src/components/AppShell.tsx).

---

## 3 — Routes and page jobs

### Auth & session

| Route | Job |
|-------|-----|
| `/login` | Sign in (Supabase email/password) |
| `/signup` | Create local account |
| `/forgot-password` | Local recovery copy |
| `/auth/callback` | Supabase email confirm / password recovery redirect |
| `/logout` | End session |
| `/denied` | Explain blocked entry |

### Install

| Route | Job |
|-------|-----|
| `/install`, `/connect` | Attach GitHub App |
| `/install/repos` | Choose repositories |
| `/install/done`, `/install/demo` | First value: “watching `{repo}`” + what happens next |
| `/install/error` | Recover |

### Product (sidebar)

| Route | Page | One question |
|-------|------|--------------|
| `/` | **Overview** | Can I trust AI-speed change here — and what needs me now? |
| `/repositories` | **Repositories** | Which repos are connected / need attention? |

Repositories list craft: toolbar (title + count + Add) · sorted surface table (attention first) · no “Quiet” chip · Protection as status dot.  

| `/repositories/:repoId` | **Repository** | What’s this project’s integrity, plan, and activity? (scroll, no tabs) |
| `/pull-requests` | **Pull requests** | What has DevRefract reviewed? (read-only → GitHub) |

Pull requests list craft: toolbar + polarity filters (All / Caught / Shipped / Skipped) · surface table · rows link to repository · Accept hint in toolbar.  

| `/insights` | **Insights** | How is trust trending? Where is security / architecture attention? Which patterns recur? |

Insights craft: toolbar · Trust surface (`ConfidenceLine`) · Domain cells (Security / Architecture / Maintenance) · Attention areas + Coverage rollup (from integrity) · Recurring patterns table with domain labels. No vanity health scores.  

| `/settings` | **Settings** | How is protection configured? → `/settings/protection` |
| `/settings/protection` | Protection | Posture + required-check claim (levers) |
| `/settings/scope` | Scope | Which repos DevRefract reviews |
| `/settings/account` | Account | Profile / sign out (demoted) |

### Redirects

| From | To |
|------|----|
| `/repo/:repoId` | `/repositories/:repoId` |
| `/account` | `/settings/account` |

### Overview sections (shipped)

Vercel-style hierarchy (adapted — not a deploy clone):

1. **Hero surface** — lead sentence + Ready / Needs attention status + repo meta + quick links  
2. **Three job cards** — Needs attention · Recent · Trust (`ConfidenceLine` or cold-start note)  

Patterns and repository coverage live on **Insights** / **Repositories**.  
Empty (not connected): one hero surface + Connect GitHub CTA.

### Repository sections (shipped)

Toolbar: back · `owner/name` · meta (Protected / Fix ready / PRs / security) · Accept hint · Settings.  
Surfaces: Lead + counts · Attention areas (domain labels) · Improvement plan (Prepare ChangeSet) · Activity (`ConfidenceLine` + outcomes/events) · Patterns **from this repo’s stream** · Protection.  
No “Quiet” chip. Patterns are not workspace-global `topSignatures`.

### Settings sections (shipped)

Toolbar + sticky nav. **Default: Protection.**  
**Protection** — per-repo posture (Relaxed/Balanced/Strict) + mark required-check claim + link to GitHub branch settings. Persists via `PATCH .../settings`.  
**Scope** — add/remove repos (`returnTo` picker, not onboarding).  
**Account** — demoted utility (sign out).  
Retired as Settings chapters: GitHub status page, Plan placeholder, duplicate Repositories list.

---

## 4 — Terminology

UI-facing language stays human. Engine ontology stays in types and docs.

| Avoid in UI | Prefer |
|-------------|--------|
| Confidence Ledger | **Overview** |
| Memory / memory surface | *(never in user copy)* |
| Verdict stream | **Recent activity** / **Recent pull requests** |
| Outcome as hero noun | **Caught / Shipped** or plain “what happened” |
| Dominant Signatures (as section title) | **Common patterns** (pattern *names* still shown) |
| InstallState / Posture as jargon | **Installed**, **Protected**, **Strictness** |
| Memory API unavailable | **Couldn’t load your data** |
| Immune-system manifesto on login | Short professional sign-in |

**Signature** names (e.g. `Fetch-in-Component`) stay visible as pattern names. Do not force “Signature” as a nav word.

---

## 5 — Onboarding

Shipped flow:

1. Sign in  
2. Install GitHub App  
3. Select repositories  
4. First meaningful screen: **“DevRefract is now watching `{repo}`.”** + open a PR / Accept stays on GitHub  

Gates use short professional copy — no manifesto tone.

---

## 6 — Visual system

Keep Design System tokens. Do not rebrand:

- Near-black canvas (`#050505`), cool-white accent  
- Inter + JetBrains Mono  
- Soft fill surfaces, hairline borders, quiet panels  
- Calm motion budget; no AI-purple / glow meshes  
- Page titles product-scale (~1.5rem / 600), not marketing heroes  

Allowed chart: the **Confidence line** (Caught / Shipped over time).

---

## 7 — Implementation map

| Asset | Role |
|-------|------|
| [`AppShell.tsx`](../../apps/web/src/components/AppShell.tsx) | Sidebar + slim top bar + ⌘K |
| [`CommandPalette.tsx`](../../apps/web/src/components/CommandPalette.tsx) | Accelerator |
| [`OverviewPage.tsx`](../../apps/web/src/pages/OverviewPage.tsx) | Home |
| [`RepositoriesPage.tsx`](../../apps/web/src/pages/RepositoriesPage.tsx) | List |
| [`RepositoryPage.tsx`](../../apps/web/src/pages/RepositoryPage.tsx) | Project page |
| [`PullRequestsPage.tsx`](../../apps/web/src/pages/PullRequestsPage.tsx) | Read-only index |
| [`InsightsPage.tsx`](../../apps/web/src/pages/InsightsPage.tsx) | Trust + domains + attention + patterns |
| [`SettingsLayout.tsx`](../../apps/web/src/pages/settings/SettingsLayout.tsx) | Settings shell + section nav |
| [`pages/settings/*SettingsPage.tsx`](../../apps/web/src/pages/settings/) | One page per settings section |
| [`ConfidenceLine.tsx`](../../apps/web/src/components/ConfidenceLine.tsx) | Brand chart |
| [`VerdictRow.tsx`](../../apps/web/src/components/VerdictRow.tsx) | Activity row |
| [`composeOverview.ts`](../../apps/web/src/lib/composeOverview.ts) | Client-side stream composition |
| [`composeInsights.ts`](../../apps/web/src/lib/composeInsights.ts) | Stream + integrity rollup + pattern domains |
| [`StateBlock.tsx`](../../apps/web/src/components/StateBlock.tsx) | Loading / error / offline |
| Install + auth pages under `pages/install`, `pages/auth` | Entry |

Retired as primary UI: top-bar-only IA, Ledger naming, Account-as-only-settings sheet, repository tabs.

---

## 8 — Remaining (not IA)

IA and page shells are **done**. Open product polish outside this doc’s “must rebuild” scope:

| Item | Notes |
|------|--------|
| Stripe billing | Settings billing is placeholder |
| Real GitHub repo list on install pick | Demo candidates + connect API until installation listing ships |
| GitHub Check + comment craft | Paired action UI — same Design System bar |
| Deeper PR titles / numbers | Compose honestly from memory reads; escalate read-model gaps later |
| Experience inventory sync | [`../experience/WEB_APP_SCREEN_INVENTORY.md`](../experience/WEB_APP_SCREEN_INVENTORY.md) may lag this folder |

---

## 9 — Non-goals

- Rebuilding GitHub PR review inside the web app  
- Accept / Dismiss on web  
- Inventing new backend endpoints for UI convenience  
- Multi-pillar Security / Govern / Activity nav  
- Vanity score gauges  
- Replacing Design System tokens  

---

## Decision summary

| Topic | Decision (shipped) |
|-------|--------------------|
| Sidebar | Primary navigation |
| ⌘K | Accelerator |
| Home | **Overview** |
| Visual system | Design System as-is |
| Accept | GitHub only |
| PRs page | Read-only index |
| Settings | Full page |
| Rethink “no sidebar / Ledger-only” | **Superseded** for IA; craft principles still useful |

---

*End of Web UI Spec. Source of truth for Web IA in `docs/design`. Implementation: `apps/web`.*
