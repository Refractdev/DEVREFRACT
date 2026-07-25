# DevRefract — Database Schema (Conceptual)

> **Status:** Official · conceptual data model for V2  
> **Audience:** Engineering  
> **Platform:** Supabase · PostgreSQL · Auth · RLS  
> **Scope:** Entities, fields, relations, lifecycles. **No SQL in this document.**

**Philosophy:** Simple outside, deep inside.  
**Guiding question:** *Does this make AI-generated code safer to ship?*

---

## 1. Purpose

Define the **official conceptual schema** so implementation migrations have a single target.

Aligned ontology:

**Signature · Instance · Act · Correction · Evidence · Verdict · Outcome · Confidence**

### Explicitly out of scope

Do **not** create as product truth:

- Score / health_score tables  
- Quality-gate threshold as identity  
- Issue counters as success metrics  
- Vanity activity / KPI warehouses  
- Mutable “confidence percentage” gauges  

---

## 2. Relationship overview

```mermaid
flowchart TB
  User --> Organization
  Organization --> Installation
  Installation --> Repository
  User --> Repository
  Repository --> PullRequest
  Repository --> ConfidenceSnapshot
  PullRequest --> AnalysisRun
  PullRequest --> CheckRun
  PullRequest --> Verdict
  AnalysisRun --> Instance
  Signature --> Instance
  Instance --> Correction
  Correction --> Evidence
  Instance --> Decision
  Correction --> Decision
  Instance --> Outcome
  Repository --> HistoryEvent
  PullRequest --> HistoryEvent
```

---

## 3. Entities

### 3.1 User

| | |
|--|--|
| **Purpose** | Authenticated human using Web / Account; maps to Supabase Auth subject |
| **Important fields** | `id` (auth uid), email, display name, created_at |
| **Relations** | Member of zero or more Organizations; may own/access Repositories via org or direct grants |
| **Lifecycle** | Created on signup → active → deactivated/deleted per Auth policy |

---

### 3.2 Organization

| | |
|--|--|
| **Purpose** | Optional billing / team container for installations and repos |
| **Important fields** | `id`, name, slug, plan/billing refs (thin), created_at |
| **Relations** | Has Installations; has Repositories; has Users (membership) |
| **Lifecycle** | Created when team/billing needs it · V2 wedge may start install-scoped with org thin or deferred |

**Note:** Do not invent org-wide Govern analytics as a required V2 table set.

---

### 3.3 Installation

| | |
|--|--|
| **Purpose** | GitHub App installation binding |
| **Important fields** | `id`, `github_installation_id`, account type/login, suspended flag, created_at |
| **Relations** | Belongs to Organization (or User); grants access to Repositories |
| **Lifecycle** | Created on App install → updated on repo selection → deleted/suspended on uninstall |

---

### 3.4 Repository

| | |
|--|--|
| **Purpose** | **Unit of truth** in V2: Posture, InstallState, history scope |
| **Important fields** | `id`, installation_id, `github_repo_id`, owner, name, default_branch, **posture** (`relaxed` \| `balanced` \| `strict`, default balanced), **install_state** (`installed` \| `enforced` — enforced derived/synced from GitHub when known), connected_at |
| **Relations** | Has PullRequests, AnalysisRuns (via PRs), Outcomes, HistoryEvents, ConfidenceSnapshots |
| **Lifecycle** | Bound on connect → active analysis → disconnected |

---

### 3.5 PullRequest

| | |
|--|--|
| **Purpose** | GitHub PR under DevRefract analysis |
| **Important fields** | `id`, repository_id, `github_pr_number`, head_sha, base_sha, state (`open` \| `closed` \| `merged`), draft flag, last_analyzed_sha |
| **Relations** | Has AnalysisRuns, Verdicts, CheckRuns, Decisions; feeds Outcomes on merge |
| **Lifecycle** | Opened → synchronized (new SHAs) → merged/closed |

---

### 3.6 AnalysisRun

