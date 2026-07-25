# Refract — Technical Implementation Plan

**Status:** Final draft for approval — Phase 6 Implementation Planning  
**Audience:** Engineering leadership + implementers  
**Authority:** Subordinate to product docs (Strategy → Definition → UX Flows → Interface Architecture → Interface Spec) and [`IMPLEMENTATION_SEQUENCING.md`](./IMPLEMENTATION_SEQUENCING.md). Does **not** redesign product concepts or add features.  
**Scope:** Technical architecture to realize locked product behaviour. **No code. No UI implementation. No tickets dump.**  
**Stance:** Strangler on the existing Refract codebase (Vite + React SPA, Vercel `api/`, Supabase, GitHub App) — extend kernel; do not greenfield-replace detect/propose/execute/deliver.

---

## 0. Engineering mandate

Build the **PR-native structural analysis and correction system** as:

1. **GitHub-native decision path** (Check + comment + Accept → bot commit → revalidate → Outcome)  
2. **Web application surfaces** (Overview / Repositories / Repository History / Merge checks / Account) as secondary memory & install honesty  
3. **Honest analysis pipeline** — Signature → Instance → Act → Evidence → Correction → Verdict → GateEffect  

**Non-goals:** Generative Correct · score-as-truth · new pillars · detector settings product · replacing GitHub review UI.

**Sequencing pointer:** Follow P0→P1 in Transformation / Sequencing plans. First coherent ship: *Honest gate + Signature Instances on scan*, then PR Accept. Canonical data model migration precedes higher-level product behaviours (see §7).

**Naming note:** “Trust Cockpit” remains a strategy metaphor only — not technical or UI wording. **Confidence** remains the Outcomes-based product model; read APIs aggregate **Outcomes**, not a score (`OutcomesReadModel`).

---

## 1. System architecture

### 1.1 Logical view

```text
┌──────────────────┐     ┌──────────────────────────────┐
│  Web SPA (Vite)  │────▶│  Vercel Serverless API       │
│  Overview/Repos │     │  auth · repos · webhooks     │
│  Account         │     │  accept · verdict · deliver  │
└────────┬─────────┘     └───────────┬──────────────────┘
         │                           │
         │                    ┌──────▼──────┐
         │                    │  Job worker │  (existing jobs/process)
         │                    │  webhook Q  │
         │                    └──────┬──────┘
         │                           │
         ▼                           ▼
┌──────────────────┐     ┌──────────────────────────────┐
│  Supabase        │◀────│  Analysis runtime            │
│  Auth + Postgres │     │  clone · detect · propose    │
│  RLS             │     │  evidence · verdict · gate   │
└──────────────────┘     └───────────┬──────────────────┘
                                     │
                     ┌───────────────┼───────────────┐
                     ▼               ▼               ▼
              GitHub App      (optional) Groq    Upstash Redis
              Checks/PR/      LLM copy-only      rate limit
              Git Data        (not Correct)
```

### 1.2 Frontend

| Concern | Decision |
|---------|----------|
| **Role** | Web application surfaces for Overview, Repositories, Account, Install, Merge checks — **not** primary Accept surface |
| **Stack (keep)** | Vite · React 18 · existing shell/routing patterns → evolve IA to Overview / Repositories / Account per Interface Spec |
| **Talks to** | Supabase Auth session + `/api/*` with user JWT |
| **Must not own** | Detector execution, GateEffect truth, Outcome attribution (server-side) |

**Strangler UI:** Demote/remove Transforms-as-identity per Sequencing; interim Corrections only if Accept-on-PR not yet live (EXP-H).

### 1.3 Backend

| Concern | Decision |
|---------|----------|
| **Role** | Webhooks, analysis orchestration, Verdict/Gate publish, Accept/bot commit, Outcome write, cockpit read APIs |
| **Stack (keep)** | Vercel Node serverless under `api/` · shared `_lib/` · Octokit App auth |
| **Sync vs async** | Webhook ACK fast → enqueue/`jobs/process` (existing pattern) → `processWebhookEvent` / scan |
| **Authority** | Service role for webhook/job writes; user-scoped for web reads via RLS or authed handlers |

