# Phase G.2 — Complete Product Loop

> **Status:** Delivered · 2026-07-22  
> **Scope:** Connect existing engine capability into a real user workflow  
> **Non-goals:** New detectors, new scanners, generative Correct, trust-model changes

---

## Workflow

```
Understand → Plan → Prepare → Approve (GitHub) → Validate → Deliver / Rollback → History
```

| Stage | Surface | Behavior |
|-------|---------|----------|
| **Understand** | Engine + worker | Analysis produces Instances, Corrections, ChangeSets, ImprovementPlan |
| **Plan** | Web repository page + `GET .../plan` | Ordered steps with Evidence, confidence, prepare capability |
| **Prepare** | `POST .../plan/steps/:id/prepare` | Marks packaged Correct for Accept; returns ChangeSet preview |
| **Approve** | GitHub Check `accept_correction` | Prefers prepared Correction; never auto-merge |
| **Validate / Deliver** | Worker apply path | Existing validate + rollback; `improvement_completed` on verified |
| **History** | `GET .../events` + Web | Real events only — no vanity health scores |

---

## What shipped

### Persistence (Part 1 / 7)

- Migration `0005_phase_g2_changeset_persistence.sql` — `change_sets`, `prepared_corrections`, multi-file Correction columns
- Analysis store: `replaceChangeSets`, `getStoredChangeSet`, prepared Correction APIs, `listHistoryEvents`
- Worker persists remembered ChangeSets after analysis; writes `analysis_completed` + `improvement_proposed`

### Plan → action (Part 2)

- Plan steps expose `canPrepare` / `prepareStatus` / `cannotPrepareReason`
- Prepare only when packaged Correct is ready — otherwise honest refuse:
  > “Refract can explain this improvement but cannot safely apply it yet.”

### ChangeSet visibility (Part 3)

- `MemoryChangeSetPreview` — files created/modified, reason, Evidence-backed confidence, validation requirements
- Web shows preview after prepare; Accept stays on GitHub

### Approval (Part 4)

- Unchanged GitHub Accept path
- Prepared Correction preferred when still ready for that PR/SHA

### Repository memory (Part 5)

Meaningful events: connected, analysis completed, improvement proposed, plan step prepared, change approved, applied, validation failed, verified, improvement completed, rollback

### Web (Part 6)

- Install pick → `POST /v1/repositories/connect` (store-backed ids)
- Repository page: integrity, plan with prepare actions, ChangeSet preview, event history

---

## Honesty boundaries

- No invented fixes
- No DEMO-only fake Corrects on prepare
- Web never applies code
- Missing Correct / Advise-only steps remain explain-only
- Confidence comes from existing packaging Evidence — not synthetic scores

---

## Tests

- `apps/api/src/memory/productWorkflow.test.ts` — connect → plan → prepare → Accept preference → honesty
- `packages/database/src/fileStore.test.ts` — ChangeSet + prepared Correction durability
