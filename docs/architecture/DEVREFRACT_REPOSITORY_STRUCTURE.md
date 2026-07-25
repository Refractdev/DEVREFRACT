# DevRefract — Repository Structure

> **Status:** Official · frozen for V2 monorepo layout  
> **Audience:** Engineering  
> **Authority:** Subordinate to product constitution and `DEVREFRACT_V2_TECH_STACK_AND_ARCHITECTURE.md`  
> **Scope:** Folder layout, package responsibilities, dependency and import rules. No code.

**Philosophy:** Simple outside, deep inside.  
**Guiding question:** *Does this make AI-generated code safer to ship?*

---

## 1. Purpose

This document defines the **official monorepo structure** for DevRefract V2.

Goals:

- One product, one Engine, two surfaces  
- Clear boundaries that prevent architectural chaos  
- Shared ontology and contracts without duplication  
- No premature microservices  

---

## 2. Complete folder tree

```text
devrefract/
├── apps/
│   ├── web/                      # React + Vite + TypeScript — memory surface
│   │   ├── src/
│   │   │   ├── pages/            # Overview, Repositories, History, Account, …
│   │   │   ├── components/       # Product UI (Verdict/memory components, not domain logic)
│   │   │   ├── hooks/
│   │   │   ├── lib/              # Thin API clients, auth helpers
│   │   │   └── styles/           # Tokens + Tailwind entry
│   │   ├── public/
│   │   ├── index.html
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── vite.config.ts
│   │
│   ├── api/                      # Node + Fastify + TypeScript — REST + webhook ingest
│   │   ├── src/
│   │   │   ├── routes/           # HTTP handlers (thin)
│   │   │   ├── modules/          # Repository, Decision, Cockpit read, Auth, …
│   │   │   ├── jobs/             # Enqueue helpers only (execution in worker)
│   │   │   └── server.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   └── worker/                   # Background analysis jobs
│       ├── src/
│       │   ├── processors/       # Analysis, revalidation, outcome attribution
│       │   ├── claim/            # Job lease / claim loop
│       │   └── main.ts
│       ├── package.json
│       └── tsconfig.json
│
├── packages/
│   ├── engine/                   # THE MOAT — proprietary Intelligence Engine
│   │   ├── src/
│   │   │   ├── parsing/
│   │   │   ├── structural/
│   │   │   ├── graph/
│   │   │   ├── detection/
│   │   │   ├── signatures/
│   │   │   ├── transforms/
│   │   │   ├── validation/
│   │   │   ├── verdict/          # Pure Verdict inputs / helpers (no I/O)
│   │   │   └── index.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   ├── github/                   # GitHub App integration (external I/O)
│   │   ├── src/
│   │   │   ├── auth/
│   │   │   ├── webhooks/
│   │   │   ├── checks/
│   │   │   ├── comments/
│   │   │   ├── commits/
│   │   │   └── enforced/
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   ├── database/                 # Supabase access layer
│   │   ├── src/
│   │   │   ├── client/
│   │   │   ├── repositories/     # Data access for entities
│   │   │   └── types/            # Generated / hand types for tables (not product ontology)
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   └── shared/                   # Contracts / types / enums (ontology)
│       ├── src/
│       │   ├── ontology/         # Signature, Instance, Act, Correction, Evidence, …
│       │   ├── events/           # Job payload shapes, webhook event DTOs
│       │   └── index.ts
│       ├── package.json
│       └── tsconfig.json
│
├── docs/
│   ├── architecture/             # This folder — engineering foundation
│   └── …                         # Product constitution (as applicable)
│
├── package.json                  # Workspace root
├── pnpm-workspace.yaml           # (or npm/yarn workspaces equivalent)
└── tsconfig.base.json
```

Exact tooling filenames may vary; **boundaries must not**.

---

## 3. Responsibilities

### 3.1 Apps

| App | Role | Owns | Must not own |
|-----|------|------|--------------|
| **`apps/web`** | Memory surface | Overview / Confidence narrative, Repositories, History, Merge checks UI, Account | Engine execution, GateEffect truth, Accept as primary path, detector logic |
| **`apps/api`** | HTTP edge | Auth, webhook ACK + enqueue, REST for web, Accept/Dismiss/Override entrypoints | Long-running clone/scan, product ontology invention, UI |
| **`apps/worker`** | Heavy work | Claim jobs, clone HEAD, run Engine, persist results, publish Check/comment via `github`, Outcome on merge | User-facing UI, alternate Verdict cosmology |

### 3.2 Packages

| Package | Role | Owns | Must not own |
|---------|------|------|--------------|
| **`packages/engine`** | **Nucleus / moat** | Parsing, structural understanding, code graph, detection, Signature mapping, Instances, deterministic transforms, Evidence/validation, pure Verdict helpers | GitHub I/O, DB I/O, HTTP, React, LLM as decision-maker |
| **`packages/github`** | External integration | App auth, webhook verify helpers, Checks, comments, bot commits, Enforced detection | Signature catalog logic, transforms, Confidence aggregation |
| **`packages/database`** | Data access | Supabase clients, queries, persistence adapters for entities | Business rules that belong in Engine, GitHub API calls |
| **`packages/shared`** | Contracts | Canonical TypeScript types/enums for ontology and cross-app DTOs | Runtime side effects, framework imports, DB drivers |