### 1.4 Database

| Concern | Decision |
|---------|----------|
| **Stack (keep)** | Supabase Postgres + Auth + RLS |
| **Strategy** | **Additive strangler**: extend `projects` / `project_issues` / `project_proposals` / `analysis_results` / `webhook_events` with canonical fields; add tables for Outcome / HistoryEvent / PR analysis session as needed |
| **Stop as truth** | `health_snapshots.score`, drift-on-score, `quality_gate_score` as gate input (may linger as dead columns) |

### 1.5 GitHub App integration

| Capability | Use |
|------------|-----|
| Installation + repo selection | InstallState `installed` |
| `pull_request` / `push` / `check` / merge events | Analysis triggers + Outcome |
| Checks API | EXP-A GateEffect (`refract/quality-gate` context during migration) |
| Issue comments (PR) | EXP-B Verdict comment (idempotent update) |
| Git Data / contents commit | Accept bot commit (`githubPr.ts` / deliver path) |
| Rulesets / required status (read) | Detect **Enforced** |

**Degrade (P1-G):** draft → max Warn; fork/no-commit → no fake Accept.

### 1.6 Background jobs

| Job | Responsibility |
|-----|----------------|
| Webhook processor | Claim `webhook_events`, run analysis, publish check/comment |
| Revalidate after Accept | Full analysis on new HEAD |
| Merge Outcome attribution | On merge event, write Outcome + HistoryEvent |
| (Optional later) Enforced refresh | Periodic ruleset sync |

Keep **fail-open** rate limiting (Upstash) as today.

### 1.7 Analysis pipeline

| Stage | Implementation locus (existing → target) |
|-------|------------------------------------------|
| Clone / file map | `api/_lib/clone.ts`, rescan paths |
| Detect | `src/workers/detectors/*` → stamp Signature + Act |
| Propose / Correct package | `src/core/propose/*` → Correction + Evidence (C8) |
| Persist | `pipelineScan` / `projectIssues` / proposals strangler |
| Verdict + Gate | **New pure modules** + webhook publisher |
| LLM | Existing `api/_lib/ai.ts` — **copy-only** (INT-R); never Correct diffs |

### 1.8 External services

| Service | Role | Required for v1 wedge? |
|---------|------|------------------------|
| GitHub App | Primary | **Yes** |
| Supabase | Auth + DB | **Yes** |
| Vercel | Hosting + functions | **Yes** (current) |
| Upstash Redis | Rate limits | No (fail open) |
| Groq / LLM | Explanatory copy | No |
| Stripe | Billing | No for kernel; keep Account |
| PostHog | Analytics | No |

---

## 2. Core data model

Canonical **product entities** (locked). Storage may map 1:1 or strangler onto existing tables.

### 2.1 Entity summary

| Entity | Meaning | Ownership | Lifecycle |
|--------|---------|-----------|-----------|
| **Repository** | Unit of install + Posture + History (`projects` today) | User / installation | Created on bind → active → disconnected |
| **PullRequest** | GitHub PR under analysis | Repository + GitHub | opened → synced → merged/closed |
| **Signature** | Catalog identity (code registry v1) | Product (CAT-R) | Stable IDs; demote/promote by product |
| **Instance** | Signature @ location on a PR/analysis | Repository / PR / analysis | open → accepted/dismissed → terminal on merge |
| **Evidence** | Graded claims on Correction/analysis | Instance / Correction | Written at package time; immutable for that Accept cycle |
| **Correction** | Deterministic diff when Act=Correct + C8 | Instance(s) | available → accepted → applying → revalidating → verified \| failed |
| **Verdict** (PRVerdict) | Apex PR state | PR analysis session | pending → healthy \| corrections_ready \| needs_judgment \| blocked \| error |
| **Outcome** | Avoided \| Shipped \| Neutral | Instance @ merge | Append-only after merge attribution |
| **CheckRun** | Published GitHub check for a SHA | PR + SHA | pending → conclusion; updated on revalidate |
| **InstallState** | not_installed \| installed \| enforced | Repository (+ GitHub truth for enforced) | Transitions via App install / require check |

