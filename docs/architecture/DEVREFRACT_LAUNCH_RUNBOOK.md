# DevRefract — Launch readiness

> **Status:** Ops companion · aligned with implemented app  
> **Scope:** Green typecheck → first real PR Accept. No new product cosmology.  
> **Product truth:** [`../CURRENT_PRODUCT.md`](../CURRENT_PRODUCT.md)

---

## 1. Local (with or without secrets)

```bash
pnpm install
pnpm typecheck
pnpm test
pnpm smoke          # health + memory overview (API running)
```

```bash
pnpm dev            # loads root .env; api :3001 + worker + web :5173
```

Individual processes:

```bash
pnpm dev:api
pnpm dev:worker
pnpm dev:web
```

### Web path (current)

1. `/signup` or `/login` — **Supabase email/password** (not GitHub OAuth)  
2. `/install` — open [Install GitHub App](https://github.com/apps/devrefract/installations/new), then continue  
3. `/install/repos` — pick repositories → stored via `POST /v1/repositories/connect`  
4. `/install/done` → Overview · Repositories · Settings  

Product routes are gated until App + ≥1 repo are set (`RequireOnboarded`).

Optional warm Overview demo:

```bash
DEVREFRACT_MEMORY_DEMO=warm pnpm dev:api
```

---

## 2. Secrets

Copy [`.env.example`](../../.env.example) → `.env` (and `VITE_*` into `apps/web/.env`):

| Variable | Required for |
|----------|----------------|
| `SUPABASE_URL` / `SUPABASE_ANON_KEY` / `VITE_SUPABASE_*` | Web Auth (email/password) |
| `SUPABASE_SERVICE_ROLE_KEY` | API/worker durable jobs + Outcomes |
| `GITHUB_APP_ID` / `GITHUB_APP_PRIVATE_KEY` | Live Checks / comments / bot commit |
| `GITHUB_WEBHOOK_SECRET` | Webhook HMAC (**required** when `NODE_ENV=production`) |
| `WEB_APP_BASE_URL` | Deep links in Checks (default `http://localhost:5173`) |

Apply V2 migrations under `supabase/migrations/` (`0001`–`0006`) to the Supabase project.

Auth dashboard: Site URL `http://localhost:5173`, redirect `http://localhost:5173/auth/callback`.

---

## 3. First real ecosystem path

GitHub App and Web App are **one ecosystem**. Accept stays on the Check; Web is account + memory.

1. GitHub App [devrefract](https://github.com/apps/devrefract) with Checks, PR comments, Contents write.  
2. Webhook → `https://<api-host>/webhooks/github` (tunnel for local).  
3. Create account on Web → install App → pick a **React/TypeScript** repo.  
4. Open a PR that triggers a known Signature (e.g. effect deps / fetch in component).  
5. Wait for Check **pending → terminal** (never treat pending as Healthy).  
6. If **Corrections ready**: **Accept Correction** on the Check (not on Web).  
7. Confirm bot commit + revalidation.  
8. Merge → Outcomes appear in Web after cold-start N.  

**Default Accept is on GitHub — Web remains first-class product UI.**

---

## 4. Honesty rules (do not regress)

- Incomplete / timeout analysis ⇒ **Error**, never Healthy  
- Installed ≠ protected / merge blocked (only Enforced)  
- Advise ⇒ no Accept CTA  
- Failed apply ⇒ never narrated as applied  
- No scores / health gauges as product truth  
- No GitHub OAuth for Web login  

---

## 5. Smoke

```bash
pnpm smoke
```

Expects API on `PORT` (default 3001) with `/health` and `/v1/memory/overview`.
