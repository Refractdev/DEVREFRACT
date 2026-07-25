# Architecture Gap Report — Refract long-term vision

> **Status:** Lead Architect audit · post–Engine 0.5 trust foundation  
> **Date:** 2026-07-21  
> **Authority:** Product/architecture amendments from this audit are **landed** in Blueprint, Foundation Locks, Core Objects, Correction/Validation/Launch/RI contracts, Engine Architecture, Vision, Roadmap, and Implementation Plan.  
> **Engine today:** `0.5.0` · Catalog runtime `1.4.0-production-trust`

---

## Executive verdict

**The trust foundation is real and should be kept.**  
**The current product law and Engine shape cannot, as written, become the full product vision.**

Today Refract is a **scarce, PR-native, single-file Correct system** with strong Evidence discipline.  
The vision requires a **repository integrity engine**: whole-repo understanding, multi-domain discovery (including security), improvement planning, approved restructuring, full validation, and delivery of a healthier codebase.

Those are not “more detectors.” They are **architectural and product-law expansions** that must preserve the trust model:

> Analyze → Explain → Plan → Approve → Apply → Validate → Deliver (or Refuse / Rollback)

---

## 1. What already supports the vision

| Capability | Why it is foundation-grade |
|------------|----------------------------|
| **Act hierarchy Correct → Advise → Refuse** | Senior-engineer discipline; never invent a fix |
| **Descend-only Act** | Runtime cannot quietly elevate Advise→Correct |
| **Evidence grades + weakest-wins** | Prevents overclaim |
| **Deterministic transforms (no generative Correct)** | Auditable, reviewable patches |
| **Trust tiers A/B/C + sandbox boost** | Separates auto-safe from approval-required |
| **Human Accept → bot commit** | Production never mutates without consent |
| **Smoke/benchmark autonomous apply of Tier A only** | Test mode ≠ production mode |
| **Instance presentation** (title, severity, confidence, why) | Explainability |
| **Correction audit trail** | Before/after confidence |
| **Outcome → Confidence model** | Trust accumulates from merge reality |
| **Installed ≠ Enforced honesty** | No fake merge protection |

These must **remain unchanged in spirit** even as scope grows.

---

## 2. What partially supports the vision

| Area | Partial today | Missing for vision |
|------|---------------|-------------------|
| **Codebase understanding** | Parse + structural + light graph on a FileMap | Full-repo load, symbols/types, ownership, dataflow, blast radius |
| **Discovery** | 11 AI-structural Signatures | Architecture plans, quality breadth, security domain, cross-language later |
| **Explain** | Finding presentation + Evidence claims | Plan-level narrative, impact/risk ownership |
| **Safe corrections** | 5 single-file Correct transforms | Multi-file patches, plan-scoped batches |
| **Approval** | GitHub Accept per Correction | Plan Accept, restructure Accept, smoke auto-Tier-A |
| **Validate** | Syntactic sandbox + re-detect | Real tests, lint, build, dep integrity, rollback |
| **Deliver** | Bot commit + revalidate job | Verified lifecycle, rollback commit, “repo health” delivery artifact |
| **Docs** | Strong v1 constitution | Vision/roadmap that authorize post-v1 domains without lying about v1 |

---

## 3. What fundamentally prevents reaching the vision (if left as-is)

These are **hard ceilings**, not polish gaps:

1. **Product law: “Security is not a product pillar”** (Blueprint NN9 / LS4) — vision requires security as a first-class domain under the same trust model.
2. **Product law: architecture moves ≠ Correct** + maintain≠author forbidding new layers — vision requires **approved restructuring**, not only line-local maintenance.
3. **CAT-R: 11 Signatures forever framing** — vision needs domain growth (structural / architecture / security) with admission control, not a permanent hard ceiling.
4. **RI-R: no persistent understanding beyond History** — vision needs durable (non-mystical) repo models: ownership maps, prior plans, validated abstractions — still analysis-grounded, not embeddings-as-truth.
5. **Correction model: single `filePath` + single-file bot commit** — blocks repository organization improvements.
6. **Validation model: tests/build always unknown** — cannot honestly “deliver production-ready” without CI-class Evidence.
7. **No Improvement Plan object** — vision step 4 has nowhere to live.
8. **No rollback product** — fail validation cannot “undo” beyond “don’t Accept.”
9. **PR-only value framing** (“web must not find issues”) — conflicts with whole-repo improvement surfaces unless reframed: **PR remains the production gate; Web can present Plans/memory.**
10. **Experience doctrine “not a repo health platform”** — must be rewritten: we *are* repo integrity, without becoming Sonar score spam.

---

## 4. Assumptions from 0.x that should be reconsidered

| 0.x assumption | Keep? | Reconsider to |
|----------------|-------|----------------|
| PR is the *only* product surface for value | Soften | PR is the **merge gate**; Plans/understanding may surface on Web |
| Security out of product identity | Change | Security is a **domain** under trust law, phased Correct |
| Correct = only reconnect to existing abstractions | Soften | Local Correct stays; **Restructure** is a separate approved Plan class |
| Catalog size = 11 forever | Change | v1 catalog frozen; **v2+ domains** admitted by product |
| Full-repo understanding is out of scope | Change | Required for Plans/restructure; PR analysis can still be scoped |
| Sandbox syntactic = enough for Tier A | Soften | Tier A for unattended/smoke needs **stronger** Evidence; syntactic Tier A stays “Engine-ready” |
| Never multi-file | Change | Multi-file only via Plan + blast Evidence + multi-file commit |
| LLM never in intelligence path | Keep for Correct | Allow LLM for Plan *explanation* only; still no generative Correct |
| Web must never triage findings | Soften | Web may show Plans/Confidence; **Accept remains GitHub-native** for production |

