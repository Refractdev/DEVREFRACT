# Refract

An app that refactors AI-generated code — cleaner, more organized, production-ready.

GitHub is how you connect repositories. It is not the product.

| Doc | Path |
|-----|------|
| **What ships now** | [`docs/CURRENT_PRODUCT.md`](./docs/CURRENT_PRODUCT.md) |
| Product law | [`docs/product/`](./docs/product/) |
| Stack freeze | [`docs/architecture/DEVREFRACT_V2_TECH_STACK_AND_ARCHITECTURE.md`](./docs/architecture/DEVREFRACT_V2_TECH_STACK_AND_ARCHITECTURE.md) |
| Launch runbook | [`docs/architecture/DEVREFRACT_LAUNCH_RUNBOOK.md`](./docs/architecture/DEVREFRACT_LAUNCH_RUNBOOK.md) |
| Public site copy | [`docs/site/`](./docs/site/) |

---

## Monorepo

| Path | Role |
|------|------|
| `apps/web` | Product UI — Signup/Login → Connect GitHub → Overview · Repos · Settings |
| `apps/api` | Fastify — webhooks + `/v1/memory/*` |
| `apps/worker` | Analysis / Accept / Outcomes jobs |
| `packages/engine` | Intelligence Engine (deterministic) |
| `packages/github` | GitHub integration (I/O) |
| `packages/database` | Supabase / store |
| `packages/shared` | Ontology + DTOs |

---

## Quick start

```bash
pnpm install
cp .env.example .env   # fill Supabase + GitHub connection when ready
# also set VITE_SUPABASE_* in apps/web/.env for Auth

pnpm typecheck
pnpm test
pnpm dev               # api :3001 + worker + web :5173
pnpm smoke             # with API running
```

`pnpm dev` loads root `.env`. Without secrets it falls back to memory store + GitHub recording.

### Web journey

1. Create account / sign in (**email + password** via Supabase — not GitHub login)  
2. [Connect GitHub](https://github.com/apps/devrefract) → choose repositories  
3. Overview · Repositories · Settings  

**You approve refactors in GitHub. The website is not a second inbox.**

---

## Design / experience

| Area | Path |
|------|------|
| Docs index | [`docs/README.md`](./docs/README.md) |
| Design system | [`docs/design/`](./docs/design/) |
| Screen inventory | [`docs/experience/WEB_APP_SCREEN_INVENTORY.md`](./docs/experience/WEB_APP_SCREEN_INVENTORY.md) |
