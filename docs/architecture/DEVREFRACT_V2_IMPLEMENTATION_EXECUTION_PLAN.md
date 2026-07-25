# DevRefract V2 — Implementation Execution Plan

> **Status:** Official · Tech Lead execution plan  
> **Audience:** Engineering (small team)  
> **Authority:** Subordinate to product constitution, `docs/architecture/*`, stack freeze, and Design System. Does not redefine product law.  
> **Scope:** Phased build order, dependencies, completion criteria, risks. **No tickets dump. No code in this file.**

**Philosophy:** Simple outside, deep inside.  
**Guiding question for every phase:**

> *Does this phase move DevRefract closer to analyzing a real Pull Request and protecting a merge?*

If not, the work is secondary or out of scope for V2.

---

## 0. Architectural center (reminder)

```text
                    DEVREFRACT
                         │
              Intelligence Engine
                         │
           ┌─────────────┴─────────────┐
           │                           │
      GitHub App                   Web App
     (action UI)                 (product UI)
                         │
              Backend (api + worker + db)
```

**Ecosystem law:** GitHub App and Web App are **paired first-class UIs**. Default Accept/Dismiss stays on the PR; Web still requires full product UX (Login → install → memory → account) at Linear/Vercel craft — see [`../experience/WEB_APP_SCREEN_INVENTORY.md`](../experience/WEB_APP_SCREEN_INVENTORY.md). A thin shell is **not** Web UI done.

DevRefract is **not** a generic SaaS. Do not build vanity dashboards or marketing platforms before the PR immune loop works — but do **not** treat Web as optional or “later if needed.”

---

## 1. Sequencing law

```text
Phase 0  Foundation
    ↓
Phase 1  Engine foundation
    ↓
Phase 2  GitHub PR analysis          ← first functional product
    ↓
Phase 3  Corrections + merge loop    ← protects merge for real
    ↓
Phase 4  Web App (product UI + memory)   ← not “shell = done”
    ↓
Phase 5  Polish (reliability + both UIs)
    ↓
Phase 6  Launch readiness            ← ops / secrets onboarding
```

### Do not invert

| Forbidden early | Why |
|-----------------|-----|
| Web Confidence before Outcomes | Fake trust |
| Accept before Evidence / Correct readiness | Unsafe Correct |
| Fancy vanity charts before honest Check **and** honest Web empty states | Wrong center of gravity |
| Declaring Web UI done without screen inventory closed | Shell ≠ product |
| Microservices before Engine + PR loop | Premature complexity |
| Large Signature catalog before 2–3 stable ones | Quality collapse |

```mermaid
flowchart LR
  P0[Phase0_Foundation] --> P1[Phase1_Engine]
  P1 --> P2[Phase2_GitHub_MVP]
  P2 --> P3[Phase3_Corrections]
  P3 --> P4[Phase4_Web_Memory]
  P4 --> P5[Phase5_Polish]
```

---

## 2. What must exist first (anti-rework)

1. **Monorepo + `packages/shared` ontology** — one vocabulary everywhere.  
2. **Minimal database** aligned to conceptual schema — **no score tables**.  
3. **Engine that emits Instances** — before rich GitHub copy or Web UI.  
4. **Webhook → worker → Engine → Check + Comment** — before Web App.  
5. **Evidence + Correct + Accept** — before Overview/Confidence.  
6. **Outcomes on merge** — before any Confidence narrative.

---

## 3. Definitions of “done enough”

| Milestone | Meaning | Phase exit |
|-----------|---------|------------|
| **First functional product** | Install → PR open/sync → analysis → **Verdict + Check + one comment** on a real React/TS PR (fail-closed) | **End of Phase 2** |
| **Immune loop that protects merge** | + Correction ready → Accept on GitHub → bot commit → revalidate → Outcomes on merge | **End of Phase 3** |
| **Web product UI (memory)** | Closed screen inventory + Design System craft: Login → install → Overview / Repos / History / Account — not a findings inbox | **End of Phase 4** (Supabase email/password + install gate) |
| **MVP hardened** | Reliable PR loop + honest copy on **both** GitHub and Web UIs; no vanity metrics | **End of Phase 5** (engineering loop + Web path; billing / live Accept polish remain) |

