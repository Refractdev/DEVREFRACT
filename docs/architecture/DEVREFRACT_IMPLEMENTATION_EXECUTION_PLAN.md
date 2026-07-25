# DevRefract V2 — Implementation Execution Plan

> **Status:** Official · Tech Lead execution plan (pre-implementation)  
> **Audience:** Engineering  
> **Authority:** Subordinate to product constitution, `docs/architecture/*`, Design System, and stack freeze. Does not redefine product law.  
> **Scope:** Phased build order, dependencies, essential vs deferred work, risks, exit criteria.  
> **Rule:** No code until this plan is approved. No UI/marketing/microservices ahead of the PR loop.

**Philosophy:** Simple outside, deep inside.  
**Guiding question for every phase:**

> *Does this phase bring DevRefract closer to analysing a real Pull Request and protecting a merge?*

If not → secondary / cut / defer.

---

## 0. Architectural center (binding)

```text
                    DEVREFRACT
                         │
              Intelligence Engine
                         │
           ┌─────────────┴─────────────┐
           │                           │
      GitHub App                   Web App
    (action surface)            (memory surface)
                         │
              Backend (api + worker + db)
```

DevRefract is **not** a generic SaaS. Build order serves:

1. **Intelligence Engine** (moat)  
2. **GitHub App** (primary action)  
3. **Backend** (api + worker + database)  
4. **Web App** (memory — later)

---

## 1. Analysis summary

### 1.1 Correct construction order

```text
Phase 0 — Foundation
    ↓
Phase 1 — Engine foundation
    ↓
Phase 2 — GitHub PR analysis     ← first functional product
    ↓
Phase 3 — Corrections + Accept   ← full immune / merge-protection loop
    ↓
Phase 4 — Web App (memory)
    ↓
Phase 5 — Polish
```

### 1.2 Dependency graph

```mermaid
flowchart LR
  P0[Phase0_Foundation] --> P1[Phase1_Engine]
  P1 --> P2[Phase2_GitHub]
  P2 --> P3[Phase3_Corrections]
  P3 --> P4[Phase4_WebMemory]
  P4 --> P5[Phase5_Polish]
```

### 1.3 What must exist first (avoid rework)

| Priority | Artifact | Why |
|----------|----------|-----|
| 1 | Monorepo + `packages/shared` ontology | One vocabulary; no parallel types |
| 2 | Minimal DB (no scores) | Persist installs, PRs, runs, instances, jobs |
| 3 | Engine emitting Instances | Without this, GitHub/Web are theater |
| 4 | Webhook → worker → Engine → Check/Comment | First real value on the PR |
| 5 | Evidence + Correct + Accept + revalidate | Trust loop |
| 6 | Outcomes on merge | Required before Confidence / Overview |

### 1.4 Essential for first functional product

**Definition (MVP kernel) — end of Phase 2:**

Install GitHub App → connect repo → open/sync PR → analyse → publish **Verdict + one Check + one summary comment** on a real React/TS PR, fail-closed (never fake Healthy).

**Definition (full immune loop) — end of Phase 3:**

Above + scarce Correction + Evidence + Accept on GitHub + bot commit + revalidation + Outcomes on merge.

### 1.5 What can wait

| Item | Defer until |
|------|-------------|
| Web Overview / Confidence | After Outcomes (Phase 3+) |
| Full Design System UI polish | Phase 4–5 |
| Large Signature catalog | After 2–3 stable Signatures |
| Perfect Enforced detection | Thin honesty in Phase 2; harden later |
| Generative Correct / LLM findings | Out of V2 core |
| Billing, marketing landings, multi-host, microservices | Out |

### 1.6 Explicitly do not build early

- Product UI / dashboards before Phase 4  
- Marketing features  
- Secondary systems (Govern / Security pillar / vanity Monitor)  
- Microservices  
- Premature abstractions  
- Score / health-gauge cosmology  

---

## Phase 0 — Foundation

### Objective

Stand up the monorepo, stable contracts, and minimal database so every later system shares one ontology and clean boundaries.

### Why this phase exists

Without frozen package boundaries and shared types, apps invent parallel models and the Engine stops being a single moat. Rework cost explodes after GitHub wiring.

### Systems involved

- Workspace / monorepo tooling  
- `packages/shared`  
- `packages/database`  
- Skeleton shells: `apps/api`, `apps/worker`, `apps/web`, `packages/engine`, `packages/github`  

### Structure created

```text
devrefract/
  apps/{web,api,worker}     # empty/thin skeletons, typecheck only
  packages/
    shared/                 # ontology contracts
    database/               # Supabase client + minimal migrations
    engine/                 # empty module shell
    github/                 # empty module shell
  docs/                     # already exists (product + architecture)
```