| | |
|--|--|
| **Purpose** | One Engine execution against a specific SHA |
| **Important fields** | `id`, pull_request_id, repository_id, commit_sha, status (`pending` \| `succeeded` \| `failed`), catalog_version, started_at, finished_at, error_class (nullable) |
| **Relations** | Produces Instances (and thus Corrections/Evidence); informs Verdict for that SHA |
| **Lifecycle** | Enqueued → running → succeeded/failed · never rewritten; new SHA ⇒ new run |

---

### 3.7 Signature

| | |
|--|--|
| **Purpose** | Product failure-mode identity (catalog). May be **code registry** in V2 with optional DB mirror for ops |
| **Important fields** | `stable_id` (e.g. `fetch_in_component`), human_name, default_act, status (`active` \| `demoted` \| `retired`), catalog_version |
| **Relations** | Referenced by many Instances |
| **Lifecycle** | Product-gated birth → active → demote/retire without erasing history on old IDs |

**Implementation note:** V2 may keep authoritative catalog in `packages/engine` / `shared` and store only `signature_id` strings on Instances — still treat Signature as a first-class **entity in the model**.

---

### 3.8 Instance

| | |
|--|--|
| **Purpose** | Concrete occurrence of a Signature; Accept/Dismiss unit; Outcome unit |
| **Important fields** | `id`, analysis_run_id, repository_id, pull_request_id, `signature_id`, **act** (`correct` \| `advise` \| `refuse`), file_path, start/end loc, status (`open` \| `accepted` \| `dismissed` \| `terminal`), fingerprint for dedup |
| **Relations** | Belongs to Signature + AnalysisRun; optional Correction; Decisions; Outcome at merge |
| **Lifecycle** | Created on analysis → open → accepted/dismissed → terminal on merge attribution |

---

### 3.9 Correction

| | |
|--|--|
| **Purpose** | Deterministic diff package when Act allows Correct and Evidence readiness holds |
| **Important fields** | `id`, instance_id (or set linkage), patch/diff payload ref, readiness (`not_ready` \| `ready`), lifecycle_state (`available` \| `accepted` \| `applying` \| `revalidating` \| `verified` \| `failed`), created_at |
| **Relations** | Has Evidence rows/claims; targeted by Accept Decision; produces bot commit metadata when applied |
| **Lifecycle** | Packaged → available → accepted → applying → revalidating → verified \| failed · invalidated on new HEAD |

---

### 3.10 Evidence

| | |
|--|--|
| **Purpose** | Graded claims supporting Validation / Correct readiness |
| **Important fields** | `id`, correction_id and/or analysis_run_id, claim_key (e.g. `typecheck`, `tests`), grade (`proven` \| `qualified` \| `unknown` \| `contradicted`), note/limit text, recorded_at |
| **Relations** | Belongs to Correction and/or AnalysisRun |
| **Lifecycle** | Written at package/validate time for that Accept cycle · immutable for that cycle |

---

### 3.11 Verdict

| | |
|--|--|
| **Purpose** | Apex PR state for a HEAD / analysis |
| **Important fields** | `id`, pull_request_id, analysis_run_id, commit_sha, state (`pending` \| `healthy` \| `corrections_ready` \| `needs_judgment` \| `blocked` \| `error`), computed_at |
| **Relations** | Derived from Instances/Acts/Evidence completeness; published via CheckRun |
| **Lifecycle** | Recomputed on each analysis / decision / revalidation · prior rows may be kept for history |

**Precedence (product):** error > blocked > corrections_ready > needs_judgment > healthy > pending.

---

### 3.12 Decision

| | |
|--|--|
| **Purpose** | Human consent / responsibility records |
| **Important fields** | `id`, pull_request_id, actor_user_id (or GitHub actor), type (`accept` \| `dismiss` \| `override`), target instance/correction ids, commit_sha_at_decision, result (`succeeded` \| `failed`), created_at |
| **Relations** | Points at Instance/Correction; feeds HistoryEvent; Accept triggers bot commit + revalidation |
| **Lifecycle** | Append-only decision events · Override is rare (Strict + error) and does **not** create Healthy |