---

## 4. What can wait

| Item | Wait until |
|------|------------|
| Web Overview / Confidence UI | After Outcomes (Phase 3+) |
| Full Design System implementation in Web | Phases 4–5 |
| Full Signature catalog (all v1 IDs) | After 2–3 Signatures are stable |
| Perfect Enforced detection | Thin in Phase 2; harden in 3–5 |
| Generative Correct / LLM findings | Out of V2 core |
| Billing, marketing sites, multi-host, microservices | Out of this plan |

---

# Phase 0 — Foundation

### Objective

Stand up the monorepo, stable contracts, and minimal database/job spine so later phases share one ontology and clean boundaries.

### Why this phase exists

Without frozen package boundaries and shared types, apps invent parallel cosmologies and the Engine stops being a single moat. This phase prevents the most expensive rework.

### Systems involved

- Workspace tooling  
- `packages/shared`  
- `packages/database`  
- Skeleton apps: `api`, `worker`, `web`  
- Skeleton packages: `engine`, `github`  

### Structure created

```text
devrefract/
  apps/{web,api,worker}          # empty/thin entrypoints
  packages/{engine,github,database,shared}
  docs/                          # already exists (product + architecture)
  migrations (minimal entities + jobs queue)
```

Minimal data entities (no vanity):

- Installation · Repository  
- Job / webhook_events (durable queue)  
- Stubs or first cuts of PullRequest / AnalysisRun as needed for later phases  
- **No** health_score / quality gauge tables  

### Completion criteria

- [x] Monorepo typechecks  
- [x] Ontology types live only in `packages/shared`  
- [x] Import/dependency rules from Repository Structure are respected  
- [x] No score/health tables as product truth  
- [x] Apps/packages exist as wiring, not product UI  

**Phase 0 landed:** workspace `apps/*` + `packages/*`, foundation migration `supabase/migrations/0001_foundation.sql`.
### Risks

| Risk | Mitigation |
|------|------------|
| Over-modeling Organization / billing | Keep org thin or defer |
| Building rich Web UI in “skeleton” | Empty shell only |
| Inventing score columns “for later” | Forbidden — schema follows architecture docs |

### Out of scope this phase

Product Web pages · GitHub App live · Engine detection · marketing.

---

# Phase 1 — Engine foundation

### Objective

Make `packages/engine` real: parse TypeScript/TSX, build structural understanding + code graph, emit first Signature-linked **Instances** with **Act**.

### Why this phase exists

GitHub and Web are worthless without proprietary intelligence. The Engine is the product moat. Detection must exist before we speak on a PR.

### Systems involved

- `packages/engine` (parsing, structural, graph, detection, signatures, instances)  
- Fixture React/TS repos for tests  
- `packages/shared` contracts  

### Structure created

- Engine pipeline through **Instance creation**  
- Small Signature catalog (start with **2–3** high-value Signatures, e.g. fetch-in-component, effect-deps-gap)  
- Internal analysis entrypoint / tests on fixtures  
- Explicit: **no LLM Instance creation**  

### Completion criteria

- [x] Engine analyzes a fixture HEAD and emits Instances with `signature_id` + Act  
- [x] Detectors are internal; product vocabulary is Signatures  
- [x] Replay-ish tests: same fixture ⇒ stable Instance set  
- [x] LLM does not create findings  
- [x] Engine has **no** GitHub or DB I/O imports  

### Risks

| Risk | Mitigation |
|------|------------|
| Shipping all catalog Signatures at once | Cap at 2–3 until stable |
| Commodity lint creep | Admission test; ESLint-class stays out |
| Coupling Engine to GitHub/DB | Enforce package import rules |

