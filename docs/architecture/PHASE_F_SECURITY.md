# Phase F — Security Domain Admission (Engine 0.11.0)

> **Status:** Complete · Catalog `1.5.0-security-domain`  
> **Law:** Same Trust Kernel as structural findings. Evidence before action. Advise-first.

---

## Goal

Add **Security** as a first-class Refract intelligence domain — software integrity problems inside code Refract understands — **not** a vulnerability scanner, CVE database, or Sonar clone.

```text
Repository → Understanding → Integrity Analysis (structural + security)
  → Instances → ImprovementPlan → ChangeSets (when Correct exists)
  → Validation → Delivery | Rollback
```

---

## What shipped

| Item | Detail |
|------|--------|
| `CatalogDomain` | `structural` \| `architecture` \| `security` \| `quality` on `SignatureRef` |
| Signatures (5) | `secret_in_source`, `dangerous_code_execution`, `unsafe_command_execution`, `sql_injection_risk`, `weak_cryptography` |
| Default Act | **Advise** for all five |
| Planning | `security_integrity` PlanStep family (high risk when severity high) |
| Understanding | Path / ownership / domain notes adjust confidence; tests/fixtures lower confidence |
| Corrects | **None** — intentional; no secret rotation, no auth rewrite |
| Fixtures | `security-insecure` (TP), `security-safe` (FP control) |

---

## Non-goals

- Dependency CVE feeds / SBOM scanners  
- Generative hardening / auth redesign  
- Block-by-default PR verdicts from Security  
- Separate Security pipeline, objects, or dashboard  

---

## Trust contracts

1. Every Security claim carries Evidence (AST + context notes).  
2. Weak Evidence → lower confidence + Advise.  
3. Security never bypasses Accept / Validation when a Correct eventually exists.  
4. Incorrect Security reports damage trust more than misses — prefer silence over invention.

---

## Follow-ups (not Phase F)

1. Mechanical Correct only when local + deterministic + high Evidence (e.g. proven identifier → `crypto.randomUUID`).  
2. Optional `unsafe_html_sink` under same admission bar.  
3. Plan Accept UX / PR surface for Security steps (product, not new engine domain).
