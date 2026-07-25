# Refract — Foundation Locks

> **Status:** Registry of locked founder decisions (mechanism law index)  
> **Authority:** Subordinate to [`PRODUCT_BLUEPRINT.md`](./PRODUCT_BLUEPRINT.md). Detail lives in the linked contracts.  
> **Session:** Founder Decision Lock — foundation phase  
> **Rule:** Do not invent product behavior that contradicts a Locked row.

---

## Validation

| ID | Lock |
|----|------|
| **V5=C** | “Tests still pass” only when tests ran and passed. Typecheck is a separate claim. No tests ⇒ no tests claim. Thin suite ≠ overall health proof. |
| **V5b=C** | Healthy ✓ = analysis complete + no open Correct + no blocking needs-judgment + no validation failed + no error. Not bug-free / secure / staff-engineer. Advisories do not break the Healthy one-liner by default. Posture does not redefine Healthy. |
| **V6=C + Strict C3** | Claims fail-closed. Incomplete ≠ Healthy. Relaxed/Balanced: Warn on our infra failure (no Block). Strict: Block + explicit human Override. |
| **VAL-AMD=A** | See post-trust amendments — project validate + verified/failed + rollback. |

→ [`VALIDATION_CONTRACT.md`](./VALIDATION_CONTRACT.md)

## Correction

| ID | Lock |
|----|------|
| **C8=C + C8-S=S3** | Correct needs clear Signature + maintain≠author + blast OK + C8 evidence. If tests exist for the correction, they must pass for fully ready. No tests ⇒ Correct allowed without tests claim. Incomplete validation ⇒ degrade / withhold Ready. |
| Hierarchy | Correct → Advise → Refuse. Runtime may only **descend** Act. |
| **CORR-AMD=A · SMOKE-A** | See post-trust amendments — Plan/Restructure; smoke Tier A only. |

→ [`CORRECTION_SYSTEM.md`](./CORRECTION_SYSTEM.md)

## Intelligence

| ID | Lock |
|----|------|
| **INT-R + A3** | Detection = static/deterministic → Signature → Instance. LLM never creates Instances. Corrections = deterministic transforms only (no generative Correct in v1). LLM = copy/explanation enrichment only. |

→ [`INTELLIGENCE_PHILOSOPHY.md`](./INTELLIGENCE_PHILOSOPHY.md)

## Gate & install

| ID | Lock |
|----|------|
| **G1=B** | Default posture = Balanced. No posture picker at onboarding. |
| **G7=C** | Installed ≠ Enforced. “Protected” / “guarded merges” only when Enforced. |
| Matrix | Balanced Blocks when Correction ready unaccepted (if Enforced). Advise and our infra do not Block by default (except Strict+error). |

→ [`GATE_POSTURE.md`](./GATE_POSTURE.md)

## PR contract

| ID | Lock |
|----|------|
| **P1-S=C** | States: pending, healthy, corrections_ready, needs_judgment, blocked, error. Precedence: error > blocked > corrections_ready > needs_judgment > healthy > pending. “Blocked” copy only if Enforced. |
| **P1-A=C** | Accept = explicit → Refract bot commit. In-GitHub CTA. Partial yes. Accept-all only non-overlapping C8-ready set. Never auto / Advise / contradicted. |
| **P1-D=A** | Dismiss = PR-scoped. No sticky catalog. No auto false-positive. Override (Strict+error) is a **separate** act. |
| **P1-R=A** | Full re-analysis on Accept success, push/sync, retry, posture change. Override ≠ full revalidate. Never stale Healthy. |
| **P1-B=A+M1** | Author = Refract bot. Message `refract: apply <Signature> correction` + stable trailer. No force-push / history rewrite / bot merge. |
| **P1-G=Z** | Drafts: analyze, max Warn (no Block). Forks: analyze; Accept only if commit possible else Advise/diff. No-commit ⇒ no fake Accept. Automation PRs = normal. |

→ [`PR_PRODUCT_CONTRACT.md`](./PR_PRODUCT_CONTRACT.md)

## Launch scope