Minimal entities (aligned to schema docs, **no SQL invention of scores**): Installation, Repository, job queue; stubs as needed for User / PullRequest / AnalysisRun.

### Completion criteria

- [ ] Monorepo typechecks  
- [ ] Ontology types live only in `packages/shared`  
- [ ] Import boundary rules from Repository Structure are respected  
- [ ] No health_score / vanity metric tables  

### Risks

- Over-modeling Organization / billing too early  
- Building rich Web UI skeleton “while we’re here”  
- Letting SQL introduce score cosmology  

### Advances merge protection?

Indirectly — yes. Without this, later PR analysis is unstable and expensive to redo.

---

## Phase 1 — Engine foundation

### Objective

Make `packages/engine` real: parse React/TS, structural model + code graph, emit Signature-linked Instances with Acts.

### Why this phase exists

The Engine is the product. GitHub and Web without proprietary intelligence are review-bot theater.

### Systems involved

- `packages/engine` (parsing, structural, graph, detection, signatures)  
- Fixture-based tests (local file maps — no GitHub required)  

### Structure created

- Engine pipeline modules  
- Small first Signature set (quality over quantity; e.g. 2–3 active)  
- Internal detectors mapped to product Signatures  
- Stable Instance emission API for worker to call later  

### Completion criteria

- [ ] Fixture React/TS analysis emits Instances with `signature_id` + Act  
- [ ] Same fixture ⇒ stable Instance set (replay-ish tests)  
- [ ] LLM does not create Instances  
- [ ] Detectors are internal; product vocabulary is Signatures  

### Risks

- Trying to ship the full catalog at once  
- Commodity lint as primary path  
- Coupling Engine to GitHub or database I/O  

### Advances merge protection?

Yes — creates the judgment core that later Verdicts depend on.

---

## Phase 2 — GitHub PR analysis

### Objective

Wire Install → webhook → worker → Engine → **Verdict → Check + single comment** on real PRs.

### Why this phase exists

DevRefract is PR-first. First value must appear where developers already decide — without requiring Web Accept or Enforced.

### Systems involved

- `apps/api` (webhook verify + fast ACK + enqueue)  
- `apps/worker` (claim, clone, run Engine, persist, publish)  
- `packages/github` (App auth, Checks, comments)  
- `packages/engine`  
- `packages/database`  

### Structure created

- GitHub App installation binding  
- Job enqueue / claim loop  
- AnalysisRun + Instance + Verdict persistence  
- Check: pending → terminal (Verdict language, never score)  
- One idempotent PR summary comment  
- InstallState = Installed; Enforced copy fail-safe (do not lie “protected”)  

### Completion criteria

- [ ] Open/sync PR triggers analysis and publishes Check + one comment  
- [ ] Healthy path is quiet; incomplete analysis never Healthy  
- [ ] Webhook HTTP path stays fast (work in worker)  
- [ ] Developer understands Verdict without leaving GitHub  

### Risks

- Running full scan inside the webhook request  
- Duplicate comments / spam  
- False “merge blocked” / “protected” when only Installed  
- Serverless timeouts without honest Pending  

### Advances merge protection?

**Yes — this is the first functional product** (analyse real PR + speak at merge time).

---

## Phase 3 — Corrections + merge protection loop

### Objective

Ship scarce safe transformations, Evidence packaging, Accept/Dismiss on GitHub, bot commit, revalidation, and Outcomes on merge.

### Why this phase exists

Detection without trustworthy Correct (or honest Advise) recreates comment bots. Accept → commit → revalidate is the trust loop that actually protects the mainline.

### Systems involved

- `packages/engine` transforms + validation  
- Decision endpoints (`api`)  
- `packages/github` bot commits  
- Worker revalidation + merge Outcome attribution  
- Database: Correction, Evidence, Decision, Outcome, HistoryEvent  

### Structure created

- Deterministic Correct for eligible Signatures  
- Evidence grades; descend Act when not ready  
- Accept / Dismiss on PR (no Web required)  
- Bot commit + full revalidation  
- Draft/fork/no-commit degradation  
- Outcomes: Avoided / Shipped / Neutral  

### Completion criteria

- [ ] Ready Correction Acceptable on GitHub without Web  
- [ ] Bot commit lands; revalidation refreshes Verdict  
- [ ] Failed apply never narrated as “applied”  
- [ ] Advise has no Accept CTA  
- [ ] Merge writes Outcomes  

### Risks

- Unsafe Correct / authorship violations  
- Accept on Advise  
- Force-push or bot merge  
- Race: new push mid-Accept  
- Enforced copy errors  

### Advances merge protection?

**Yes — full immune loop** that can protect merges (especially when Enforced).

---

## Phase 4 — Web App (memory)

### Objective

Ship memory surfaces: Repositories, History, Overview/Confidence, Merge Checks, Account — **not** a findings dashboard.

