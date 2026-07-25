# Phase G — Productization Audit

> **Status:** Audit complete · implementation not started  
> **Engine:** `0.11.0` · Catalog `1.5.0-security-domain`  
> **Date:** 2026-07-22  
> **Rule:** Do not redesign the engine. Do not add detectors. Expose existing intelligence.

---

## Verdict

The intelligence side (Understanding → Integrity → Plans → ChangeSets → Validate → Rollback) is mature enough to productize.

The product side is still a **post-merge memory shell** plus **GitHub Correct Accept**.

| Layer | Maturity |
|-------|----------|
| Engine intelligence | Strong |
| Persistence of Instances / Corrections / Outcomes | Present |
| Persistence of Plans / Understanding / ChangeSets / Restructure | Missing |
| GitHub action surface (Accept Correction) | Works |
| GitHub explanation surface (Plan / Security narrative) | Thin / missing |
| Web explanation surface (repo state / ordered plan) | Missing |

**Core problem:** Refract can answer “what is happening in this repository?” internally — users mostly see “patterns over time” and “Accept this Correct on GitHub.”

---

## 1. Current user experience

### Journey today

```text
Sign in (local session)
  → /install “Install GitHub App (local)” (session flag only)
  → pick demo repos (localStorage selectedRepos)
  → “watching {repo}”
  → Overview / Repositories / PRs / Insights (memory APIs)
  → Open PR on GitHub
  → Webhook → worker analyzeHead
  → Check + summary comment
  → Accept Correction / Dismiss on GitHub Check actions
  → Bot commit → Outcomes after merge
  → Confidence line / patterns on web
```

**Important disconnect:** Web “connected” is a **session flag**. Install does not reliably create store-backed repositories. UI connected ≠ analysis store truth unless webhooks/demos seed data.

### What developers can see

| Surface | Content |
|---------|---------|
| Overview | Lead sentence, ConfidenceLine, attention chips, recurring patterns, recent outcome rows |
| Repositories | List + Quiet / Fix ready / Needs judgment |
| Repository | Patterns, outcome history, protection hints (read-only) |
| Pull requests | **Merged outcome stream** — not live open PR review |
| Insights | Confidence + patterns |
| Settings | Local account / GitHub stubs / plan placeholder |
| GitHub PR | Verdict, instance titles/counts, Accept when Correct-ready |

### What is missing for the desired experience

- “Current state of your project” (Understanding summary)
- Ordered ImprovementPlan with priorities, why, impact, approval needs
- Security called out as integrity concerns (not buried as raw signature ids)
- Clear “what Refract can safely improve now” vs “manual remediation”
- ChangeSet / multi-file narrative before Accept
- Continuity: web explanation ↔ GitHub action on the same objects

### Where engine objects appear today

| Object | Product appearance |
|--------|--------------------|
| **ImprovementPlan** | **Nowhere** — computed in `analyzeHead`, kept in process memory, discarded by worker after Instances/Corrections persist |
| **Security findings** | Engine detects; Instances may persist + appear in generic PR comment lists; **no Security section**, weak/missing labels in `publishCopy.ts` |
| **ChangeSets** | Engine + optional `correction.changeSetId` / `files`; Accept can multi-file commit; **no product concept** (UI/API/comment/DB table) |
| **RestructurePlans** | Engine + smoke only — **nowhere in product** |
| **Understanding** | Engine-only on analyze result — **nowhere in product** |
| **Instances / Corrections** | DB + PR comment partial; web = attention chips only, no detail |
| **Outcomes / Confidence** | Web memory surfaces — **this is what the product actually ships** |

---

## 2. Existing product surfaces

### Web IA (shipped)

```text
Sidebar: Overview · Repositories · Pull requests · Insights · Settings
Accept / Dismiss: GitHub only (by design)
```

Sources: `apps/web/src/App.tsx`, `pages/memoryRoutes.tsx`, `docs/design/DEVREFRACT_PRODUCT_EXPERIENCE_RETHINK.md` (historical craft; IA superseded by UI UX review).

| Surface | Works | Missing | Elevate in Phase G |
|---------|-------|---------|-------------------|
| **Overview** | Memory lead + Confidence + attention | Live repo integrity / plan | Add “what needs attention now” from open Instances + Plan headline |
| **Repositories** | List + attention | Real install sync | Attention that distinguishes Correct-ready vs Security Advise |
| **Repository** | History + protection copy | Repo state / plan / open findings | **Primary home for ImprovementPlan + integrity summary** |
| **Pull requests** | Outcome index | Open PR detail / findings / plan | Open-PR rows linking to GitHub + plan snapshot |
| **Insights** | Trends | Domain facets | Security / architecture pattern facets (still Outcomes-based) |
| **Settings** | Local stubs | Real OAuth / App install | Later — not G.1 |
| **Install** | Local demo UX | Real App + ensureRepository | Bridge session → store (G.1 prerequisite) |
| **GitHub Check/comment** | Verdict + Accept | Plan section; security labels; ChangeSet narrative | **Highest-leverage G.1 publish change** |
| **Accept** | Correction Accept → bot commit → validate/rollback | Plan-step / Restructure Accept | G.2 after plan visibility |