---

## 5. What must remain unchanged (good foundations)

1. Evidence-bounded claims — never overclaim Healthy/secure/staff-engineer.
2. Descend-only Act — never silent elevation.
3. No auto-apply in production without explicit Accept (smoke/benchmark exception for Tier A only, explicit mode).
4. Deterministic Correct patches — no LLM-authored diffs as Correct.
5. Trust > coverage — refuse when unsure.
6. Bot commits, no force-push / bot merge.
7. Fail-closed incomplete analysis.
8. Signature as product failure-mode identity (not detector dump).

---

## Target architecture (proposal)

```text
                    ┌─────────────────────────────┐
                    │     Repository Context       │
                    │  (full or PR-scoped FileMap) │
                    └──────────────┬──────────────┘
                                   ▼
                    ┌─────────────────────────────┐
                    │   Understanding Layer        │
                    │  parse · types · graph ·     │
                    │  ownership · dataflow        │
                    └──────────────┬──────────────┘
                                   ▼
                    ┌─────────────────────────────┐
                    │   Discovery Layer            │
                    │  Domains: Structural · Arch  │
                    │  Quality · Security (phased) │
                    │  → Signatures → Instances    │
                    └──────────────┬──────────────┘
                                   ▼
                    ┌─────────────────────────────┐
                    │   Planning Layer (NEW)       │
                    │  ImprovementPlan · steps ·   │
                    │  impact · risk · order       │
                    └──────────────┬──────────────┘
                                   ▼
              ┌────────────────────┴────────────────────┐
              ▼                                         ▼
     Local Correction                            Restructure Plan
     (single/multi file                        (multi-file moves,
      mechanical)                                extractions — Approve)
              └────────────────────┬────────────────────┘
                                   ▼
                    ┌─────────────────────────────┐
                    │   Trust Gate                 │
                    │  Evidence · Tier · Blast     │
                    └──────────────┬──────────────┘
                                   ▼
                    ┌─────────────────────────────┐
                    │   Approval                   │
                    │  Production: human Accept    │
                    │  Smoke: auto Tier A only     │
                    └──────────────┬──────────────┘
                                   ▼
                    ┌─────────────────────────────┐
                    │   Apply (bot commit/s)       │
                    └──────────────┬──────────────┘
                                   ▼
                    ┌─────────────────────────────┐
                    │   Validate (real CI class)   │
                    │  tsc · tests · lint · build  │
                    │  imports · behavior signals  │
                    └──────────────┬──────────────┘
                         pass │ fail
                              ▼
                    Deliver / Rollback + Explain
```

### Catalog boundaries (amended)

| Domain | Role | Correct? |
|--------|------|----------|
| **Structural (v1 core)** | AI React/TS debt | Yes when local+safe |
| **Architecture** | Layers, ownership, drilling | Advise → Plan/Restructure; Correct only with approved plan steps |
| **Security** | Secrets, XSS, unsafe sinks | Advise first; Correct only mechanical+local (e.g. remove hardcoded key pattern) with high Evidence |
| **Quality** | Dupes, dead code | Same trust rules |

**v1 catalog of 11 remains the shipped structural core.** Domains grow by product admission, not detector spam.

### Security integration

- Security Signatures live in a **Security domain catalog** (not demoted forever; not Sonar CVE dump).
- Same Act/Evidence/Accept rules.
- Never Block solely on weak heuristic without Enforced+posture policy.
- Prefer **Advise** until transforms are mechanical and sandbox+CI Evidence exist.

### Restructuring model

- Object: `ImprovementPlan` with ordered `PlanStep`s.
- Each step may be LocalCorrection or RestructureAction (file moves, extract module).
- Production: plan-level Accept (or step Accept).
- Smoke: may auto-apply only steps that are Tier A after validation.
- Blast radius Evidence mandatory; Refuse if public API break without explicit opt-in.

### Validation lifecycle

| Grade | Meaning |
|-------|---------|
| Engine sandbox | Syntactic + export/import + re-detect (today) |
| Project validate | tsc + test + lint + build in customer workspace / CI |
| Verified | Post-Accept validate passed; Correction lifecycle → `verified` |
| Failed | Do not Deliver; enqueue rollback bot commit when apply already landed |

---

## Doc / law actions from this audit

| Action | Document | Status |
|--------|----------|--------|
| Gap report (this file) | `docs/architecture/ARCHITECTURE_GAP_REPORT.md` | Done |
| Long-term vision | `docs/product/PRODUCT_VISION_LONG_TERM.md` | Done |
| Roadmap | `docs/product/ROADMAP.md` | Done |
| Foundation amendments | `FOUNDATION_LOCKS.md` | Done |
| Blueprint NN9/NN2/NN16–18 | `PRODUCT_BLUEPRINT.md` | Done |
| Engine target architecture | `DEVREFRACT_ENGINE_ARCHITECTURE.md` | Done |
| Core objects / Correction / Validation / Launch / RI | product contracts | Done |
| Experience identity | `PRODUCT_EXPERIENCE_STRATEGY.md` | Done |
| Implementation plan | `IMPLEMENTATION_PLAN_POST_TRUST.md` | Done |
| Indexes | `docs/README.md`, product/architecture READMEs | Done |

**Engine feature implementation does not begin in this audit pass.** Code follows Phases A→F in the implementation plan after Product confirms this direction.