| ID | Lock |
|----|------|
| **LS1=C** | React + TypeScript-first; Next/React-like first-class; others by amendment. |
| **LS2=C** | GitHub-first wedge; conceptual host-agnostic engine; no multi-host v1. |
| **LS3=A+H1** | Named tool only with strong provenance. Default “This change…”. Analyze human PRs. |
| **LS4=C (v1)** | Security Advise-only; never Block/Correct/headline **in v1 launch**. |
| **LS4-AMD=A** | **Amendment:** Security becomes a **domain** under trust law (Horizon 3+). Correct only mechanical+local+high Evidence. Never CVE-spam catalog. |

→ [`LAUNCH_SCOPE.md`](./LAUNCH_SCOPE.md) · [`PRODUCT_VISION_LONG_TERM.md`](./PRODUCT_VISION_LONG_TERM.md)

## Signatures

| ID | Lock |
|----|------|
| **Sig1=B** | Signature = product failure mode; Detector = implementation; Instance = occurrence. |
| **Sig2=B + H-keep** | Product-gated lifecycle; history stays on ID at event time. |
| **Sig3=A** | Count instances; say “instances” not “issues”; evidence ≠ success. |
| **CAT-R (v1)** | 11 active structural Signatures; `generic_naming` Demoted. |
| **CAT-AMD=A** | **Amendment:** v1 set remains the structural core. Additional Signatures admitted by **domain** (Architecture / Security / Quality) via product gate — not detector dumps. |

→ [`SIGNATURE_MODEL.md`](./SIGNATURE_MODEL.md) · [`SIGNATURE_CATALOG_V1.md`](./SIGNATURE_CATALOG_V1.md) · [`ROADMAP.md`](./ROADMAP.md)

## Confidence

| ID | Lock |
|----|------|
| **CF-R** | Confidence = trust AI-speed change isn’t shipping our structural debt (outcomes). Unit = terminal Instance. Avoided / Shipped / Neutral. Dismiss+merge = Shipped. Advise/security = Neutral. Cold start N=5. Anti-vanity. No 0–100 gauge. Formula allowed as expression. Window → Metrics session. |

→ [`CONFIDENCE_MODEL.md`](./CONFIDENCE_MODEL.md)

## Repository intelligence

| ID | Lock |
|----|------|
| **RI-R (v1)** | Learn = History only. Architecture = analysis-time discovery. Truth = repo-level. No magical memory/embeddings. |
| **RI-AMD=A** | **Amendment:** Durable **Understanding artifacts** (ownership map, prior Plans, validated abstraction index) may persist as History-derived product objects — still rediscoverable/verifiable at analysis time. No embeddings-as-truth. |

→ [`REPOSITORY_INTELLIGENCE.md`](./REPOSITORY_INTELLIGENCE.md) · [`PRODUCT_VISION_LONG_TERM.md`](./PRODUCT_VISION_LONG_TERM.md)

## Core objects

| ID | Lock |
|----|------|
| **OBJ-R + S-OBJ-1 (v1)** | Canonical objects in Core Objects. Security = advisory Instance in v1 launch. |
| **OBJ-AMD=A** | **Amendment:** Add **ImprovementPlan** / **PlanStep**. Security Signatures may enter a Security domain catalog under trust law (Horizon 3+). Multi-file Correction payload allowed when Plan-approved. |

→ [`CORE_OBJECTS.md`](./CORE_OBJECTS.md)

---

## Post-trust amendments (registry)

| ID | Lock |
|----|------|
| **VIS-R** | Long-term destination = repository integrity under trust DNA. See [`PRODUCT_VISION_LONG_TERM.md`](./PRODUCT_VISION_LONG_TERM.md). |
| **VAL-AMD=A** | Project-class validate (tsc/test/lint/build when present) required to claim Verified; rollback on failed post-Accept validate. |
| **CORR-AMD=A** | Restructure = Plan-class change (Approve → multi-file apply). Local Correct remains maintain≠author. |
| **SMOKE-A** | Smoke/benchmark may auto-apply Tier A only; production never auto-applies without Accept. |

→ [`ARCHITECTURE_GAP_REPORT.md`](../architecture/ARCHITECTURE_GAP_REPORT.md) · [`IMPLEMENTATION_PLAN_POST_TRUST.md`](../architecture/IMPLEMENTATION_PLAN_POST_TRUST.md)

---

## Deferred (not foundation)

UI/UX · Pricing/GTM · Metrics windows · Catalog blurbs · Transform library execution · Flakes · Org rollups · Multi-host · Generative Correct

---

*Update this registry when a founder lock changes; then sync the linked contract.*
