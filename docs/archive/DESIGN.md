# Refract — UI Design Specification

> Version: 1.0 — Project shell revamp  
> Language: EN (product + codebase)  
> Status: Source of truth for UI/UX implementation

---

## Document map

| Document | Role |
|----------|------|
| [`REFRACT_CORE.md`](./REFRACT_CORE.md) | Product + pipeline + API contract |
| [`ALIGNMENT_CHECKLIST.md`](./ALIGNMENT_CHECKLIST.md) | Backend implementation status |
| **This file** | UI information architecture, screens, components, tokens, motion |
| Root `DESIGN.md` | **Removed** — superseded by this file |

**Scope:** Visual and interaction revamp. **Architecture unchanged:** React app, routing layer, API, Workspace/Project shells, Supabase auth.

**Out of scope (this phase):** Workspace shell deep redesign (visual token pass only).

---

## Locked product decisions

| Decision | Value |
|----------|--------|
| Brand accent | `#6366F1` (Refract indigo) |
| Transforms layout | 3 columns: Inbox · Review · Run |
| Sidebar width | 220px expanded · 52px collapsed |
| Design reference | Linear app (surfaces, density, popovers, accordions) |
| Doc language | EN |

---

## Design principles

1. **Pipeline on one surface** — Detect → Deliver happens on Transforms without page hops.
2. **Proposal-first** — Primary unit is `Proposal`, not legacy `Issue` rows.
3. **Events with cause** — Monitor/Insights show *what changed on which commit*, not vanity scores.
4. **Linear calm** — Small type, generous whitespace, hairline borders, soft motion.
5. **Accent sparingly** — `#6366F1` for primary actions, active nav, in-progress pipeline steps, links.
6. **Keyboard-native** — Power users: `j/k`, accept/reject, `⌘K` command palette.

---

## Design tokens

Dark mode is canonical. Light mode is a later phase.

### Surfaces

| Token | Value | Usage |
|-------|-------|--------|
| `bg.base` | `#0a0a0a` | App canvas |
| `bg.sidebar` | `#0c0c0c` | Project sidebar |
| `bg.elevated` | `#141414` | Cards, panels |
| `bg.popover` | `#161616` | Dropdowns, popovers |
| `bg.hover` | `#1a1a1a` | Row / nav hover |
| `bg.active` | `#222222` | Selected nav / row |

### Borders

| Token | Value |
|-------|-------|
| `border.subtle` | `rgba(255,255,255,0.06)` |
| `border.default` | `rgba(255,255,255,0.09)` |
| `border.strong` | `rgba(255,255,255,0.12)` |

### Text

| Token | Value |
|-------|-------|
| `text.primary` | `#ededed` |
| `text.secondary` | `#8a8a8a` |
| `text.tertiary` | `#555555` |
| `text.link` | `#6366F1` |

### Brand accent

| Token | Value |
|-------|-------|
| `accent` | `#6366F1` |
| `accent.hover` | `#5558E3` |
| `accent.muted` | `rgba(99, 102, 241, 0.12)` |
| `accent.ring` | `rgba(99, 102, 241, 0.35)` |
| `on.accent` | `#ffffff` |

### Semantic

| Token | Value |
|-------|-------|
| `success` | `#22c55e` |
| `warning` | `#f59e0b` |
| `error` | `#ef4444` |

### Typography

- **Font:** `Inter, system-ui, -apple-system, sans-serif`
- **Mono:** `ui-monospace, SFMono-Regular, Menlo, monospace` — paths, SHAs, proposal IDs only

| Role | Size | Weight | Line height |
|------|------|--------|-------------|
| Page title | 15px | 500 | 1.3 |
| Body / nav | 13px | 400 / 500 active | 1.45 |
| Caption / meta | 11–12px | 400 | 1.4 |
| Section label | 11px | 500 | 1.3 — uppercase optional, prefer muted caption |

### Radius

| Token | Value |
|-------|-------|
| `radius.sm` | 6px — nav items, inputs, buttons |
| `radius.md` | 8px — cards |
| `radius.lg` | 10–12px — popovers, modals |
| `radius.pill` | 9999px — tabs, badges |

### Shadows (floating only)

```css
--shadow-popover: 0 8px 32px rgba(0,0,0,0.45), 0 0 0 1px rgba(255,255,255,0.06);
--shadow-modal: 0 24px 64px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.06);
```

