# DevRefract V2 — Tech Stack and Architecture Freeze

> **Status:** Official · **stack freeze** for V2  
> **Audience:** Engineering, founders  
> **Authority:** Subordinate to product constitution ([`../product/`](../product/)). Sibling to other [`docs/architecture/`](./) docs; owns **tooling and runtime choices**. Layout/import rules live in [`DEVREFRACT_REPOSITORY_STRUCTURE.md`](./DEVREFRACT_REPOSITORY_STRUCTURE.md).  
> **Scope:** What we build with, where it runs, and how pieces connect. No tickets. No code.

**Philosophy:** Simple outside, deep inside.  
**Guiding question:** *Does this make AI-generated code safer to ship?*

---

## 0. Two “stacks” (do not conflate)

| Stack | Meaning | Lock |
|-------|---------|------|
| **Product analysis target** | Languages/frameworks DevRefract claims to understand on customer repos | React + TypeScript / JavaScript (LS1) |
| **DevRefract product infrastructure** | What we use to build and run DevRefract itself | This document |

Customer repos are **analyzed**. Our monorepo is **the product**. Different rules.

---

## 1. System shape (frozen)

```text
                    DEVREFRACT
                         │
              Intelligence Engine
                 packages/engine
                         │
           ┌─────────────┴─────────────┐
           │                           │
      GitHub App                   Web App
     (action UI)                 (product UI)
      packages/github              apps/web
                         │
              Backend edge + compute
           apps/api  ·  apps/worker
                         │
                   Supabase
              (Postgres · Auth · RLS)
                packages/database
```

| Piece | Role |
|-------|------|
| **Engine** | Moat — deterministic structural intelligence |
| **GitHub App** | Action UI — Check, comment, Accept/Dismiss (paired with Web) |
| **Web App** | Product UI — auth, install, memory (repos, history, Confidence), account — not a findings inbox; shell ≠ done |
| **API** | Fast HTTP edge: webhooks ACK + enqueue, REST for Web |
| **Worker** | Long jobs: clone HEAD, run Engine, persist, publish |
| **Shared** | One ontology everywhere |

**Ceiling:** three apps + four packages until volume forces a worker split **without** new product cosmologies.

---

## 2. Infrastructure stack (frozen)

| Concern | Choice | Notes |
|---------|--------|-------|
| **Language** | TypeScript (strict) | All apps and packages |
| **Runtime** | Node.js **≥ 20** | Engines field at repo root |
| **Package manager** | **pnpm** workspaces | `pnpm-workspace.yaml` |
| **Monorepo layout** | `apps/*` + `packages/*` | See Repository Structure |
| **Shared contracts** | `@devrefract/shared` | Ontology + job DTOs only |
| **Web UI** | **React 18 + Vite** | Memory surface SPA |
| **Web styling** | Design tokens (CSS variables); Tailwind allowed as utility layer | Obey Design System; no random hex sprawl |
| **HTTP API** | **Fastify** on Node | Thin routes; no multi-minute Engine on request path |
| **Background compute** | **`apps/worker`** Node process | Claim / lease jobs; runs Engine |
| **Database** | **Supabase** · PostgreSQL | Migrations under `supabase/migrations/` |
| **Auth** | **Supabase Auth** (email/password) | Web session; **not** GitHub OAuth; service role **server-only** |
| **GitHub integration** | **GitHub App** + Octokit (in `packages/github`) | Repo access, Checks, comments, commits, webhook verify — App install ≠ login |
| **Engine parsing** | **TypeScript Compiler API** (`typescript`) | TS/TSX first; no ESLint-as-Engine |
| **Jobs / queue** | Postgres-backed `jobs` table (lease/claim) | No mandatory Redis/SQS in V2 unless scale forces it |
| **Tests** | **Vitest** | Engine fixtures first; expand per phase |
| **Local env** | `.env` from `.env.example` | Never commit secrets |

### Hosting (V2 default)

| Surface | Default | Constraint |
|---------|---------|------------|
| **Web** | Static / SPA host (e.g. Vercel, Netlify, or same origin as API) | Browser never holds GitHub App private key or Supabase service role |
| **API** | Node host that can run Fastify | Webhook handler: verify → enqueue → **fast ACK** |
| **Worker** | **Long-lived Node process** (same host family or dedicated) | Full analysis must not depend on short serverless request timeouts |

V2 prefers an explicit **worker** over “run the Engine inside a serverless webhook.” Hosting vendors may change; the **ACK + worker** shape does not.

---

## 3. Analysis target stack (product honesty)

From [`LAUNCH_SCOPE.md`](../product/LAUNCH_SCOPE.md) (LS1 / LS2):