### Why this phase exists

Trust over time cannot fit in a single PR. Web answers “is AI-speed change getting safer?” using Outcomes. It must not steal Accept from GitHub.

### Systems involved

- `apps/web`  
- API read models  
- Design System (tokens + product components language)  
- Outcomes / History / Confidence read model  

### Structure created

- Auth  
- Repositories list (InstallState, attention)  
- Repository History  
- Overview with cold-start honesty (N=5)  
- Merge Checks / Posture / Require check  
- Thin Account  

### Completion criteria

- [ ] Web never required for default Accept  
- [ ] Overview uses Outcomes only — no score gauges  
- [ ] Cold start empty state is honest  
- [ ] Nav stays tiny (Overview · Repositories · Account)  

### Risks

- Becoming a dashboard  
- Pulling Accept into Web as primary path  
- Building UI before Outcome data exists  

### Advances merge protection?

Indirectly — improves trust memory and Enforce/Posture clarity; does not replace the PR loop.

---

## Phase 5 — Polish

### Objective

Harden reliability, copy honesty (Installed ≠ Enforced), performance, and UX clarity — without platform sprawl.

### Why this phase exists

Trust dies on flaky Checks, duplicate comments, timeouts that fake green, and confusing language.

### Systems involved

- Worker / API / GitHub / Web edge cases  
- Observability (structured logs; no vanity product metrics)  

### Structure created

- Idempotency / retry hardening  
- Timeout honesty + worker scaling path if needed  
- Copy pass  
- Medium-repo performance (scoped analysis, Pending honesty)  
- PR comment + Web empty/healthy polish  

### Completion criteria

- [ ] PR loop reliable under normal sync / Accept / merge  
- [ ] No vanity metrics introduced during polish  
- [ ] Guiding question still passes for every surface  
- [ ] Team can onboard a React/TS GitHub repo to first Accept without a dashboard tour  

### Risks

- “Just one more chart”  
- Renaming check context and breaking required checks  
- Scope creep into secondary products  

### Advances merge protection?

Yes — makes protection trustworthy in production.

---

## 2. Phase priority matrix

| Phase | Essential for first functional PR product? | Essential for merge protection loop? | Can wait? |
|-------|--------------------------------------------|--------------------------------------|-----------|
| 0 Foundation | Yes (prerequisite) | Yes | No |
| 1 Engine | Yes (prerequisite) | Yes | No |
| 2 GitHub analysis | **Yes — defines first functional product** | Prerequisite | No |
| 3 Corrections | No (value already on PR) | **Yes** | After P2 only |
| 4 Web memory | No | No | Yes — after Outcomes |
| 5 Polish | No | Hardens yes | After kernel |

---

## 3. Small-team execution rules

1. Prefer foundations and contracts over features.  
2. Prefer clean architecture over speed theater.  
3. Stable ontology before UI.  
4. One Engine — no duplicate detection in api/web.  
5. Cut anything that does not raise merge confidence.  
6. Ship Phase 2 before polishing Web.  
7. Ask the guiding question on every PR.

---

## 4. Out of scope for this plan’s V2 kernel

- Generic code-quality SaaS positioning  
- ESLint/Sonar/Snyk clone behaviour as identity  
- Generative Correct as core  
- Microservices mesh  
- Multi-host VCS  
- Security / Govern / Monitor as peer product pillars  
- Fake scores and vanity dashboards  

---

## 5. Approval gate

**No implementation starts until this document is approved.**

After approval, execution begins at **Phase 0 only**.

---

## Related documents

- [`docs/architecture/README.md`](../architecture/README.md)  
- [`docs/architecture/DEVREFRACT_REPOSITORY_STRUCTURE.md`](../architecture/DEVREFRACT_REPOSITORY_STRUCTURE.md)  
- [`docs/architecture/DEVREFRACT_ENGINE_ARCHITECTURE.md`](../architecture/DEVREFRACT_ENGINE_ARCHITECTURE.md)  
- [`docs/architecture/DEVREFRACT_DATABASE_SCHEMA.md`](../architecture/DEVREFRACT_DATABASE_SCHEMA.md)  
- [`docs/architecture/DEVREFRACT_GITHUB_APP_ARCHITECTURE.md`](../architecture/DEVREFRACT_GITHUB_APP_ARCHITECTURE.md)  
- [`docs/architecture/DEVREFRACT_MVP_IMPLEMENTATION_PLAN.md`](../architecture/DEVREFRACT_MVP_IMPLEMENTATION_PLAN.md)  
- [`docs/design/DEVREFRACT_DESIGN_SYSTEM.md`](../design/DEVREFRACT_DESIGN_SYSTEM.md)  

---

*End of Implementation Execution Plan. Change only with Tech Lead + Product sign-off.*
