# Refract — Signature Catalog v1

> **Status:** Locked · **CAT-R** · amended **CAT-AMD=A** · subordinate to Blueprint + [`SIGNATURE_MODEL.md`](./SIGNATURE_MODEL.md)  
> **Birth:** CAT-BIRTH-B — curated by product, not a 1:1 mirror of detectors.

---

## Policies

1. Active catalog = product-signed Signatures only.  
2. AI-specific detectors that fail admission / honest Act under INT-R → **Demoted** until promotion.  
3. Generic detectors never become primary Signatures.  
4. **Structural v1:** 11 Signatures remain the structural core. **CAT-AMD=A / Phase F:** Security domain catalog admitted separately under trust law — never CVE spam.  
5. **Default Act** = product commitment; runtime may only **descend** Correct → Advise/Refuse; never elevate without approved transform.  
6. Active structural size v1 = **11**. Growth beyond v1 is by **domain admission**, not “11 forever.”  
7. Architecture Signatures (`layer_violation`, drilling, logic-in-UI) remain **Advise** for silent Correct; organization changes go through **ImprovementPlan / Restructure** (CORR-AMD=A).
8. Security Signatures default **Advise**; Correct only when mechanical, local, and high Evidence (none enabled in 0.11.0).

---

## Active Signatures (v1 structural)

| Stable ID | Human name | Default Act | Notes |
|-----------|------------|-------------|--------|
| `fetch_in_component` | Fetch-in-Component | **Correct** | Descend to Advise if no safe reuse target |
| `effect_deps_gap` | Effect-Deps-Gap | **Correct** | Descend if transform not deterministic |
| `state_explosion` | State-Explosion | **Correct*** | Remove fully unused useState only; else descend to Advise |
| `dead_state` | Dead-State | **Correct** | Only when removal is local and safe |
| `layer_violation` | Layer-Violation | **Advise** | Silent Correct forbidden; Plan/Restructure when admitted |
| `business_logic_in_ui` | Logic-in-UI | **Correct*** | Nested pure helpers → `domain/` extract; else descend to Advise |
| `prop_drilling` | Prop-Drilling | **Advise** | Wide refactors via Plan only |
| `duplicate_logic` | Duplicate-Logic | **Correct** iff canonical abstraction found at analysis-time; else **Advise** | |
| `effect_leak` | Effect-Cleanup-Gap | **Correct** | Mechanical cleanup |
| `missing_timeout` | Missing-Timeout | **Correct** when local pattern clear; else **Advise** | Runtime may Advise-only when lifecycle unclear |
| `missing_error_boundary` | Missing-Error-Boundary | **Advise** | |

---

## Security domain (Phase F · Engine 0.11.0)

| Stable ID | Human name | Default Act | Notes |
|-----------|------------|-------------|--------|
| `secret_in_source` | Secret-in-Source | **Advise** | Hardcoded keys/tokens/PEM; skips env + placeholders |
| `dangerous_code_execution` | Dangerous-Code-Execution | **Advise** | `eval` / `Function` / string timers |
| `unsafe_command_execution` | Unsafe-Command-Execution | **Advise** | Dynamic `child_process` / `shell:true` |
| `sql_injection_risk` | SQL-Injection-Risk | **Advise** | String-built SQL; skips safe ORM tagged templates |
| `weak_cryptography` | Weak-Cryptography | **Advise** | `Math.random` for security ids; weak hashes in sensitive context |

Candidate detector mappings: `secretInSource`, `dangerousCodeExecution`, `unsafeCommandExecution`, `sqlInjectionRisk`, `weakCryptography`.

---

## Demoted

| ID / area | Status | Why |
|-----------|--------|-----|
| `generic_naming` | **Demoted** | Lint-adjacent; weak product identity; fails Trust/admission bar |

Other AI-specific detectors not listed above remain Demoted/internal until product promotion.

---

## Decision log

| ID | Status |
|----|--------|
| CAT-R · CAT-BIRTH-B · 11 active · generic_naming Demoted | **Locked** |
| CAT-AMD=A · Phase F Security domain (5 Advise Signatures) | **Admitted** · Engine 0.11.0 |