---

### 3.13 CheckRun

| | |
|--|--|
| **Purpose** | Published GitHub Check (or commit status) record for idempotency and audit |
| **Important fields** | `id`, pull_request_id, commit_sha, github_check_id / context name, conclusion mapping, description snapshot, updated_at |
| **Relations** | Mirrors Verdict + GateEffect publication |
| **Lifecycle** | Pending → terminal conclusion · updated in place on revalidation |

---

### 3.14 Outcome

| | |
|--|--|
| **Purpose** | Terminal merge attribution for Confidence — **Avoided \| Shipped \| Neutral** |
| **Important fields** | `id`, repository_id, pull_request_id, instance_id, signature_id, polarity (`avoided` \| `shipped` \| `neutral`), merged_at, attributed_at |
| **Relations** | From Instance at merge; feeds ConfidenceSnapshot |
| **Lifecycle** | **Append-only** after merge attribution · never backfilled from scores |

---

### 3.15 HistoryEvent

| | |
|--|--|
| **Purpose** | Append-only audit of analyses, accepts, dismissals, overrides, merges, posture/install changes |
| **Important fields** | `id`, repository_id, pull_request_id (nullable), type, payload (structured summary), created_at |
| **Relations** | Repository timeline; Web History UI |
| **Lifecycle** | Insert only · no destructive updates |

---

### 3.16 ConfidenceSnapshot

| | |
|--|--|
| **Purpose** | **Read model** for Overview — aggregates Outcomes for a repository/window |
| **Important fields** | `id`, repository_id, window_start/end (policy deferred), avoided_count, shipped_count, neutral_count, cold_start_cleared (bool; N≥5 complete merges), lead_inputs / dominant_signature_ids, computed_at |
| **Relations** | Derived from Outcomes; **not** a 0–100 gauge |
| **Lifecycle** | Recomputed periodically or on merge · may be ephemeral/materialized view |

**Cold start:** No “growing/falling” Confidence claims until enough complete-analysis merges (product: N=5).

---

## 4. Supporting concepts (fields, not separate products)

| Concept | Storage |
|---------|---------|
| **Act** | Field on Instance |
| **Posture** | Field on Repository |
| **InstallState** | Field on Repository (+ sync from GitHub Enforced detection) |
| **GateEffect** | Computed at publish time; may be snapshotted on CheckRun — not a vanity table |

---

## 5. Access control (intent)

- **RLS** for user-readable repository/history/overview data  
- **Service role** only on API/worker for webhook and job writes  
- Never expose service role to `apps/web`  

---

## 6. Design laws

1. Repository is the V2 unit of truth.  
2. Outcomes + History are append-only.  
3. Evidence grades live as first-class claims — not a single “confidence %” column as truth.  
4. Signature IDs are stable; history keeps the ID at event time.  
5. No score cosmology beside Verdict/Outcomes.  
6. Every table must justify: *safer to ship / honest memory?*  

---

## 7. Related documents

- [`DEVREFRACT_ENGINE_ARCHITECTURE.md`](./DEVREFRACT_ENGINE_ARCHITECTURE.md)  
- [`DEVREFRACT_REPOSITORY_STRUCTURE.md`](./DEVREFRACT_REPOSITORY_STRUCTURE.md)  
- [`DEVREFRACT_GITHUB_APP_ARCHITECTURE.md`](./DEVREFRACT_GITHUB_APP_ARCHITECTURE.md)  
- [`DEVREFRACT_MVP_IMPLEMENTATION_PLAN.md`](./DEVREFRACT_MVP_IMPLEMENTATION_PLAN.md)  
- Product: Core Objects · Confidence Model · Validation Contract  

---

*End of Database Schema (conceptual). SQL migrations derive from this document; they do not redefine it.*