No shadows on sidebar, list rows, or static cards — borders only.

### Motion

| Pattern | Duration | Easing |
|---------|----------|--------|
| Hover / color | 150ms | `cubic-bezier(0.4, 0, 0.2, 1)` |
| Accordion height | 200ms | same |
| Sidebar collapse | 180ms | same |
| Popover enter | 150ms | opacity + translateY(4px → 0) |

No bounce, no spring.

---

## Primitive components

Replace existing `components/ui/*` and token usage in `index.css` during implementation.

| Primitive | Notes |
|-----------|--------|
| `Button` | primary (accent fill), secondary (border), ghost |
| `IconButton` | 28×28, radius.sm |
| `NavItem` / `NavSubItem` | 28px height, 13px text |
| `NavGroup` | Accordion trigger + chevron |
| `Popover` / `DropdownMenu` | shadow-popover, keyboard nav |
| `Tabs` | Pill style (Linear Issues header) |
| `Badge` | severity, refactor type, count |
| `Toggle` | small switch for gate mode |
| `SegmentedControl` | optional view switcher |
| `EmptyState` | icon + title + one CTA |
| `Skeleton` | list rows, diff placeholder |
| `Toast` | bottom-right, subtle |
| `SplitPane` | resizable columns on Transforms |
| `DiffViewer` | unified diff + hunk checkboxes |
| `PipelineStepper` | vertical 7-step status |
| `CommandPalette` | `⌘K` global |

---

## Shells

### Workspace shell

Minimal change: apply new tokens to existing pages (Projects, Billing, Settings, MCP).

### Project shell

```
┌──────────────────┬──────────────────────────────────────────────────┐
│ Sidebar 220px    │ Topbar                                           │
│ (52px collapsed) ├──────────────────────────────────────────────────┤
│                  │ Main surface                                     │
│                  │                                                  │
│ [◀ collapse]     │                                                  │
└──────────────────┴──────────────────────────────────────────────────┘
```

**Topbar:** breadcrumb · branch · scan status pill · GitHub link · rescan · `⌘K` · user menu

**Main:** zero padding on edges for list-heavy pages; 24px padding for settings forms.

---

## Project sidebar

### Structure

```
Transforms                    ← direct link (no children)
Security                    ▾
  Findings
  Gate
Insights                    ▾
  Feed
  Drift
  Alerts
Integrations                ▾
  MCP
  CLI
Settings                    ▾
  Guidelines
  Repo
  Danger
```

### Accordion rules (Linear Teams pattern)

1. **Exclusive open:** expanding Security closes Insights, Integrations, Settings.
2. **Transforms** never expands — single top-level item with icon.
3. **Active sub-item** → parent group forced open + child gets `bg.active`.
4. **Chevron** on group header; rotates 90° when open (200ms).
5. **Badges** (11px mono, tertiary): Transforms = pending proposals; Security = critical findings; Insights = unread alerts.

### Collapse toggle

- Footer button collapses sidebar **220px → 52px** (180ms).
- Collapsed: icons only; **hover flyout** shows sub-items for groups.
- Transforms icon always visible; tooltip on hover.

### Header block

- Back to Workspace
- Project name (truncate)
- Branch (mono 11px)
- Scan dot: green idle · amber pulse scanning

### Route map

| Nav | Path |
|-----|------|
| Transforms | `/dashboard/project/:id/transforms` |
| Security › Findings | `.../security/findings` |
| Security › Gate | `.../security/gate` |
| Insights › Feed | `.../insights/feed` |
| Insights › Drift | `.../insights/drift` |
| Insights › Alerts | `.../insights/alerts` |
| Integrations › MCP | `.../integrations/mcp` |
| Integrations › CLI | `.../integrations/cli` |
| Settings › Guidelines | `.../settings/guidelines` |
| Settings › Repo | `.../settings/repo` |
| Settings › Danger | `.../settings/danger` |

### Legacy redirects

| Old | New |
|-----|-----|
| `issues`, `queue`, `fixes`, `refactor` | `transforms` |
| `monitor`, `overview`, `timeline` | `insights/feed` |
| `settings` | `settings/repo` |

---

## Screen specifications

### 7.1 Transforms ★ (primary surface)

**Goal:** Full pipeline on one page — detect → propose → approve → execute → test → document → deliver PR.

**Layout:** 3-column workbench with `SplitPane`.

