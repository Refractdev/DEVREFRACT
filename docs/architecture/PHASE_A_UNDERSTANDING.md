# Phase A Delivery — Understanding Layer (Engine 0.6.0)

> **Status:** Shipped in code · trust kernel unchanged  
> **Date:** 2026-07-21  
> **Plan:** [`IMPLEMENTATION_PLAN_POST_TRUST.md`](./IMPLEMENTATION_PLAN_POST_TRUST.md)

---

## What shipped

| Capability | Location |
|------------|----------|
| `AnalyzeHeadResult.understanding` | `packages/engine/src/analyzeHead.ts` |
| Repository map | `understanding/repositoryMap.ts` |
| Graph v2 + exports / importedBy | `understanding/graphEnrichment.ts` + `graph/index.ts` |
| Blast radius | `understanding/blastRadius.ts` |
| Ownership + Evidence | `understanding/ownership.ts` |
| Domain discovery | `understanding/domains.ts` |
| Loader configs + higher tree cap | `packages/github/src/files/loadFileMap.ts` |
| Tests | `understanding/understanding.test.ts` |

---

## How this enables later phases

| Later phase | How Understanding helps |
|-------------|-------------------------|
| **ImprovementPlan** | Domains + ownership + severity feed ordered PlanSteps; mixed domains become Plan narratives (“Checkout mixes UI, API, validation”) |
| **Multi-file Correct** | `computeBlastRadius` + `importedBy` bound which files a mechanical Correct may touch |
| **Restructure** | Domain roots + responsibility mix identify move/extract candidates; blast Evidence gates Approve |
| **Security domain** | Ownership/data_access + framework map scopes where security Signatures are meaningful; never invent without Evidence |

---

## Trust kernel preserved

- No new Correct transforms or Signature spam
- No generative patches
- No silent production apply
- Unknown when evidence is weak (flat repos, missing package.json)
- Existing detector/transform/smoke tests remain green

---

## Next (Phase B)

Project validation adapter + rollback — do not start Plans/Restructure until validate can fail closed honestly.
