# Refract — PR Product Contract

> **Status:** Locked · P1-S/A/D/R/B/G  
> **Philosophy:** Augment GitHub — one check, one summary comment, Accept → bot commit. No web inbox required.

---

## States (P1-S)

| State | Meaning |
|-------|---------|
| `pending` | Analysis running |
| `healthy` | V5b satisfied |
| `corrections_ready` | ≥1 Correct fully ready open |
| `needs_judgment` | Advise / uncertainty without ready Correct |
| `blocked` | Posture concludes Block (enforcement semantics) |
| `error` | Incomplete analysis / infra (V6) |

**Precedence:** error > blocked > corrections_ready > needs_judgment > healthy > pending.

**G7 bridge:** user-facing “blocked” / “merge blocked” **only if Enforced**. Else prefer “Corrections ready”.

---

## Accept (P1-A)

Explicit human authorization → **one atomic Refract bot commit** of eligible Correction(s).  
CTA in comment and/or check action. Confirm-diff step allowed if thin.  
**Partial Accept = yes.**  
Accept-all only if non-overlapping, safe set, all C8.  
Never: auto-accept, Accept Advise, Accept if contradicted.  
Failed commit ⇒ `error` / `needs_judgment` — never “applied”.  
Revalidation required after success.

---

## Dismiss (P1-D) & Override

**Dismiss:** PR-scoped responsibility; removes item from open set; recompute verdict; not sticky; not FP learning; not global settings.  
**Override (Strict+error):** separate act; lifts enforcement for incomplete analysis; does not dismiss findings; does not create Healthy.

---

## Revalidation (P1-R)

Full re-analysis on: Accept success, push/sync, retry after error, posture change.  
Override ⇒ no full required.  
Dismiss ⇒ honest recompute; sandbox optional if HEAD unchanged.  
During run ⇒ `pending`. Failure ⇒ `error`. New push invalidates stale Corrections.

---

## Bot commits (P1-B)

Author/committer = Refract App/bot.  
Message: `refract: apply <Signature> correction` + stable trailer.  
No force-push, history rewrite, or bot merge of the PR.  
Never ask to disable branch protection; fail honestly if push denied.

---

## Platform limits (P1-G = Z)

| Case | Rule |
|------|------|
| Draft PRs | Analyze; max enforcement = Warn (no Block) |
| Forks | Analyze; Accept only if commit possible; else Advise/diff, no Accept CTA |
| No commit capability | No fake fully-ready Accept |
| Dependabot / bots | Treat as normal PRs |

---

## Decision log

| ID | Status |
|----|--------|
| P1-S=C · P1-A=C · P1-D=A · Override separate · P1-R=A · P1-B=A+M1 · P1-G=Z | **Locked** |