### API today (`apps/api`)

| Route | Purpose |
|-------|---------|
| `GET /v1/memory/overview` | Outcomes aggregate |
| `GET /v1/memory/repositories` | Repo list + attention |
| `GET /v1/memory/repositories/:id/history` | Outcome rows |
| `GET /v1/memory/repositories/:id/merge-checks` | Protection hints |
| `GET /v1/memory/account` | Account stub |
| `POST /webhooks/github` | Ingest |

**No** plan, understanding, instance list, PR detail, ChangeSet, or Restructure endpoints.

### Worker today

`processAnalysisJob` persists:

- `instances`
- `corrections` (+ evidence)
- verdict + publish copy

It **ignores**:

- `result.improvementPlan`
- `result.understanding`
- `result.restructurePlans`

ChangeSet ids may sit on corrections in memory store; Supabase schema has **no** `improvement_plans` / `change_sets` / `restructure_plans` / understanding tables (`0001`–`0003` only).

### Shared types

Ready in ontology, unused by product memory reads:

- `ImprovementPlan`, `PlanStep`, `ChangeSet`, `RestructurePlan`, `Instance`, `CatalogDomain`

Web consumes only `Memory*` types (`packages/shared/src/memory/reads.ts`).

---

## 3. Product gap

### Desired experience

```text
Connect repository
  → Refract explains current project state
      (problems, security, structure, affected areas)
  → Ordered ImprovementPlan
      Priority N: problem · why · impact · action · approval
  → Safe Corrects / ChangeSets when Evidence allows
  → Human Accept → Validate → History
```

### Actual experience

```text
Connect (local demo)
  → Memory of past Outcomes + attention chips
  → On PR: verdict + scarce Correct Accept
  → After merge: Confidence / patterns
```

### Gap summary

| Desired | Gap |
|---------|-----|
| Explain repository state | Understanding not persisted or shown |
| Ordered plan | Plan computed then dropped |
| Security concerns | Domain exists; product treats all findings as generic signatures |
| “What can Refract safely improve?” | Only implied by Check Accept CTA |
| Human approval with context | Accept exists; Plan/ChangeSet context missing |
| History of improvements | Outcomes exist; Plan/ChangeSet history does not |

**Craft constraint (keep):** Do not turn Overview into a findings inbox or Sonar dashboard. Sentence-first, progressive depth, Accept remains on GitHub for production mutations.

---

## 4. Architecture recommendation

### Product concepts to add (reuse engine objects — do not duplicate)

| Concept | Backed by | Surface |
|---------|-----------|---------|
| **Repository integrity summary** | Understanding + open Instances (structural + security) | Repository page + PR comment lead |
| **Improvement Plan (visible)** | `ImprovementPlan` / `PlanStep` | Repository + PR comment section + API |
| **Actionable vs manual** | `Act` + ready Corrections / ChangeSets | Plan step badges |
| **Change preview** | `ChangeSet` / Correction files | GitHub comment depth + optional web expand |
| **Approval** | Existing Accept (Correction); later PlanStep Accept | GitHub Check actions |
| **Validation / Rollback** | Existing ValidationRecord path | Already on Accept |
| **Improvement history** | Outcomes + (new) plan/changeset completion events | Insights / Repository history |

### What not to invent

- Separate Security product or Security dashboard pillar
- Parallel “findings” ontology
- Web Accept buttons in G.1 (preserve GitHub-as-action)
- New detectors / trust-law changes
- Generative rewrite UX

### Persistence (minimum)

1. Store latest `ImprovementPlan` (+ steps) per analysis run / PR HEAD.  
2. Optionally store a compact Understanding snapshot (domains, ownership unknowns, blast highlights) — not full graph dump.  
3. Persist ChangeSet metadata when Corrections carry `changeSetId` (and multi-file payload).  
4. Extend memory read models — do not create a second intelligence pipeline.

### Publish contract (GitHub)

Extend `buildPublishCopy` to include:

1. Short integrity lead (counts by domain: structural / security / architecture — not vanity KPI).  
2. Top PlanSteps (ordered) with Act + risk.  
3. Human labels for Security Signatures.  
4. Correct-ready steps → existing Accept actions (no new silent apply).

---

## 5. Data flow (target)

