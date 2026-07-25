# Refract — Validation & Trust Contract

> **Status:** Locked · V5=C · V5b=C · V6=C+Strict C3 · amended VAL-AMD=A  
> **Authority:** Subordinate to [`PRODUCT_BLUEPRINT.md`](./PRODUCT_BLUEPRINT.md) · index [`FOUNDATION_LOCKS.md`](./FOUNDATION_LOCKS.md)

---

## Central law

> **Refract must never appear more confident than the evidence allows.**

---

## Evidence grades

| Grade | Meaning |
|-------|---------|
| **`proven`** | Required evidence for this claim collected and passed |
| **`qualified`** | Weaker path only; disclose limit |
| **`unknown`** | Evidence not obtained — no positive claim |
| **`contradicted`** | Evidence failed — must not make the positive claim |

Per-claim. Weakest grade wins for combined sentences.

---

## Claims (locked)

### “Tests still pass” (V5=C)

Only when automated tests were **executed** and passed.  
Typecheck ≠ tests (separate claim: “Typecheck passed”).  
No test suite ⇒ **never** tests-passed claim.  
Thin suite: literal “tests still pass” OK if runner passed; **never** alone proves overall Healthy.

### Healthy ✓ (V5b=C)

**Means:** Analysis completed successfully; no open Correct-class items; no unresolved needs-judgment that requires human decision; no validation failure; no engine/infra error.

**Does not mean:** bug-free, secure, all tests passed, staff-engineer equivalent.

Advisories do **not** break the Healthy one-liner by default.  
Posture changes **enforcement**, not the meaning of Healthy.

### Forbidden without evidence

Healthy after error · tests still pass without running tests · named agent without provenance · confidence trend without cold-start clearance · “fully validated” with partial checklist · staff-engineer as verdict.

---

## Infrastructure (V6=C + Strict C3)

| Concern | Philosophy |
|---------|------------|
| Claims | **Fail closed** — never invent green |
| Healthy | Impossible on incomplete analysis |
| PR state | `error` / `needs_judgment` — never silent Pass-as-Healthy |
| Relaxed / Balanced gate | **Warn** on our infra failure — do not Block merges for our outage |
| Strict gate | **Block + explicit human Override** (Override ≠ Dismiss; does not invent Healthy) |

Sandbox timeout / GitHub down / crash ⇒ no fake evidence packaging on Corrections (degrade per C8).

---

## Validation classes (VAL-AMD=A)

| Class | What it proves | Delivery language |
|-------|----------------|-------------------|
| **Engine sandbox** | Parse/apply/re-detect/syntactic integrity | Engine-ready |
| **Project validate** | Customer `tsc` / test / lint / build / import integrity when scripts exist (Engine 0.7+) | May claim those Evidence grades |
| **Verified** | Mutation lifecycle verdict **pass** | May Deliver as verified |
| **Failed** | Mutation lifecycle verdict **fail** | **Do not Deliver**; restore engine snapshot; worker may bot-commit `previousFileContent`; explain why |

### Validation object (Engine)

Each run records: step type · command · result · Evidence grade · timestamp · scope · confidence impact.  
Verdict: **pass** \| **warn** \| **fail**.

### Engine confidence vs Delivery confidence

| Layer | Meaning |
|-------|---------|
| **Engine confidence / Tier A\|B\|C** | Transform + sandbox packaging. **Tier A = Engine-ready, not unattended merge.** |
| **Delivery confidence** | From project `ValidationRecord` after Accept apply. Required for lifecycle `verified`. |

Production Accept (Engine 0.7.1+): load FileMap → bot commit → project validate → verified \| rollback.

Before considering a repository “improved,” prefer project-class Evidence covering:

- tests (when present)
- type checking (when present)
- linting (when present)
- build (when present)
- dependency / import–export integrity
- behavior-preservation / signature regression signals

Absent tooling ⇒ `unknown` — never invent green.

---

## Decision log

| ID | Status |
|----|--------|
| V5=C · V5b=C · V6=C · V6-Strict=C3 | **Locked** |
| VAL-AMD=A | **Locked** — project validate + verified/failed + rollback |