```
┌─────────────────┬──────────────────────────────┬─────────────────┐
│ A. Inbox        │ B. Review                    │ C. Run          │
│ ~280px          │ flex                         │ ~320px          │
└─────────────────┴──────────────────────────────┴─────────────────┘
```

#### Responsive

| Viewport | Behavior |
|----------|----------|
| ≥1280px | 280 · flex · 320 (resizable) |
| 1024–1279px | 240 · flex · 280 |
| 768–1023px | Inbox + Review; Run = drawer / bottom sheet ("Pipeline" pill) |
| <768px | Stack: list → full-screen review → FAB opens Run sheet |

#### A. Inbox (left)

- **Toolbar:** pill tabs `All` · `Pending` · `Accepted` · `Executed` · `Rejected`
- **View options popover:** group by File · Refactor type · Severity (Linear-style)
- **Row:** status dot · proposal ID (mono) · title · severity chip · file path (muted)
- **Hover:** checkbox + quick Accept / Snooze
- **Multi-select:** bulk accept/reject bar slides up
- **Empty:** "Run scan" CTA + last push delta mini-card
- **API:** `GET /api/pipeline/proposals`, `GET /api/pipeline/issues`, `POST /api/analysis/rescan`

#### B. Review (center)

- **Header:** refactor type badge · breaking risk · confidence · affected files
- **Rationale:** collapsible, 2 lines default
- **DiffViewer:** unified diff, hunk checkboxes, syntax highlight
- **Actions:** Accept selected hunks · Accept all · Reject · Snooze · Modify (modal editor)
- **Keyboard:** `j/k` navigate · `a` accept · `r` reject
- **API:** `POST /api/pipeline/approve`, `POST /api/analysis/decision`

#### C. Run (right)

Vertical **PipelineStepper** (7 steps):

```
① Detect      ② Propose     ③ Approve
④ Execute     ⑤ Test        ⑥ Document
⑦ Deliver
```

Each step: icon + label + status (pending · active · done · failed). Expandable detail:

| Step | UI | API |
|------|-----|-----|
| Execute | Preview / Execute buttons | `POST /api/pipeline/execute` |
| Test | pass/fail/skip chips | from deliver pipeline |
| Document | changelog summary | execution artifact |
| Deliver | Create PR → link | `POST /api/pipeline/deliver` |

**Safety gate card:** typecheck · tests · secrets — green/red/gray chips.

**Policy block banner** when govern policy blocks merge.

**Free tier:** Deliver disabled + upgrade popover.

#### End-to-end flow (single session)

1. Land on Transforms → inbox shows pending proposals post-scan.
2. Select row → diff loads in Review.
3. Accept hunks → row moves to Accepted; stepper step ③ updates.
4. Run pipeline in panel C → execute → test → document (sequential, inline status).
5. Deliver PR → toast with GitHub link; row → Executed.

#### Components

`TransformsPage`, `TransformsToolbar`, `ProposalInbox`, `ProposalRow`, `ProposalReview`, `DiffViewer`, `HunkList`, `PipelineRunPanel`, `PipelineStep`, `SafetyGateCard`, `PolicyBlockBanner`

---

### 7.2 Security › Findings

**Goal:** Review and triage security findings.

- Grouped list by severity (Critical first, expanded by default).
- Row: severity · type · file:line · title · status
- **Detail flyout** (not new page): description, mitigation, CVE
- Filter popover: severity, type, open/resolved
- **API:** `GET /api/security?projectId=`

**Empty:** "No findings — last scan clean" + link to rescan.

---

### 7.3 Security › Gate

**Goal:** Configure gate mode and exceptions.

- Mode segmented control: **Alert** vs **Block**
- Rules summary (from govern policies)
- Exceptions table: path · rule · justification · expires · approved by
- Last PR status indicator (GitHub check mockup)
- **API:** govern bundle `securityGate`, `GET /api/govern?projectId=`

---

### 7.4 Insights › Feed

**Goal:** Commit-level narrative (not a score dashboard).

- Timeline cards per commit:
  - author · sha · relative time · agent badge (Cursor/Claude/human)
  - delta line: "▲ 3 issues · ⚠ 1 security · quality −2"
  - expand: files changed, issue breakdown
- **API:** `GET /api/monitor/feed`, `GET /api/monitor/push-delta`

**Empty:** "Waiting for first push" + webhook setup link in Settings › Repo.

---

### 7.5 Insights › Drift

