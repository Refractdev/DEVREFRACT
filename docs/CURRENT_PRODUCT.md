# DevRefract — Current product (source of truth for “what ships”)

> **Status:** Living · update when product behavior changes  
> **Authority:** Describes the **implemented** app. Product law still lives in [`product/`](./product/). If this file and an older experience note disagree on Auth/Install, **this file wins**.

**Guiding question:** *Does this make AI-generated code production-ready?*

---

## What Refract is

**Refract is an app that refactors AI-generated code** (React / TypeScript first) — cleaner, more organized, easier to maintain.

It is **not** “a GitHub App.” GitHub is how you connect repositories.

- **The app** = account, repos, history (Overview / Repos / Settings), and the engine that refactors.
- **GitHub** = where connected repos live, and where you approve a refactor (Check + one comment).
- **Engine** = deterministic analysis. No LLM creates findings or refactors.

---

## Auth (implemented)

| Fact | Detail |
|------|--------|
| Provider | **Supabase Auth** — email + password |
| Not used | GitHub OAuth / “Sign in with GitHub” |
| Env (web) | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` |
| Env (api/worker) | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` |
| Callback | `/auth/callback` = email confirm / password recovery only |

---

## Onboarding (implemented)

Gate: product routes require `RequireOnboarded`  
(`githubAppInstalled` **and** ≥1 `selectedRepos`).

```text
Signup / Login
    → /install
    → Connect GitHub (https://github.com/apps/devrefract/installations/new)
    → “I’ve installed — choose repositories”
    → /install/repos
    → /install/done
    → Overview (/)
```

Incomplete sessions that open `/` are redirected to `/install`.

---

## GitHub connection (implemented)

How Refract reaches repositories — not the product identity.

| Item | Value |
|------|-------|
| Listing on GitHub | https://github.com/apps/devrefract (GitHub shows **DevRefract**) |
| Connect URL | https://github.com/apps/devrefract/installations/new |
| Secrets | `GITHUB_APP_ID`, `GITHUB_APP_PRIVATE_KEY`, `GITHUB_WEBHOOK_SECRET` |
| Webhook path | `POST /webhooks/github` |
| Approve a refactor | On GitHub — **not** as the main button in the website |

---

## Runtime shape

| Piece | Tech |
|-------|------|
| Web | React 18 + Vite (`apps/web`) |
| API | Fastify (`apps/api`) |
| Worker | Node job poller (`apps/worker`) |
| Engine | `packages/engine` (TypeScript AST) |
| GitHub I/O | `packages/github` (Octokit App) |
| Data | Supabase Postgres (`packages/database`) + V2 migrations |
| Jobs | Postgres `jobs` table (no Redis required) |

`pnpm dev` loads root `.env`. If Supabase + GitHub App secrets exist, defaults prefer live store / live GitHub; otherwise memory + recording.

---

## Explicit non-goals (still true)

- GitHub OAuth for Web login  
- Accept / Correct inbox on Web  
- LLM-authored corrections or findings  
- Scores / health gauges as product truth  
- Installed ≠ Enforced (required check is a later Settings path)

---

## Related

| Need | Doc |
|------|-----|
| Product law | [`product/PRODUCT_BLUEPRINT.md`](./product/PRODUCT_BLUEPRINT.md) |
| Stack freeze | [`architecture/DEVREFRACT_V2_TECH_STACK_AND_ARCHITECTURE.md`](./architecture/DEVREFRACT_V2_TECH_STACK_AND_ARCHITECTURE.md) |
| Launch ops | [`architecture/DEVREFRACT_LAUNCH_RUNBOOK.md`](./architecture/DEVREFRACT_LAUNCH_RUNBOOK.md) |
| Screen map | [`experience/WEB_APP_SCREEN_INVENTORY.md`](./experience/WEB_APP_SCREEN_INVENTORY.md) |
| Public site copy | [`site/README.md`](./site/README.md) |
