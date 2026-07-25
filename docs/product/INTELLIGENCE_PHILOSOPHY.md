# Refract — Intelligence Philosophy

> **Status:** Locked · subordinate to [`PRODUCT_BLUEPRINT.md`](./PRODUCT_BLUEPRINT.md)  
> **Lock:** **INT-R + A3 copy-only** · see [`FOUNDATION_LOCKS.md`](./FOUNDATION_LOCKS.md)

---

## Central law

> Findings and corrections are **deterministic product machinery**. LLMs may explain; they must not invent debt or code in v1.

---

## Detection (locked)

1. **Source of truth** = static / deterministic analysis (AST, imports, structural rules).  
2. Pipeline: **Detector → Signature → Instance**.  
3. Every Instance maps to a curated Signature ([`SIGNATURE_CATALOG_V1.md`](./SIGNATURE_CATALOG_V1.md)).  
4. **LLM never creates Instances.**  
5. Replay ideal: same code revision + same catalog version ⇒ same Instance set.

---

## Correction generation (locked)

1. **Deterministic transforms only** in v1 (codemod / template / mechanical edit).  
2. **No generative Correct** (no LLM-authored diffs as Correct-class).  
3. If no safe deterministic transform ⇒ **Advise** or **Refuse**, not fake Correct.  
4. Must obey maintain≠author and blast rules ([`CORRECTION_SYSTEM.md`](./CORRECTION_SYSTEM.md)).  
5. Packaging obeys C8 + Validation Contract.

---

## LLM role (locked — A3)

Allowed: explanation / copy enrichment on top of deterministic findings.  
Forbidden: deciding that debt exists; writing Correction diffs; changing Act upward; inventing Signatures.

---

## Why this exists

Trust Non-Negotiable and Signature stability require replayable detection and minimal, explainable diffs. “Knows how AI fails” means **catalog + static intelligence**, not a larger model pretending to review.

---

## Decision log

| ID | Status |
|----|--------|
| INT-R + A3 | **Locked** |