*Also persist (supporting):* **Posture** (on Repository), **HistoryEvent** (append-only), **Act** (on Instance), analysis_run id linking Issues/Proposals during strangler.

### 2.2 Relationships

```text
Installation ──┐
               ├── Repository (Posture, InstallState)
User ──────────┘         │
                         ├── PullRequest ── CheckRun*
                         │        │
                         │        ├── Verdict (per analysis HEAD)
                         │        └── Instance* ── Signature
                         │                 │
                         │                 ├── Act
                         │                 └── Correction? ── Evidence*
                         │
                         ├── Outcome* (from Instance @ merge)
                         └── HistoryEvent*
```

### 2.3 Strangler mapping (current → canonical)

| Canonical | Current spine (keep during migration) |
|-----------|----------------------------------------|
| Repository | `projects` (+ `project_settings`) |
| Instance | `project_issues` + `signature_id` / `act` / evidence fields |
| Correction | `project_proposals` + Correction/Evidence JSON or columns |
| Verdict / CheckRun | Derived + stored on `analysis_results` or new `pr_analyses` |
| Outcome / HistoryEvent | **New** tables (do not reuse `health_snapshots` as Outcomes/Confidence input) |
| InstallState / Posture | `projects` / `project_settings` columns |
| Decisions | `project_decisions` → map Accept/Dismiss |

**Do not delete** Issue/Proposal rows until Correction/Instance read path is complete.

---

## 3. Backend services / modules

| Module | Responsibility | Likely home |
|--------|----------------|-------------|
| **GitHubWebhookIngest** | Verify signature, enqueue events | `api/webhooks/github.ts` |
| **WebhookWorker** | Claim & process queue | `api/jobs/process.ts` + `processWebhookEvent` |
| **RepoInstall** | App install metadata, InstallState | `githubApp` + settings |
| **EnforcedDetector** | Read rulesets/required checks → Enforced | new `_lib` |
| **AnalysisOrchestrator** | Clone → runScan → persist | `pipelineScan` / rescan |
| **SignatureRegistry** | CAT-R map detector→Signature+default Act | `src/core/signatures/` |
| **EvidencePackager** | C8 grades; never false tests-pass | propose + test modules |
| **CorrectionService** | Build/persist Correction; eligibility | propose + proposals API |
| **VerdictService** | Compute PRVerdict + precedence | **new** pure fn |
| **GateService** | Verdict × Posture × InstallState → GateEffect + copy | **new** |
| **CheckPublisher** | Create/update commit status/check | extend webhook status helper |
| **CommentPublisher** | Idempotent PR summary | extend webhook comment |
| **AcceptService** | Validate Correct-ready → bot commit → enqueue revalidate | deliver/`githubPr` + approve |
| **DismissService** | PR-scoped open-set remove → recompute Verdict | decisions + verdict |
| **OverrideService** | Strict+error only | gate + decisions |
| **OutcomeService** | Merge attribution Avoided/Shipped/Neutral | **new** + merge webhook |
| **HistoryService** | Append HistoryEvent | **new** |
| **OutcomesReadModel** | Aggregate Outcomes for Overview; cold-start gate (no score) | **new** read API |
| **CockpitAPI** / web read API | Overview / repos / repo history / merge checks | thin handlers |
| **Billing/Account** | Keep existing | `billing.ts`, settings |

**Explicit non-services (v1):** Detector settings product · score service · drift-as-product · chat agent.

---

## 4. Analysis pipeline lifecycle

```text
GitHub PR event (open/sync)
        ↓
Enqueue webhook_events
        ↓
Worker: resolve Repository + token
        ↓
InstallState check (not_installed → soft fail / no fake Enforced)
        ↓
Publish CheckRun = pending (“Analyzing…”)
        ↓
Clone HEAD → file map
        ↓
Detect → Signature + Instance + Act (descend-only later)
        ↓
Propose → Correction? + Evidence grades (C8)
        ↓
Persist Instances / Corrections (strangler tables)
        ↓
VerdictService → PRVerdict
        ↓
GateService → GateEffect + Enforced-aware copy
        ↓
Update CheckRun + upsert PR comment
        ↓
[Human] Accept | Dismiss | Override | wait
        ↓
Accept: bot commit → Check pending → full re-analysis → new Verdict
Dismiss: recompute Verdict (no commit)
        ↓
Merge event → OutcomeService + HistoryEvent
        ↓
OutcomesReadModel (after cold start)
```