---

## 4. Dependency graph (allowed)

```mermaid
flowchart TB
  web[apps_web] --> shared[packages_shared]
  web --> database[packages_database]
  api[apps_api] --> shared
  api --> database
  api --> githubPkg[packages_github]
  api --> engine[packages_engine]
  worker[apps_worker] --> shared
  worker --> database
  worker --> githubPkg
  worker --> engine
  database --> shared
  githubPkg --> shared
  engine --> shared
```

**Notes:**

- `api` may call **pure** Engine helpers for thin validation of payloads; **full analysis runs in `worker`**.  
- `web` talks to the world through **API + read models**, not by importing Engine transforms.  
- `database` and `github` depend only on `shared` (plus their SDKs).  

---

## 5. Import rules (hard)

### 5.1 `packages/shared`

| May import | Must not import |
|------------|-----------------|
| Nothing from other workspace packages | `engine`, `github`, `database`, any `apps/*` |

`shared` is the bottom of the dependency DAG.

### 5.2 `packages/engine`

| May import | Must not import |
|------------|-----------------|
| `shared` | `github`, `database`, `apps/*`, React, Fastify |

Engine is **pure intelligence** relative to I/O. Callers inject file maps / ASTs / workspace paths at the boundary.

### 5.3 `packages/github`

| May import | Must not import |
|------------|-----------------|
| `shared` (+ Octokit / GitHub SDKs) | `engine`, `database`, `apps/*` |

Publishes what API/worker already computed. Does not invent Signatures.

### 5.4 `packages/database`

| May import | Must not import |
|------------|-----------------|
| `shared` (+ Supabase client) | `engine`, `github`, `apps/*` |

Persistence only. Mapping rows ↔ ontology DTOs is allowed; detection is not.

### 5.5 `apps/worker`

| May import | Must not import |
|------------|-----------------|
| `shared`, `engine`, `github`, `database` | `apps/web`, React |

Primary orchestrator of analysis lifecycle.

### 5.6 `apps/api`

| May import | Must not import |
|------------|-----------------|
| `shared`, `database`, `github`; limited pure `engine` (types/helpers) | `apps/web`; must not run multi-minute scans inline on webhook request path |

### 5.7 `apps/web`

| May import | Must not import |
|------------|-----------------|
| `shared`; optionally typed clients from `database` **only if** limited to browser-safe Supabase Auth patterns — prefer API for domain reads | `engine` (especially transforms), `github` (server secrets), worker internals |

**Default:** Web → REST API only for domain data. Do not embed service-role keys.

---

## 6. Layer rules — can / cannot depend

| Layer | Can depend on | Cannot depend on |
|-------|---------------|------------------|
| Surfaces (`web`) | Shared contracts, API | Engine mutation, GitHub tokens |
| Edge (`api`) | Shared, DB, GitHub, enqueue | Owning detection logic as a second Engine |
| Compute (`worker`) | Shared, Engine, GitHub, DB | UI frameworks |
| Engine | Shared only | I/O packages / apps |
| Integrations (`github`) | Shared | Engine / DB |
| Data (`database`) | Shared | Engine / GitHub |
| Contracts (`shared`) | — | Everything else |

---

## 7. Anti-chaos rules

1. **One ontology.** Types for Signature / Instance / Act / Correction / Evidence / Verdict / Outcome live in `shared`. Do not redefine in apps.  
2. **One Engine.** No “quick detector” in `api` or `web` that bypasses `packages/engine`.  
3. **No cyclic packages.** If A imports B, B must not import A.  
4. **No domain duplication.** Copy/formatting for PR comments may live near `github` or worker publishers; **judgment** stays Engine + Verdict helpers.  
5. **No score modules.** No `healthScore`, vanity counters, or parallel “quality index” packages.  
6. **No microservice sprawl.** Three apps + four packages is the V2 ceiling unless volume forces a worker split *without* new product cosmologies.  
7. **Surfaces stay thin.** UI and HTTP handlers orchestrate; they do not become the product brain.  
8. **Docs over folklore.** Boundary changes require updating this document.

---

## 8. Mental model (short)

- **`engine`** = nucleus  
- **GitHub + Web** = surfaces (action vs memory)  
- **`shared`** = contracts  
- **`database`** = data access  
- **`github`** = external integration  

```text
        shared
       /  |  \
  engine  github  database
       \  |  /
     api + worker
          |
         web  (via API)
```

---

## 9. Related documents

- [`DEVREFRACT_ENGINE_ARCHITECTURE.md`](./DEVREFRACT_ENGINE_ARCHITECTURE.md)  
- [`DEVREFRACT_DATABASE_SCHEMA.md`](./DEVREFRACT_DATABASE_SCHEMA.md)  
- [`DEVREFRACT_GITHUB_APP_ARCHITECTURE.md`](./DEVREFRACT_GITHUB_APP_ARCHITECTURE.md)  
- [`DEVREFRACT_MVP_IMPLEMENTATION_PLAN.md`](./DEVREFRACT_MVP_IMPLEMENTATION_PLAN.md)  
- Stack freeze: `DEVREFRACT_V2_TECH_STACK_AND_ARCHITECTURE.md`

---

*End of Repository Structure. Change only with Engineering sign-off.*
