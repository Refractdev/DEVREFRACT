# Smoke Test Report — Go-live (tenant + fail-closed + lease reaper)

> **Date:** 2026-08-17T12:46:38.822Z
> **Engine:** 0.16.0
> **API:** http://127.0.0.1:3001
> **Duration:** 114.4s
> **Verdict:** **PASS** (11/11 checks)

## What this smoke proves

1. A second account cannot list, read, or claim another account's GitHub installation.
2. Production process refuses memory store, demo fixtures, GitHub recording, and AUTH=off.
3. A crashed worker lease returns to pending so Checks do not stay pending forever.
4. Live API `/v1` is locked without a session; webhooks still require a delivery id.
5. Engine product promise (detect → plan → Correct → validate/rollback) is still green.

## Results

| Check | Result | Detail | Time |
|-------|--------|--------|------|
| Store: first claimer owns installation; second is denied | **pass** | vitest exit 0 | 10.4s |
| Store: expired leased jobs return to pending | **pass** | vitest exit 0 | 10.6s |
| Runtime: production refuses memory store / missing Supabase | **pass** | vitest exit 0 | 7.5s |
| API: user B cannot see or steal user A repos | **pass** | vitest exit 0 | 8.8s |
| API: GitHub install state HMAC round-trips | **pass** | vitest exit 0 | 7.4s |
| Runtime: production refuses recording mode and AUTH=off | **pass** | vitest exit 0 | 7.9s |
| Engine product smoke (Acme Checkout plants + Accept/validate/rollback) | **pass** | product promise green | 61.6s |
| Live API GET /health (http://127.0.0.1:3001) | **pass** | phase=6 | 0.1s |
| Live API GET /v1/memory/overview without bearer | **pass** | status=401 (401 expected when Supabase Auth is configured) | 0.0s |
| Live API GET /v1/github/installations without bearer | **pass** | status=401 (must not list all GitHub App installs) | 0.0s |
| Live API POST /webhooks/github without delivery id | **pass** | status=400 | 0.0s |

## Notes

- Unauthenticated `/v1` returning **401** is correct with Supabase configured. That is not a regression of Overview itself.
- GitHub App **Setup URL** must be `https://app.devrefract.com/install/callback` so claim runs after install.
- After deploy, click **Install GitHub App** once to bind the existing installation to your account (first claimer owns it).
- Stripe and CI were out of scope.