### Out of scope this phase

Full Correct transforms · GitHub publish · Web UI · generative Correct.

---

# Phase 2 — GitHub PR analysis

### Objective

Wire **Install → webhook → API enqueue → worker → Engine → Verdict → Check + one Comment** on real pull requests.

### Why this phase exists

DevRefract is PR-first. First value must appear where developers already work. This phase delivers the **first functional product**.

### Systems involved

- `apps/api` (webhook verify + fast ACK + enqueue)  
- `apps/worker` (claim, clone, run Engine, persist, publish)  
- `packages/github` (auth, checks, comments)  
- `packages/engine`  
- `packages/database`  

### Structure created

- GitHub App installation binding  
- Job claim/lease loop  
- Persist AnalysisRun / Instances / Verdict  
- Check: pending (“Analyzing…”) → terminal Verdict language (**no scores**)  
- Single idempotent PR summary comment  
- InstallState = **Installed** (Enforced detection may be thin; copy must not lie)  

### Completion criteria

- [x] Opening/syncing a PR triggers analysis and publishes Check + one comment  
- [x] Healthy path is quiet; incomplete analysis never Healthy  
- [x] Webhook HTTP path stays fast (work in worker)  
- [x] Developer understands Verdict **without leaving GitHub**  
- [x] No score language in Check/comment  

### Risks

| Risk | Mitigation |
|------|------------|
| Running full scan on webhook request | ACK + enqueue only |
| Comment spam / duplicates | Idempotent upsert keyed in DB |
| Saying “protected” when only Installed | G7 copy rules |
| Serverless timeout mid-scan | Pending honesty; worker suitable for long jobs |

### Out of scope this phase

Accept / bot commit · Web Overview · Perfect Enforced · large Signature expansion.

### Milestone

**First functional product achieved at Phase 2 exit.**

---

# Phase 3 — Corrections and merge protection loop

### Objective

Ship scarce **safe Corrections**, **Evidence** grades, **Accept/Dismiss** on GitHub, **bot commit**, **revalidation**, and **Outcomes** on merge.

### Why this phase exists

Detection without trustworthy Correct (or honest Advise) recreates review bots. Accept → commit → revalidate is the trust loop that actually protects the merge.

### Systems involved

- `packages/engine` transforms + validation  
- Decision paths in `api` / worker  
- `packages/github` bot commits  
- Outcome + HistoryEvent writers  
- Gate/Posture composition (Balanced default; Enforced-aware copy)  

### Structure created

- Correction + Evidence persistence  
- Descend Act when Evidence/C8 fails  
- Accept / Dismiss on PR (no Web required)  
- Bot commit + full revalidation job  
- Draft / fork / no-commit degradation  
- Merge attribution: Avoided / Shipped / Neutral  

### Completion criteria

- [x] Ready Correction can be Accepted on GitHub without Web  
- [x] Bot commit lands; revalidation refreshes Verdict  
- [x] Failed apply never narrated as “applied”  
- [x] Advise has no Accept CTA  
- [x] Merge writes Outcomes  
- [x] “Merge blocked” copy only when Enforced  

### Risks

| Risk | Mitigation |
|------|------------|
| Unsafe Correct | Blast rules; maintain≠author; Evidence fail-closed |
| Accept on Advise | Hard gate in Decision service |
| Force-push / bot merge | Forbidden by contract |
| Race: new push mid-Accept | Invalidate stale Corrections |
| Wrong Enforced copy | Detect required check; fail-safe to Installed language |

### Out of scope this phase

Web Confidence UI · generative Correct · exception catalogs.

### Milestone

**Immune loop that protects merge achieved at Phase 3 exit.**

---

# Phase 4 — Web App (product UI + memory)

### Objective

Ship the **Web product UI** as a first-class half of the ecosystem: auth, install, **Overview**, **Repositories**, **Repository History**, **Merge Checks**, **Account** — Design System craft (Linear/Vercel bar), not a findings dashboard and not a wiring shell.