| In (v1) | Out (not silently supported) |
|---------|------------------------------|
| TypeScript / JavaScript + **React** (Next.js / React-like when compatible) | Vue, Svelte, Angular, Java, Go, Rust, Python, mobile-native, IaC as primary |
| **GitHub** PRs as the only VCS action surface | Multi-host VCS abstractions “just in case” |

Expand only by **explicit amendment** to Launch Scope + this freeze.

---

## 4. Package ↔ technology map

| Workspace unit | Primary tech | Must not |
|----------------|--------------|----------|
| `apps/web` | React, Vite, TS | Import Engine transforms; hold server secrets |
| `apps/api` | Fastify, TS | Run full PR analysis inline on webhook |
| `apps/worker` | Node, TS | Ship UI; invent a second Verdict cosmology |
| `packages/engine` | TS + TypeScript AST | Import `github` / `database`; LLM as Instance creator |
| `packages/github` | Octokit / GitHub APIs | Own Signature catalog or transforms |
| `packages/database` | `@supabase/supabase-js` | Detection / business judgment |
| `packages/shared` | TS types only | Side effects, frameworks, DB drivers |

Dependency DAG (allowed): see [`DEVREFRACT_REPOSITORY_STRUCTURE.md`](./DEVREFRACT_REPOSITORY_STRUCTURE.md) §4–5.

---

## 5. Runtime data flow

```text
GitHub webhook
      │
      ▼
 apps/api  ──verify signature──▶ enqueue job (Postgres)
      │                              │
   fast 2xx                          ▼
                              apps/worker
                                     │
                     clone / load HEAD file map
                                     │
                                     ▼
                           packages/engine
                           analyzeHead(...)
                                     │
                                     ▼
                         persist via packages/database
                                     │
                                     ▼
                    packages/github → Check + one Comment
```

Web App reads memory through **API** (and browser-safe Auth). It does not call the Engine.

---

## 6. Explicit non-choices (V2)

Do **not** introduce these without amending this freeze:

| Rejected / deferred | Why |
|---------------------|-----|
| ESLint / Biome as the Engine | Commodity lint ≠ product identity |
| Next.js as our Web framework (default) | Vite SPA is frozen; Next is an **analysis target**, not our UI host |
| LLM creates Instances / Signatures / Correct | Intelligence Philosophy INT-R |
| Redis / Kafka / k8s as day-one requirements | Premature; Postgres jobs suffice |
| Microservice per Signature | One Engine package |
| Score / health-index services | Forbidden product cosmology |
| Multi-VCS adapters before GitHub loop works | Launch Scope LS2 |
| Embedding “memory brain” as architecture | Repository Intelligence law |

---

## 7. Security & secrets

| Secret | Where |
|--------|-------|
| GitHub App private key / webhook secret | API / worker env only |
| Supabase service role | API / worker env only |
| Supabase anon key | Web (RLS-enforced) only if used; prefer API for domain reads |
| User JWTs | Web → API |

Never embed service-role or App keys in `apps/web` builds.

---

## 8. Amendment rule

Changing a **frozen** row in §2 or §3 requires:

1. Written amendment in this file (what / why / date)  
2. Alignment check against Blueprint + Launch Scope  
3. Update of Repository Structure or phase plan if boundaries move  

Folklore in chat is not a stack change.

---

## 9. Related documents

| Document | Owns |
|----------|------|
| [`DEVREFRACT_REPOSITORY_STRUCTURE.md`](./DEVREFRACT_REPOSITORY_STRUCTURE.md) | Folders, imports, package roles |
| [`DEVREFRACT_ENGINE_ARCHITECTURE.md`](./DEVREFRACT_ENGINE_ARCHITECTURE.md) | Engine pipeline stages |
| [`DEVREFRACT_DATABASE_SCHEMA.md`](./DEVREFRACT_DATABASE_SCHEMA.md) | Conceptual schema |
| [`DEVREFRACT_GITHUB_APP_ARCHITECTURE.md`](./DEVREFRACT_GITHUB_APP_ARCHITECTURE.md) | GitHub action surface |
| [`DEVREFRACT_V2_IMPLEMENTATION_EXECUTION_PLAN.md`](./DEVREFRACT_V2_IMPLEMENTATION_EXECUTION_PLAN.md) | Build phases |
| [`../product/LAUNCH_SCOPE.md`](../product/LAUNCH_SCOPE.md) | Analysis target + GitHub-first honesty |
| [`../design/DEVREFRACT_DESIGN_SYSTEM.md`](../design/DEVREFRACT_DESIGN_SYSTEM.md) | Visual / token law for Web |

---

*Stack freeze for V2. Implementation follows the execution plan; it does not invent alternate platforms.*
