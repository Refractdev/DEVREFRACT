# Refract — Gate & Posture Behavior

> **Status:** Locked · G1=B · G7=C · V6-Strict=C3  
> **See:** [`PR_PRODUCT_CONTRACT.md`](./PR_PRODUCT_CONTRACT.md) · [`VALIDATION_CONTRACT.md`](./VALIDATION_CONTRACT.md)

---

## Postures

| Posture | Intent | Default? |
|---------|--------|----------|
| Relaxed | Prefer warn over block | No |
| **Balanced** | Block when ready corrections wait unaddressed | **Yes (G1)** |
| Strict | Stricter guardian; infra error Blocks with Override | No |

No posture quiz at onboarding. Change later in Posture & Installation.

---

## Behavior matrix (product)

| Engine outcome | Relaxed | Balanced | Strict |
|----------------|---------|----------|--------|
| Healthy | Pass | Pass | Pass |
| Corrections ready (unaccepted) | Warn | **Block** | **Block** |
| Advisory only | Pass / light | Warn | Warn |
| Validation failed | Warn | Warn | Block |
| Engine / infra error | Warn | Warn | **Block + Override** |
| Security (v1) | Advise path only — **never Block** | same | same |

Engine error **never** maps to Healthy.

---

## Installed vs Enforced (G7)

| State | Meaning |
|-------|---------|
| **Installed** | App analyzes, comments, publishes check |
| **Enforced** | Refract check is **required** on protected branch/ruleset |

**“Protected” / “guarded merges”** = Enforced only.  
Installed allows first value without enforcement.  
Onboarding: single CTA to Enforce — not a settings maze.  
We use native GitHub mechanisms; we do not rebuild policies.

Under Installed-only: check may Fail on Corrections ready, but copy says **“Corrections ready”**, not “merge blocked.”

---

## Human control

- **Dismiss** = PR-scoped remove from open set (not sticky; no exception catalog).  
- **Override** = Strict+error only; separate from Dismiss; does not invent Healthy.  
- Authority: collaborators who can act on the PR; posture change = admin/tech lead.

---

## Decision log

| ID | Status |
|----|--------|
| G1=B · G7=C · matrix above · Dismiss PR-scoped · Override separate | **Locked** |