### Why this phase exists

Trust over time cannot fit in a single PR. Web answers whether AI-speed change is getting safer — using **Outcomes**, not scores — and is where users log in, install, and return for memory.

### Systems involved

- `apps/web` (React + Vite + TS)  
- API read models  
- Design System contract (dark-first, quiet, product vocabulary)  
- [`../experience/WEB_APP_SCREEN_INVENTORY.md`](../experience/WEB_APP_SCREEN_INVENTORY.md)  
- Outcomes / HistoryEvent data from Phase 3  

### Structure created

- **Full screen map closed** (Login → install → memory → account) before claiming UI done  
- Auth + repository list (InstallState, attention)  
- Repository History  
- Overview Confidence narrative + Avoided vs Shipped (**cold start honest**)  
- Merge Checks / Posture / Require check CTA  
- Account (profile / billing / integrations as utility)  
- Tiny nav: Overview · Repositories · Account  

### Completion criteria

- [x] Default Accept stays on GitHub (Web never required for Accept)  
- [x] Overview uses Outcomes only — no gauges  
- [x] Cold start empty state is honest (N&lt;5)  
- [x] No findings inbox as home  
- [x] Vocabulary: Verdict / Signature / Outcome  
- [x] **Screen inventory closed** — [`WEB_APP_SCREEN_INVENTORY.md`](../experience/WEB_APP_SCREEN_INVENTORY.md)  
- [x] **Design System craft applied** in `apps/web` (tokens, motion, Linear/Vercel bar — iterate)  
- [x] Auth + Install Web path (Supabase email/password; GitHub App install gate)  
- [x] Loading / empty / error / offline states on memory surfaces  

> **Honest status:** Phase 4 Web product UI path is implemented (Supabase Auth → Install gate → Memory). GitHub OAuth is **not** planned. Stripe billing remains deferred.

### Risks

| Risk | Mitigation |
|------|------------|
| Becoming a metrics dashboard | Design System + one-question screens |
| Pulling Accept into Web as primary | Action split: Accept on GitHub; Web = memory/account |
| Calling shell “UI done” | Inventory + craft gate |
| Building Confidence theater before Outcomes | Hard dependency on Phase 3 |

### Out of scope this phase

Marketing site as product · vanity charts · multi-pillar nav.

---

# Phase 5 — Polish

### Objective

Harden reliability, honest copy, and performance on the **PR loop**, and raise **both** GitHub and Web UIs to product craft — without platform sprawl.

### Why this phase exists

Trust dies on flaky Checks, duplicate comments, timeouts that fake green, confusing Installed vs Enforced language, and a Web app that still feels like a shell.

### Systems involved

- Worker / API / GitHub edge cases  
- PR Check + comment hierarchy polish (**GitHub UI**)  
- Web empty/healthy/auth polish (**Web UI**)  
- Optional worker scaling path if analysis outgrows limits  

### Structure created

- Idempotency / retry hardening  
- Timeout honesty  
- Copy pass (G7, Evidence claims) on Check + comment  
- Performance for medium repos (scoped files, Pending honesty)  
- Web polish only after Phase 4 inventory/craft gates  
- **No new product cosmology**  

### Completion criteria

- [x] Job retry / dedupe / timeout honesty implemented (engineering)  
- [x] No vanity metrics introduced during polish  
- [x] Empty/incomplete FileMap fail-closed (never Healthy)  
- [x] Merge Outcomes resolve real `signatureId` (not `unknown`)  
- [x] Memory Overview reads store Outcomes (DEMO fixtures opt-in)  
- [x] Catalog honesty: `fetch_in_component` Advise until Correct exists  
- [ ] PR Check + comment UX feels finished (surgical, trustworthy)  
- [x] Web UI craft matches Design System + closed screen inventory *(local; iterate with design)*  
- [ ] Guiding question passes for **GitHub and Web** surfaces on a **live** PR  
- [x] Onboarding Web path: Login → `/install` → repos → `/install/done` → memory (`RequireOnboarded`)  
- [ ] First Accept on real GitHub + Outcomes in Web (needs live webhook + App secrets)  

