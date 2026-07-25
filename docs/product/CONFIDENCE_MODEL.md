# Refract — Confidence Model

> **Status:** Locked · **CF-R**  
> **Not:** chart specs, email cadence, or SQL.

---

## Meaning (Cf1=B)

> **Confidence** = belief, from outcomes on Refract-analyzed PRs, that AI-speed change is landing on the mainline **without accumulating the structural Signature debt** Refract exists to stop.

Not: Sonar score, % Healthy, Accept rate, scan busyness, security commodity, developer performance.

---

## Unit & polarity

**Unit** = Signature **Instance** with a **terminal merge-related outcome**.

| Outcome | Meaning |
|---------|---------|
| **Avoided** | Correct accepted (applied) before merge; instance not left open as Correct at merge |
| **Shipped** | Merged with instance still open, **or** Dismiss + merge (accept-risk) |
| **Neutral** | Abandoned PR; Advise-only / security advisory merges; non-terminal noise |

Dismiss does **not** count as false-positive learning. Advise/security do **not** move Avoided/Shipped.

---

## Expression vs definition

`Avoided / (Avoided + Shipped)` is an **allowed expression** of polarity — not the definition of confidence.  
Time window → Metrics session (deferred).

---

## Cold start

No “growing/falling” claims until **N=5** merges with **complete** analysis (not `error`) for that repository.  
Until then: teach empty state honestly.

---

## Anti-vanity (locked)

Never headline: raw instance counts as success, scan counts, Accept rate alone, severity pies, activity streaks, “issues found.”  
Hero = trust sentence / Avoided vs Shipped dynamics. Support: dominant Signatures, needs attention.  
**No 0–100 gauge in v1.**

---

## Phase 2 data obligation

Protected/analyzed PRs must produce durable events sufficient to classify terminal Outcomes (Accept, Dismiss, merge, Signature ID, repo, timestamps).

---

## Decision log

| ID | Status |
|----|--------|
| CF-R (all bullets above) | **Locked** |
| Time window | Deferred — Metrics session |
