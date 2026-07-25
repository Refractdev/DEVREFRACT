# Architecture Contract

> **Status:** Implemented (distribution loops v1)  
> **Path on disk:** `.refract/architecture.lock` (YAML)  
> **Package:** `@devrefract/engine` → `contract/` · types in `@devrefract/shared`

## Purpose

A versioned, repo-checked structural contract so architecture rules travel with the code (forks, PRs, agents). The Intelligence Engine can **generate**, **parse**, **validate**, and later **export** this document.

## Schema (v1.0.0)

| Field | Meaning |
|-------|---------|
| `version` | Document revision |
| `schemaVersion` | Contract schema (`1.0.0`) |
| `generatedAt` | ISO timestamp |
| `posture` | Product posture: `relaxed` \| `balanced` \| `strict` |
| `catalogVersion` / `engineVersion` | Provenance |
| `activeSignatures` | Signature ids in scope |
| `boundaries` | Layer rules (`fromLayer`, `toLayer`, `rule: allow\|forbid`) |
| `allowedDependencies` / `forbiddenDependencies` | npm package constraints |
| `structuralRules` | Named rules + optional signature ids |
| `metadata` | `source`, notes, optional `repositoryId` |

### Posture aliases (read-only)

YAML may use `observe` → `relaxed`, `guard` → `balanced`. Written contracts always use product vocabulary.

## Engine API

- `generateArchitectureContract` — from Understanding + graph layers + catalog  
- `parseArchitectureContract` / `parseContractFromYaml` / `serializeContractToYaml`  
- `validateAgainstContract` → `ContractViolation[]` with evidence  
- `violationsToDetectorCandidates` → Signature `architecture_contract_violation`  
- `exportContract(target)` — **stub** for `cursor` \| `claude` \| `codex` \| `mcp` (throws `not_implemented`)

`analyzeHead` always returns `architectureContract` + `contractViolations`. Missing lock file does not fail analysis.

## Required Check + AI Code Receipt

- Check run name: **`DevRefract`** (stable for GitHub Required / rulesets)  
- Gate labels: **PASS** / **WARNING** / **FAIL** via `computeGateEffect` × posture ([`GATE_POSTURE.md`](../product/GATE_POSTURE.md))  
- PR summary comment embeds an **AI Code Receipt** with deep links:  
  `{WEB_APP_BASE_URL}/repositories/{repositoryId}?instance={instanceId}`

Set `InstallState=enforced` when the DevRefract check is required on the branch.

## Reviewer Summons

Comment `/refract` on a PR → `issue_comment` webhook → analysis job with `trigger: summon` + `replyToCommentId` → upsert receipt + reply on the thread.

Reserved future tokens: `/refract architecture|debt|explain|boundaries` (accepted, ignored in v1).

## Export roadmap (not in this release)

Adapters under `packages/engine/src/contract/export/adapters.ts` reserve Cursor Rules, Claude Code, Codex, and MCP export shapes.