### Risks

| Risk | Mitigation |
|------|------------|
| “Just one more chart” | Cut unless it answers merge/trust question |
| Renaming Check context | Breaks required checks — change description first |
| Feature creep under “polish” | Scope = reliability + clarity on both UIs |
| Declaring MVP while UIs unfinished | Product MVP ≠ engineering loop only |

---

# Phase 6 — Launch readiness

> Added as ops companion (not in original 0–5 sequencing). No new product cosmology.

### Objective

Make first live GitHub install → PR → Accept → Outcomes **onboardable** once secrets exist.

### Structure created

- [`DEVREFRACT_LAUNCH_RUNBOOK.md`](./DEVREFRACT_LAUNCH_RUNBOOK.md)  
- `pnpm smoke` local API check  
- Env checklist in `.env.example`  
- Job retry/backoff + PR-HEAD job dedupe (Phase 5) documented for operators  

### Completion criteria

- [x] Runbook: secrets → webhook → first Accept on GitHub (action path)  
- [x] `pnpm smoke` validates `/health` + cold-start-honest overview  
- [x] Retry / timeout honesty documented and implemented  
- [ ] Live path also lands Outcomes visible in Web memory (ecosystem, not PR-only)  

---

## 5. Cross-phase non-goals (entire V2 execution)

- ESLint / Sonar / Snyk clone positioning  
- Generative Correct as core  
- Multi-host VCS  
- Security / Govern / Monitor as peer product pillars  
- Seat / activity metering as identity  
- Microservices mesh  
- Features that do not increase merge confidence  
- Fake scores / health gauges as product truth  

---

## 6. Small-team priority filter

Before any implementation PR, ask:

1. Does this stabilize contracts, Engine, the PR loop, or **first-class Web/GitHub UI**?  
2. Does this prevent rework in the next phase?  
3. Does this move us toward analyzing a real PR, protecting a merge, **and** a trustworthy Web product UI?  

If all answers are no → cut or defer.

---

## 7. Related documents

| Document | Role |
|----------|------|
| [`DEVREFRACT_REPOSITORY_STRUCTURE.md`](./DEVREFRACT_REPOSITORY_STRUCTURE.md) | Monorepo boundaries |
| [`DEVREFRACT_ENGINE_ARCHITECTURE.md`](./DEVREFRACT_ENGINE_ARCHITECTURE.md) | Engine pipeline |
| [`DEVREFRACT_DATABASE_SCHEMA.md`](./DEVREFRACT_DATABASE_SCHEMA.md) | Conceptual schema |
| [`DEVREFRACT_GITHUB_APP_ARCHITECTURE.md`](./DEVREFRACT_GITHUB_APP_ARCHITECTURE.md) | GitHub action UI |
| [`../experience/WEB_APP_SCREEN_INVENTORY.md`](../experience/WEB_APP_SCREEN_INVENTORY.md) | Web + GitHub screen map (incomplete until closed) |
| [`DEVREFRACT_MVP_IMPLEMENTATION_PLAN.md`](./DEVREFRACT_MVP_IMPLEMENTATION_PLAN.md) | Prior MVP sequencing (this doc is the execution plan expansion) |
| [`../design/DEVREFRACT_DESIGN_SYSTEM.md`](../design/DEVREFRACT_DESIGN_SYSTEM.md) | Visual contract (Phases 4–5) |
| Product constitution / stack freeze | What DevRefract is; stack choices |

---

## 8. Execution rule

**No phase starts until the previous phase completion criteria are met.**

Implementation begins with **Phase 0 only**, after Product/Engineering approval of this document.

---

*End of DevRefract V2 Implementation Execution Plan.*