```text
Engine analyzeHead
  → instances, corrections, understanding, improvementPlan, restructurePlans
       ↓
Worker persist (extend)
  → instances, corrections, evidence, verdict
  → improvement_plan (+ steps)
  → optional understanding_snapshot
  → change_set rows when present
       ↓
Publish
  → Check + PR comment (verdict + plan section + security labels)
       ↓
API memory / plan reads
  → Web Repository overview + plan visibility
       ↓
User reads explanation (Web and/or GitHub)
       ↓
User Approves on GitHub (Accept Correction / later Plan step)
       ↓
apply_correction → ChangeSet/files → bot commit
       ↓
Project Validation → Deliver | Rollback
       ↓
Outcomes + history_events → Insights / Confidence
```

**Division of labor (unchanged):**

- **GitHub** = act now (Accept / Dismiss)  
- **Web** = understand over time (state, plan, history)

---

## 6. Implementation order

### Phase G.1 — Must build first

Goal: users can **see** the intelligence already computed.

1. **Stop dropping Plans in the worker** — persist `ImprovementPlan` (+ PlanSteps) with the analysis run.  
2. **Extend publish copy** — Plan section + Security signature labels; still Advise-first; Accept only for ready Corrects.  
3. **API read** — e.g. plan for PR/repo latest run; extend `Memory*` carefully or add thin plan DTOs from shared ontology.  
4. **Repository page: Plan + integrity summary** — ordered steps, why, impact/risk, Act (Correct-ready vs manual).  
5. **Wire install → ensureRepository** enough that “watching” matches store data (otherwise product lies).

Exit G.1:

- A developer can open a repo/PR and answer: *what’s wrong, what first, why, what Refract can safely fix.*  
- No new detectors. Trust model unchanged. Accept still on GitHub.

### Phase G.2 — Important later

1. Open PR detail on web (instances + plan snapshot + deep link to GitHub).  
2. ChangeSet narrative in comment / web expand (files touched, blast).  
3. Durable ChangeSet tables + Supabase parity for multi-file fields.  
4. Plan-step Accept / Restructure Accept job types (still GitHub-gated).  
5. Insights facets by catalog domain (security vs structural).  
6. Understanding snapshot on Repository (“affected areas / ownership unknowns”).

### Future — Not needed now

- Web Accept / Dismiss UI  
- Security dashboard pillar  
- Full Restructure cockpit  
- Real-time collaborative plan editing  
- Manager digests / email products  
- CVE / dependency scanner surfaces  
- Redesigning ConfidenceLine or Auth redesign as a G blocker

---

## Missing pieces checklist

| # | Gap | Blocks |
|---|-----|--------|
| 1 | Worker discards ImprovementPlan / Understanding / Restructure | All plan UX |
| 2 | No DB tables for plans / changesets / understanding snapshots | Durability |
| 3 | No API to read plans | Web |
| 4 | `publishCopy` has no plan section; Security labels incomplete | GitHub explanation |
| 5 | Web is Outcomes-only | “Current state” story |
| 6 | Session install ≠ store repos | Honest onboarding |
| 7 | No Plan/ChangeSet Accept identifiers | G.2 execution loop |
| 8 | Supabase correction multi-file / change_set_id schema lag | Production multi-file |

---

## Principles for Phase G implementation

1. **Explain before changing** — Plan visibility before new Accept kinds.  
2. **Evidence before action** — show Evidence / uncertainty on steps; never hide Advise.  
3. **Human approval** — production mutations stay Accept-gated on GitHub.  
4. **Safe changes only** — productize scarce Corrects; do not invent Corrects in UI.  
5. **Never hide uncertainty** — StateBlock honesty; ownership unknown stays visible.  
6. **Reuse engine objects** — `ImprovementPlan`, `Instance`, `ChangeSet` are the source of truth.

---

## Recommended architecture sketch

```text
                    ┌─────────────────────┐
                    │   Intelligence      │
                    │   Engine 0.11.0     │
                    └──────────┬──────────┘
                               │ analyzeHead result
                               ▼
                    ┌─────────────────────┐
                    │ Worker persist +    │
                    │ publish (G.1)       │
                    └──────────┬──────────┘
                               │
              ┌────────────────┼────────────────┐
              ▼                ▼                ▼
        AnalysisStore    GitHub Check/     Memory / Plan
        (+ plans)        Comment           API reads
                               │                │
                               │                ▼
                               │         Web Repository
                               │         Plan + integrity
                               ▼
                        Accept Correction
                               │
                               ▼
                        ChangeSet apply
                               │
                               ▼
                        Validate / Rollback
                               │
                               ▼
                        Outcomes → Insights
```

---

## Success criteria for Phase G (overall)

Phase G is successful when a real user can say:

> “Refract showed me the state of this repository, what to fix first, why it matters, and what it can safely change — and I approved those changes on GitHub.”

Not when:

> “Refract found N issues.”

---

## G.1 status (2026-07-22)

**Shipped:** ImprovementPlan persistence, API plan/integrity, Repository page explanation, PR plan + security sections.

**Still open for G.2:** Plan-step Accept, Understanding snapshot tables, ChangeSet product narrative, install→store honesty bridge.