**Goal:** Actionable drift alerts.

- List from `drift_alerts`
- Row: type · severity · message · date
- CTA: **Fix in Transforms** (deep link with file filter)
- **API:** feed includes `alerts[]`

---

### 7.6 Insights › Alerts

**Goal:** Notification channels + history.

- Form: webhook URL · Slack webhook URL (stored in `settings` keys)
- Test notification button
- Recent alerts log (from pipeline dispatch)
- **API:** settings upsert; alerts fire from scan (backend)

---

### 7.7 Integrations › MCP

- API keys list · create · revoke
- Usage meter (free tier daily limit)
- Copy MCP config JSON for Cursor
- **API:** `/api/mcp?action=keys|usage`

---

### 7.8 Integrations › CLI

- Auth status indicator
- `refract auth login` flow explanation
- Command cheatsheet (copy buttons)
- Env vars: `REFRACT_API_TOKEN`, `REFRACT_PROJECT_ID`

---

### 7.9 Settings › Guidelines

- Tabs: **Repo** (read-only `.refract/guidelines.json`) · **Org** (editable if admin)
- JSON editor with validation
- "Suggested from repo" panel
- **API:** `GET/POST /api/govern`

---

### 7.10 Settings › Repo

- Connected repo · branch selector
- Webhook status · quality gate score slider
- Rescan button · disconnect GitHub

---

### 7.11 Settings › Danger

- Delete project · disconnect repo
- Typed confirmation modal (Linear logout pattern)
- Red accent on destructive button only

---

## Shared UX patterns (from Linear)

| Pattern | Usage |
|---------|--------|
| Pill tabs | Inbox filters, security tabs |
| View options popover | Group by, display properties |
| Row hover + reveal checkbox | Proposal list |
| Menu with shortcuts right-aligned | User menu, view menu |
| Help `?` bottom-left | Docs + changelog timeline |
| Empty states | One sentence + one CTA |
| Upgrade gate | Popover, not modal wall |

---

## Component tree

```
ProjectLayout
├── ProjectSidebar (220px / 52px)
│   ├── SidebarHeader
│   ├── NavTransformsItem
│   ├── NavAccordionGroup ×4
│   └── SidebarCollapseToggle
├── ProjectTopbar
└── ProjectMain
    ├── TransformsPage ★
    ├── SecurityFindingsPage / SecurityGatePage
    ├── InsightsFeedPage / DriftPage / AlertsPage
    ├── IntegrationsMcpPage / CliPage
    └── SettingsGuidelinesPage / RepoPage / DangerPage
```

**Shared molecules:** `SeverityChip`, `RefactorTypeBadge`, `AgentBadge`, `CommitDeltaCard`, `ScanStatusPill`, `UpgradeGate`

---

## Keyboard shortcuts (Project shell)

| Key | Action |
|-----|--------|
| `⌘K` | Command palette |
| `j` / `k` | Next / prev proposal (Transforms) |
| `a` | Accept (Transforms, review focused) |
| `r` | Reject |
| `Esc` | Close flyout / drawer |

---

## Implementation phases

| Phase | Deliverable |
|-------|-------------|
| **P0** | New tokens in CSS · ProjectSidebar accordion · Transforms 3-col workbench |
| **P1** | Security (Findings + Gate) · Insights Feed |
| **P2** | Insights Drift/Alerts · Integrations · Settings |
| **P3** | Workspace token pass · motion polish · command palette |

**Do not start P0 until this doc is approved.**

---

## Acceptance criteria (UI)

- [ ] Sidebar matches nav tree + accordion + collapse
- [ ] Transforms completes approve → execute → PR without route change
- [ ] All screens consume pipeline/govern/security/monitor APIs (not legacy issue-only hooks)
- [ ] Accent `#6366F1` only on primary/active states
- [ ] Responsive collapse rules work at 768px and below
- [ ] Legacy URLs redirect per table above

---

## Appendix: API quick reference by screen

| Screen | Endpoints |
|--------|-----------|
| Transforms | `/api/pipeline/proposals`, `/issues`, `/approve`, `/execute`, `/deliver`, `/analysis/rescan` |
| Security | `/api/security`, `/api/govern` |
| Insights | `/api/monitor/feed`, `/push-delta`, `/timeline`, `/export` |
| Integrations | `/api/mcp`, CLI docs only |
| Settings | `/api/govern`, project settings, webhooks |
