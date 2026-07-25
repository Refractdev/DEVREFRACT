# Refract — AI Signature Model

> **Status:** Locked · Sig1=B · Sig2=B+H-keep · Sig3=A  
> **Catalog content:** [`SIGNATURE_CATALOG_V1.md`](./SIGNATURE_CATALOG_V1.md)

---

## Definitions

| Term | Meaning |
|------|---------|
| **Detector** | Internal procedure emitting candidates |
| **Signature** | Stable product failure-mode identity (curated) |
| **Instance** | Concrete occurrence; Accept/Dismiss object; count unit |

A Signature exists because a **product failure mode deserves its own identity** — not merely because a detector can fire.

---

## Admission test

1. AI-plausible / structural (not style)  
2. Explainable in one human sentence  
3. Actionable (Correct, Advise, or honest Refuse)  
4. Not ESLint/Biome commodity  
5. Inside React/TS-first v1 scope  

---

## Lifecycle (Sig2)

Birth = product sign-off (ID, name, default Act, admission).  
Detector improvements may change recall without changing Signature ID.  
Rename label OK; meaning-change without new ID **forbidden**.  
Split/Merge = explicit product only; v1 history **H-keep** (old ID retains past events).  
Deprecate / Retire / Demote as defined in foundation session — history not erased.  
No experimental Signatures on the merge gate in v1.

---

## Counting (Sig3)

“14×” = **14 instances**. Copy: “14 instances”, never “14 issues”.  
Dedup exact duplicates on same HEAD; revalidate same HEAD ≠ new count.  
Error/incomplete analyses don’t count. Security Advise excluded from structural ×.  
Instance count = **engine evidence**, not product success (success = outcomes / Confidence).

---

## v1 honesty

Do not claim “your AI invented a unique signature” via clustering.  
Claim: curated failure modes + how often **this repo** hits them.

---

## Decision log

| ID | Status |
|----|--------|
| Sig1=B · Sig2=B+H-keep · Sig3=A | **Locked** |
