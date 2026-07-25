# DevRefract — UI Implementation Strategy

> **Status:** Archive of completed rebuild + remaining polish  
> **Owner:** Product Design + Frontend  
> **Authority:** Sequencing history for Web UI work. Live IA: [`DEVREFRACT_UI_UX_REVIEW.md`](./DEVREFRACT_UI_UX_REVIEW.md). Visual law: [`DEVREFRACT_DESIGN_SYSTEM.md`](./DEVREFRACT_DESIGN_SYSTEM.md).  
> **Scope:** What was rebuilt in `apps/web`, in what order, and what is still open.  
> **Not:** backend / API / engine tickets.

**Prime directive:** *Does this increase felt confidence and quality?* If not, it does not ship.

---

## Table of contents

0. [Current implementation map](#0--current-implementation-map)
1. [What shipped](#1--what-shipped)
2. [Phase history (completed)](#2--phase-history-completed)
3. [UI/UX Review steps (completed)](#3--uiux-review-steps-completed)
4. [Remaining](#4--remaining)
5. [Guardrails](#5--guardrails)

---

# 0 — Current implementation map

Matches `apps/web` today.

### Routes

| Route | Element | Status |
|-------|---------|--------|
| `/login`, `/signup`, `/forgot-password` | Auth | Shipped (local) |
| `/auth/callback`, `/logout`, `/denied` | Session edges | Shipped |
| `/install`, `/connect`, `/install/repos`, `/install/done`, `/install/demo`, `/install/error` | Install | Shipped |
| `/` | Overview | Shipped |
| `/repositories` | Repositories list | Shipped |
| `/repositories/:repoId` | Repository project page | Shipped |
| `/pull-requests` | Read-only PR index | Shipped |
| `/insights` | Trends + patterns | Shipped |
| `/settings` | Full settings | Shipped |
| `/repo/:repoId` | Redirect → `/repositories/:repoId` | Shipped |
| `/account` | Redirect → `/settings` | Shipped |

### Shell

- **AppShell** — sidebar (Overview · Repositories · Pull requests · Insights · Settings) + slim top bar + ⌘K + profile menu  
- **CommandPalette** — accelerator to routes / repos / settings  

### Shared UI

- Tokens in `styles.css` (near-black, bone, IBM Plex, hairlines)  
- `Button`, `Field`, `StateBlock`, `ConfidenceLine`, `VerdictRow`, `PatternCard`, `EmptyState`  
- `composeOverview` — client-side stream from repositories + per-repo history  
- Session + `memoryApi` + `MemoryOutlet` — keep  

### Data constraint (unchanged)

Cross-repo activity is **composed client-side**. Do not invent endpoints from the UI lane; escalate if composition fails product needs.

---

# 1 — What shipped

Two waves:

1. **Rethink rebuild (Phases 0–4)** — tokens, drop KPI heroes / body glow, Confidence line, command palette, install demo path, keyboard stream hooks. Early wave briefly used top-bar-only / Ledger naming.  
2. **UI/UX Review (Steps 1–6)** — restored familiar sidebar; Overview / Repositories / PRs / Insights / Settings; human terminology; repository as project page (no tabs).

**Live source of truth:** [`DEVREFRACT_UI_UX_REVIEW.md`](./DEVREFRACT_UI_UX_REVIEW.md).

---

# 2 — Phase history (completed)

Kept for archaeology. Do not re-run as open work.

| Phase | Intent | Outcome |
|-------|--------|---------|
| **0 Foundation** | Tokens, primitives, kill glow + KPI heroes | Done |
| **1 Experience shell** | Originally top-bar + ⌘K-only | Superseded by Review Step 2 (sidebar restored) |
| **2 Core experience** | Confidence narrative / stream | Evolved into Overview + composeOverview |
| **3 Onboarding** | Demonstrate-first | Done as “watching `{repo}`” |
| **4 Polish** | Motion / keyboard craft | Partially done; iterate as needed |

Original Phase 1 “remove sidebar” is **not** current product direction.

---

# 3 — UI/UX Review steps (completed)

| Step | Goal | Status |
|------|------|--------|
| 1 | Terminology + route aliases | Done |
| 2 | Sidebar shell | Done |
| 3 | Overview sections | Done |
| 4 | Repositories + Repository page | Done |
| 5 | Pull requests + Insights + Settings | Done |
| 6 | Onboarding + density polish | Done (iterate copy as needed) |

Verification still useful anytime:

- `pnpm --filter @devrefract/web typecheck`  
- Manual: login → install → each sidebar item → ⌘K → no Accept/Dismiss on web  

---

# 4 — Remaining

Not “rebuild IA again.” Product completion items:

| Item | Owner lane |
|------|------------|
| Stripe / billing beyond placeholder | Platform |
| List real repos from GitHub App installation on `/install/repos` | Platform |
| GitHub Check + comment craft parity | GitHub App UI |
| Richer PR metadata in memory reads (if needed) | Backend flag — don’t invent in UI |
| Keep design docs ↔ `apps/web` in sync | Design + Frontend |
| Experience folder inventory may lag | Experience docs (outside this folder) |

---

# 5 — Guardrails

- No new page unless it answers a question Overview / Repository / Insights / Settings / the PR cannot.  
- No count as headline; sentence-first.  
- Web never grows Accept / Dismiss.  
- No invented API endpoints from UI work.  
- If a change does not raise felt confidence or quality, cut it.  
- When IA docs and `apps/web` diverge, **fix the docs**.

---

*End of UI Implementation Strategy. Live Web IA: [`DEVREFRACT_UI_UX_REVIEW.md`](./DEVREFRACT_UI_UX_REVIEW.md).*
