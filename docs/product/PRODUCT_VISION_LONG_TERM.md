# Refract — Long-term Product Vision

> **Status:** Product direction · amends v1 launch framing  
> **Authority:** Subordinate to Blueprint non-negotiables on **trust**. Supersedes experience copy that says Refract is “not repo integrity.”  
> **Companion:** [`ARCHITECTURE_GAP_REPORT.md`](../architecture/ARCHITECTURE_GAP_REPORT.md) · [`ROADMAP.md`](./ROADMAP.md)

---

## What Refract is

**Refract is the immune system for AI-generated code** — and, over time, the **repository integrity engine** that makes AI-speed change safe to ship.

It is **not**:

- a linter
- SonarQube / issue-score SaaS
- an aggressive auto-refactor bot
- a generative “rewrite my monorepo” agent

It **is**:

A senior-engineer-shaped system that **understands**, **discovers**, **explains**, **plans**, **corrects only when safe**, **asks for approval**, **validates**, and **delivers** a healthier codebase.

---

## The ten capabilities (product definition)

Given a real customer repository, Refract shall:

1. **Understand** the codebase (structure, ownership, dependencies, data/state flow).
2. **Discover** technical debt, architecture problems, AI-generated structural debt, quality issues, and **security** integrity issues — **Engine 0.11.0:** Security domain Advise-first (secrets, dangerous execution, unsafe shell/SQL, weak crypto).
3. **Explain** every finding with Evidence and confidence.
4. **Generate an Improvement Plan** (ordered, impact-aware) — **Engine 0.8.0:** domain-folded PlanSteps with Evidence; recommendation only (execution later).
5. **Apply safe Corrections** (deterministic patches).
6. **Require approval** before modifying production code.
7. **Auto-apply Tier A only in smoke/benchmark mode** (never silently in production).
8. **Improve repository organization** when appropriate (restructure via Plan + Approve) — **Engine 0.10.0:** Controlled RestructurePlans → ChangeSets; never unattended-safe.
9. **Validate** every change (project-class Evidence when available).
10. **Deliver** a healthier, production-ready result — or **rollback** and explain failure.

---

## Trust principles (immutable)

These do **not** get watered down by scope expansion:

1. Never modify production code without explicit Accept (smoke Tier A is an explicit mode).
2. Never claim more than Evidence allows.
3. Correct → Advise → Refuse; runtime may only **descend**.
4. Deterministic Corrects only — no LLM-authored patches as Correct.
5. Trust beats coverage — refuse when unsure.
6. Prefer fewer highly trusted fixes over many risky ones.

---

## Relationship to v1 (PR-native wedge)

**v1 was correct as a wedge:** merge-time gate on GitHub, scarce Corrects, React/TS AI debt.

**v1 is incomplete as the destination:** the destination is repository integrity with the same trust DNA.

| Concern | v1 | Long-term |
|---------|----|-----------|
| Primary surface | PR Check + comment | PR remains **production gate**; Web shows Plans / Confidence / memory |
| Discovery | 11 structural Signatures | Domains: Structural · Architecture · Security · Quality |
| Change shape | Single-file Correct | Local Correct + multi-file Plan/Restructure |
| Security | **Engine 0.11.0** Advise-first domain | Mechanical Correct only when Evidence allows |
| Validation | Engine sandbox | Sandbox + project CI Evidence |
| Rollback | Don’t Accept | Rollback bot commit after failed validate |

---

## Modes

| Mode | Behavior |
|------|----------|
| **Production** | Analyze → Plan/Correct → human Accept → apply → validate → deliver/rollback |
| **Smoke / Benchmark** | Same pipeline; may auto-apply **Tier A** Corrections only; never Tier B/C |
| **Advise-only** | Discovery + explanation; no patches |

---

## Success metric

Not “instances found.”  
Not “lines changed.”

**Debt avoided and validated improvements delivered — with Evidence a senior engineer would trust.**
