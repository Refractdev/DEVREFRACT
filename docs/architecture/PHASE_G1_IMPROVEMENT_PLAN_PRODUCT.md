# Phase G.1 — Productize ImprovementPlan (complete)

> **Status:** Complete  
> **Engine:** `0.11.0` (unchanged intelligence)  
> **Product:** Plan persistence + API + Repository integrity + PR plan section  
> **Date:** 2026-07-22

---

## Objective

Make existing engine intelligence visible:

```text
Analysis → ImprovementPlan → Persist → API → Web explanation → PR summary
Accept remains on GitHub
```

No new detectors. No trust-law changes. No engine redesign.

---

## What shipped

| Layer | Change |
|-------|--------|
| **Store** | `replaceImprovementPlan`, `getLatestPlan`, `listOpenInstancesForRepository`, `countReadyCorrectionsForRepository` |
| **DB** | Migration `0004_phase_g1_improvement_plans.sql` |
| **Worker** | Persists `result.improvementPlan`; passes plan into `buildPublishCopy` |
| **Publish** | Security labels + `### Improvement plan` + `### Security` sections; Accept unchanged |
| **API** | `GET .../plan`, `GET .../integrity` |
| **Shared** | `MemoryImprovementPlan`, `MemoryRepositoryIntegrity`, `buildRepositoryIntegrity` |
| **Web** | Repository page: Current state + Improvement plan (explain only) |

---

## Product boundary

| Surface | Role |
|---------|------|
| Web Repository | Understanding — state, plan, Evidence, uncertainties |
| GitHub Check/comment | Explanation + Accept Correction when ready |
| Engine | Still sole plan generator |

---

## Persistence flow

```text
analyzeHead → improvementPlan
  → store.replaceImprovementPlan(runId, plan, pullRequestId)
  → improvement_plans row (or memory/file snapshot)
  → getLatestPlan(repositoryId)
  → MemoryImprovementPlan / integrity summary
```

---

## Honesty rules preserved

- No vanity health scores  
- Unknowns stay unknown (`unknowns[]`, Evidence uncertainties)  
- Security Advise-first; never Block from weak confidence  
- Accept only for `corrections_ready`

---

## Out of G.1 (see G.2)

- Plan-step / Restructure Accept  
- Understanding snapshot tables  
- ChangeSet first-class UI  
- Real GitHub App install bridge

---

## Audit reference

Full gap analysis: [`PHASE_G_PRODUCTIZATION_AUDIT.md`](./PHASE_G_PRODUCTIZATION_AUDIT.md)