**Error path:** any infra/incomplete analysis → Verdict `error` → Gate Warn or Strict Block+Override → **never Healthy**.

**LLM:** optional post-pass for human-readable “why” sentences only; must not change Act/Evidence/Correct.

---

## 5. API contracts (required; no implementation)

Auth: user session unless noted. Webhook: GitHub signature. Jobs: internal/cron secret as today.

### 5.1 GitHub-facing (server-driven)

| Flow | Contract |
|------|----------|
| `POST /api/webhooks/github` | Ingest → 200 + enqueue |
| Checks API (outbound) | Create/update `refract/quality-gate` (or Checks API) with Verdict description |
| PR comment (outbound) | Upsert single Refract summary |
| Accept commit (outbound) | Git Data commit as bot |

### 5.2 Accept / Dismiss (human from PR)

Prefer GitHub Check suite actions / comment deep-links hitting:

| Endpoint (illustrative) | Body | Result |
|-------------------------|------|--------|
| `POST /api/pr/accept` | `{ repositoryId, prNumber, correctionIds[], inclusion? }` | commit SHA \| error; enqueue revalidate |
| `POST /api/pr/dismiss` | `{ repositoryId, prNumber, instanceIds[] }` | new Verdict payload |
| `POST /api/pr/override` | `{ repositoryId, prNumber }` | allowed only Strict+error |

*(Exact paths can match existing `pipeline/approve` + `deliver` strangler — behaviour matters more than URL.)*

### 5.3 Web application read APIs

| Endpoint | Returns |
|----------|---------|
| `GET /api/overview` | Cold-start flag · lead inputs from Outcomes · Avoided/Shipped series · common Signatures · needs-attention refs (**OutcomesReadModel**) |
| `GET /api/repositories` | Repos · InstallState · attention |
| `GET /api/repositories/:id` | Overview: InstallState, Posture, open PR verdict links |
| `GET /api/repositories/:id/history` | HistoryEvent + Outcome pages |
| `GET/PATCH /api/repositories/:id/merge-checks` | Posture get/set; Enforced boolean; require-check metadata |
| Account/billing | Existing handlers |

### 5.4 Analysis (manual / strangler)

| Endpoint | Role |
|----------|------|
| Existing rescan / pipeline | Keep for power/strangler; must emit Signature Instances + stop score-as-gate |

### 5.5 Data flow principles

- **Writes of Verdict/Outcome/Correction:** server-only  
- **Frontend:** read models + Account; never compute GateEffect locally as source of truth  
- **Idempotency:** comment update key; Accept once per correction set per HEAD  

---

## 6. Infrastructure decisions

| Layer | Recommendation | Why |
|-------|----------------|-----|
| **App host** | Stay on **Vercel** serverless + Vite | Already production shape; PR webhooks + jobs fit |
| **DB/Auth** | Stay on **Supabase** Postgres + Auth | RLS, migrations, local `supabase start` |
| **GitHub** | Stay on **GitHub App** (installation tokens) | Required for Checks + bot commit + Enforced |
| **Queue** | Keep **DB-backed `webhook_events`** worker | Simple, restartable; revisit only if volume demands |
| **Secrets** | Vercel env + Supabase service role (server only) | Current pattern |
| **Observability** | Structured logs + optional PostHog | No vanity product metrics |
| **LLM** | Optional Groq; feature-flagged copy | Must not block Correct path |
| **Redis** | Upstash optional | Fail open |

**Not recommended for v1 wedge:** New k8s cluster, EventBridge rewrite, multi-host VCS, moving analysis off Node unless forced by limits (then isolate worker, keep contracts).

**Runtime constraint:** Analysis must fit serverless time limits or move heavy clone/scan to a dedicated worker **without** changing product lifecycle.

---

## 7. Delivery slices (architecture order)

