# Refract — Correction System Philosophy

> **Status:** Locked · C8=C · C8-S=S3 · hierarchy Correct→Advise→Refuse · amended CORR-AMD=A  
> **See also:** [`INTELLIGENCE_PHILOSOPHY.md`](./INTELLIGENCE_PHILOSOPHY.md) · [`SIGNATURE_CATALOG_V1.md`](./SIGNATURE_CATALOG_V1.md) · [`PRODUCT_VISION_LONG_TERM.md`](./PRODUCT_VISION_LONG_TERM.md)

---

## Hierarchy (locked)

```text
Correct if safe
    ↓
Advise if uncertain
    ↓
Refuse if unsafe
```

Non-Negotiable aspiration: prefer Correct when safe. Incomplete ⇒ Advise/Refuse — **never** hallucinate a fix.

---

## Acts

| Act | Meaning |
|-----|---------|
| **Correct** | Deterministic diff ready for Accept (C8 + catalog default allows) |
| **Advise** | Name the problem; no fully-ready Accept path |
| **Refuse** | Do not productize / do not act |

Runtime may only **descend** Act. Never elevate Advise→Correct without an approved transform.

**Never auto-apply in production** without explicit Accept.  
**Smoke/benchmark exception (SMOKE-A):** may auto-apply **Tier A only** when that mode is explicit.

---

## Safe correction (local)

Minimal · local to intent · reversible bot commit · explainable via Signature · within blast limits · **maintenance not authorship** · not `contradicted` by validation · coherent single intent.

**Maintenance** = reconnect to patterns/abstractions that **exist** in-repo (analysis-time), including mechanical multi-file patches within proven blast radius.  
**Authorship** = invent new business features or unproven greenfield product layers — **Refuse/Advise**.

---

## Restructure (CORR-AMD=A)

Repository organization improvements (move modules, extract reusable abstractions, fix boundaries) are **not** silent Corrects.

They follow:

```text
Analyze → Explain → ImprovementPlan → Approve → Apply → Validate → Deliver | Rollback
```

| Class | When Correct-shaped | Gate |
|-------|---------------------|------|
| **Local Correction** | Mechanical, blast-bounded, deterministic | Per-Instance Accept (or Plan step) |
| **RestructureAction** | File moves / extract + import rewrite | Plan-level (or step) Accept; blast Evidence required |

Public API breaks and dependency/lockfile edits remain **Refuse** unless an explicit product opt-in flag exists for that Plan.

---

## C8 — Minimum evidence for fully ready Correct (locked)

| Situation | Fully ready Correct? |
|-----------|----------------------|
| Typecheck (if applicable) passed + tests exist and passed | Yes — may claim both |
| Typecheck passed + no tests | Yes — never claim tests still pass |
| Tests discoverable but not run (infra) | No — degrade / withhold Ready |
| Validation `contradicted` | No |
| Outside React/TS launch scope | Not defined by this contract (out of scope) |

**VAL-AMD=A:** When project scripts exist, prefer project-class Evidence (`tsc` / test / lint / build) before narrating Tier A as “customer-validated.” Syntactic Engine sandbox alone remains Engine-ready, not Verified delivery.

---

## Blast / danger ⇒ never silent Correct

Public API breaks · unapproved architecture authorship · dependency/lockfile edits · overlapping conflicting diffs · generative diffs (forbidden as Correct).

Soft principles over hard LOC caps until amended.

---

## Decision log

| ID | Status |
|----|--------|
| C8=C · C8-S=S3 · descend-only Act · no production auto-apply · deterministic only | **Locked** |
| CORR-AMD=A · SMOKE-A · VAL-AMD=A (see Foundation Locks) | **Locked** |
