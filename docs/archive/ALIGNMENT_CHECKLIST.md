# Refract — Alignment Checklist

Checklist fechado contra [`REFRACT_CORE.md`](./REFRACT_CORE.md) (v2.0).

**Legenda**

| Status | Significado |
|--------|-------------|
| **DONE** | Condiz com o doc (backend) |
| **PARTIAL** | Existe mas incompleto vs doc |
| **MISSING** | Não implementado (backend) |
| **UI** | Doc assume dashboard; fora do scope backend-only |

**Última revisão:** 2026-06-24 (gap closure pass)

---

## Resumo executivo

| Categoria doc | Backend ~ | Nota |
|---------------|-----------|------|
| **1. Transform (pipeline)** | 90% | Detectores expandidos; testes multi-tipo; document step richer |
| **2. Security** | 85% | AI checks, dependency auto-PR, metrics trend/MTTR |
| **3. Monitor** | 75% | Push delta, timeline, export, alerts webhook+Slack, activity feed API |
| **4. Agent (MCP/CLI)** | 90% | MCP `paths[]`, GitHub Action workflow |
| **5. Govern** | 85% | Team analytics, activity feed, manage members, block agent |
| **UI / Dashboard** | 15% | Legacy issue-centric — **não alterado** |

**Veredito:** backend **quase completo** vs doc; UI continua desalinhada.

---

## 1. TRANSFORM

### 1.0 Orquestração | **DONE**

### 1.1 Detect | **DONE** (cobertura majoritária)

Novos detectores: `stateMutation`, `unusedTypes`, `inlineErrorHandling`, `retryLogic`, `similarLogic`, `inconsistentInterfaces`, `businessLogicInUi`, `undeclaredDependency`. Oversized split: `oversized-file`, `oversized-function`. Circular deps em `analyze.ts`.

### 1.2 Propose | **PARTIAL**

5 engine transforms + patch fixes; profundidade AST limitada em DECOMPOSE/MODULARIZE.

### 1.3 Approve | **DONE**

### 1.4 Execute | **PARTIAL**

Snapshot + syntax + virtual tsc; não `tsc` do projecto real.

### 1.5 Test | **DONE** (geração) / **PARTIAL** (execução)

Unit, component, integration, contract, security, benchmark generation + Vitest sandbox. Testes não commitados automaticamente no repo remoto.

### 1.6 Document | **DONE**

JSDoc, inline comments, CHANGELOG, release notes, README.refract.md section.

### 1.7 Deliver | **DONE**

PR pipeline + safety gate + GitHub quality/security status checks.

---

## 2. SECURITY | **85%**

| Item | Status |
|------|--------|
| Secret scanning | **DONE** |
| Vulnerability + AI checks (RLS, auth, validation, CSRF, rate limit) | **DONE** |
| Dependency audit OSV | **DONE** |
| Dependency auto-PR | **DONE** — `POST /api/security/dependency-patch` |
| Security gate + exceptions | **DONE** |
| Metrics + trend + MTTR stub | **DONE** |

---

## 3. MONITOR | **75%**

| Item | Status | API |
|------|--------|-----|
| Commit tracking | **DONE** | `commit_analyses` |
| Drift | **PARTIAL** | `drift_alerts` |
| Alerts webhook + Slack | **DONE** | `dispatchAlerts` + `settings` keys |
| Activity feed | **DONE** | `GET /api/govern/activity` |
| Push delta | **DONE** | `GET /api/monitor/push-delta` |
| Timeline | **DONE** | `GET /api/monitor/timeline` |
| Export CSV/JSON | **DONE** | `GET /api/monitor/export?format=csv` |
| Email alerts | **MISSING** | |

---

## 4. AGENT | **90%**

| Item | Status |
|------|--------|
| MCP tools (scan, issues, apply, pr, security, govern, telemetry) | **DONE** |
| MCP `paths[]` partial scan | **DONE** |
| CLI completo | **DONE** |
| GitHub Action | **DONE** — `.github/workflows/refract-security.yml` |
| Agent telemetry | **DONE** |
| `refract_explain` LLM | **PARTIAL** (templates) |

---

## 5. GOVERN | **85%**

| Item | Status | API |
|------|--------|-----|
| Guidelines file + org DB | **DONE** | |
| POST guidelines/policies | **DONE** | `POST /api/govern` |
| Roles | **DONE** | |
| Team analytics | **DONE** | `GET /api/govern/team`, bundle em `/api/govern` |
| Manage members | **DONE** | `POST /api/govern/team` |
| Activity feed org | **DONE** | `GET /api/govern/activity` |
| Block agent by telemetry | **DONE** | `shouldBlockAgent()` |
| Shared guidelines multi-repo sync | **PARTIAL** | |

---

## 6. UI | **15%** (unchanged)

Transform/proposals/hunks UI, govern editor, agent dashboard — **UI MISSING**.

---

## 7. Infra / DB | **DONE**

Todas as tabelas core + migrations 002/003 aplicadas no Supabase remoto.

---

## Ficheiros-chave desta passagem

| Área | Paths |
|------|-------|
| Detectores | `src/workers/detectors/*.ts` |
| Testes | `src/core/test/index.ts` |
| Document | `src/core/document/index.ts` |
| Security | `src/security/vulnerabilityScanner.ts`, `api/security/dependency-patch.ts` |
| Monitor | `api/monitor/push-delta.ts`, `timeline.ts`, `export.ts` |
| Govern | `api/govern/team.ts`, `activity.ts`, `src/core/govern/teamAnalytics.ts` |
| Alerts | `src/core/monitor/alerts.ts`, `api/_lib/alertSettings.ts` |
| MCP | `packages/mcp/src/api.ts` |
| CI | `.github/workflows/refract-security.yml` |

---

## O que falta para 100% real

1. **UI** — revamp completo (scope separado)
2. **Email alerts** — SMTP/provider integration
3. **tsc real** no projecto do cliente (não virtual file map)
4. **refract_explain** com LLM
5. **Profundidade** dos engine transforms (DECOMPOSE/MODULARIZE AST-level)