Canonical **data model migration before higher-level product behaviours**:

| Slice | Ships | Depends on |
|-------|-------|------------|
| **0 — Schema / strangler foundation** | Additive columns/tables: `signature_id`, `act`, Evidence fields, InstallState/Posture fields, Outcome/HistoryEvent (or stubs), analysis↔PR linkage | none |
| **1 — Signature → Instance → Act on detect/persist** | Registry map; stamp at scan; demote non-catalog from primary path | Slice 0 |
| **2 — Honest Check + comment** | Stop score-as-truth in status/comment; pending/fail-closed language | Slice 1 preferred (Instances available); may land thin pending in parallel only if Slice 0 exists |
| **3 — Evidence + Correction eligibility (C8)** | Grades; Correct-ready rules; no false tests-pass | Slice 1 |
| **4 — VerdictService + GateService + Enforced** | PRVerdict + GateEffect + InstallState honesty | Slices 1–3 |
| **5 — Accept / Dismiss + bot commit + revalidate** | PR-native consent path | Slice 4 |
| **6 — Outcomes + History + OutcomesReadModel** | Merge attribution; Overview read API; cold start | Slices 0 + 5 |
| **7 — Web IA cutover** | Overview / Repositories surfaces; demote Transforms | Slice 6 for Overview; earlier slices for honesty |

**Do not invert:** Accept UI before Evidence; Overview Confidence narrative before Outcomes; Gate truth before Signature Instances.

---

## 8. Validation & Testing Strategy

Contract behaviour is enforced with automated tests — not by UI review alone.

### 8.1 Verdict / GateEffect contract tests

- Pure unit tests for **VerdictService** precedence (`error` > `blocked` > `corrections_ready` > `needs_judgment` > `healthy` > `pending`)  
- **GateService** matrix: Posture × Verdict × InstallState → GateEffect + copy rules (no “merge blocked” unless Enforced)  
- Evidence: `unknown` / `contradicted` never yield Healthy or tests-still-pass claims  
- Fixture packs: Healthy silence, Corrections ready, Advisory-only, Strict+error Override eligibility  

### 8.2 GitHub webhook replay tests

- Signed payload fixtures for `pull_request` opened/synchronize, merge, installation  
- Assert enqueue → worker → Check pending → terminal Check description without score language  
- Idempotent comment upsert (replay same delivery does not duplicate comments)  
- Draft/fork/no-commit degradation (P1-G): no fake Accept CTA in published payload  

### 8.3 Accept → commit → revalidate lifecycle tests

- Integration-style tests (mocked GitHub Git Data + Checks): Accept eligible Correction → one bot commit → Check pending → re-analysis → new Verdict  
- Failure paths: push denied, commit error, revalidate error → never “applied”; Verdict `error` / `needs_judgment`  
- Race: new push invalidates stale Correction mid-Accept  
- Dismiss recomputes Verdict without commit  

### 8.4 Migration / strangler compatibility tests

- Persist/read Instance fields on `project_issues` without breaking existing proposal approve/execute/deliver IDs  
- Dual-write Correction/Evidence onto proposals; old clients still load rows  
- Score columns may still write as dead telemetry; **gate path ignores them** (assert publisher does not use `quality_gate_score`)  
- Regression: `runPipelineScan` + existing pipeline unit suite remain green after additive migrations  

### 8.5 Tooling

Keep **Vitest** as primary suite; add focused contract suites under `api/_lib/__tests__` and `src/core/**/__tests__`. Optional webhook replay golden files under `api/webhooks/__tests__`.

---

## 9. Risks (engineering)

| Risk | Mitigation |
|------|------------|
| Serverless timeout on large repos | Scoped file set; worker split; pending honesty |
| Required check rename breaks Enforced | Keep context string; change description first |
| Double comments | Idempotent comment id in DB |
| Accept race with new push | Invalidate Corrections on new SHA |
| Strangler dual write bugs | Contract tests (§8); feature flags |

---

## Related product docs

Strategy · Definition · UX Flows · Interface Architecture · Interface Spec · Transformation Plan · Implementation Sequencing · PR/Gate/Validation/Correction/Confidence contracts
