# Refract — Master Overview

**Status:** Orientation layer · executive constitution / onboarding overview  
**Audience:** Anyone new to the team (≈15–20 minutes)  
**Role:** Summarize and orient. **Does not replace** detailed specifications.  
**Authority:** Subordinate to [`PRODUCT_BLUEPRINT.md`](./PRODUCT_BLUEPRINT.md). If this overview disagrees with the Blueprint or Foundation contracts, **those win**. If this overview disagrees with legacy notes (e.g. older tier tables), see [Decision conflicts](#decision-conflicts).

**Category line:**

> Refract is the merge-time immune system for AI-speed development.

---

# 1. Executive Summary

| | |
|--|--|
| **Problem** | AI coding tools made writing cheap and fast. Review and structural judgment did not scale. Plausible structural debt reaches the mainline at AI speed. |
| **Category** | **AI Code Integrity** — integrity at merge for AI-speed change, not “AI code review.” |
| **Solution** | A PR-native immune system: named Signatures, Evidence, safe Correction when earned, Accept → bot commit → revalidate, Enforce when chosen, Outcomes → Confidence over time. |
| **Business thesis** | Sell **repository coverage** under full integrity protection (Signal demonstrates; Integrity protects continuously; Scale is enterprise pulled by usage). Do not sell activity (PRs, scans, Accepts) or seats as the wedge meter. |

---

# 2. The Category

### AI Code Integrity

The discipline of ensuring code produced at AI speed lands on the mainline **without accumulating the structural Signature debt** Refract exists to stop — via detection, honest Advise/Refuse or safe Correct, merge gating, and outcome memory.

### The merge-time immune system

Refract acts at the **pull request** — the chokepoint every change passes through, regardless of which editor or agent produced it. Healthy merges stay quiet. Risky merges get a precise verdict and, when safe, a shippable correction.

### Why we are not AI code review

Review bots optimize for **more comments** when human attention is scarcest. Refract optimizes for **named structural debt**, **scarce Correct**, and **merge confidence** — removing work, not adding triage.

### Why the merge is the critical point

Writing is no longer the bottleneck. **Judgment at merge is.** Guarding earlier or only in dashboards misses where production risk is accepted.

**Detail:** [`PRODUCT_BLUEPRINT.md`](./PRODUCT_BLUEPRINT.md) §1 · [`PRODUCT_EXPERIENCE_STRATEGY.md`](./PRODUCT_EXPERIENCE_STRATEGY.md)

---

# 3. Product Philosophy

| Principle | Meaning |
|-----------|---------|
| **PR is where the product appears** | Default path: check + one summary; Accept in GitHub. Web app builds trust over time — not a findings home. |
| **Repository is where memory lives** | Unit of truth in v1: Posture, InstallState, History, Outcomes (repo-level). |
| **Outcomes create Confidence** | Confidence = trust that AI-speed change isn’t shipping our Signature debt — from Avoided / Shipped / Neutral. No fake 0–100 gauge. Cold start until N=5 complete merges. |
| **Silence is a feature** | Proven Healthy → calm one-liner, not a report. |
| **Correct is scarce and trustworthy** | Correct only when C8/Evidence allows; runtime may descend Act, never inflate; never auto-apply. |
| **Installed ≠ Protected** | Installed = analyze + comment + check. **Enforced** = required check. “Protected” / “merge blocked” language only when Enforced. |

**Non-negotiables (short list):** PR is the product · confidence over issue count · Correct/Advise/Refuse · AI structural debt (not commodity lint) · opinionated over configurable · never claim more than evidence allows.

**Detail:** Blueprint Non-Negotiables · [`GATE_POSTURE.md`](./GATE_POSTURE.md) · [`CORRECTION_SYSTEM.md`](./CORRECTION_SYSTEM.md) · [`CONFIDENCE_MODEL.md`](./CONFIDENCE_MODEL.md) · [`CORE_OBJECTS.md`](./CORE_OBJECTS.md)

---

# 4. Product Structure

Commercial packaging below reflects **Pricing Strategy v2** (approved strategy session). Mechanism behaviour remains defined by Blueprint + contracts.

## Signal (free)

| | |
|--|--|
| **Purpose** | Demonstrate the category; prove Refract is not a comment bot. |
| **Experience** | GitHub App → one repo → PR Verdict / Signature / Evidence / Correction preview. |
| **Aha moment** | **One lifetime successful Accept** per account (bot commit + revalidate). |
| **Limits** | 1 repo · no Enforce · no Outcomes/Confidence curve · no “protected” copy · further Accepts require Integrity |

## Integrity (paid · self-serve)

| | |
|--|--|
| **Purpose** | Real, continuous AI Code Integrity **coverage**. |
| **Paid value** | Unlimited Accept on covered repos · Outcomes · Confidence/Overview · Enforce available. |
| **Protection** | Full loop on covered repositories; expansion = add covered repos. |
| **Expansion** | +repositories under full coverage — not +seats, not +PR volume. |

## Scale (enterprise · sales)

| | |
|--|--|
| **When** | Customer **pulled** out of self-serve (monorepo/org ACV, procurement, SSO, org-wide coverage). |
| **Why** | Capture org-scale integrity without inventing Govern early. |
| **Why not now as self-serve** | Wedge is developer-first; enterprise returns pulled by usage (Blueprint). Launch motion = Contact / sales only. |

**Detail (product behaviour):** Blueprint §5–6 · PR / Gate / Confidence contracts.  
**Detail (packaging):** Pricing Strategy v2 / Launch Strategy v1 — see [References](#10-references).

---

# 5. Core Product Loop

```text
Detect → Signature → Evidence → Correction → Accept → Revalidate → Outcome → Confidence
```

| Stage | Role |
|-------|------|
| **Detect** | Deterministic/static analysis emits candidates (LLM does not invent Instances). |
| **Signature** | Product name of the structural failure mode (not detector jargon). |
| **Evidence** | Graded claims (`proven` / `qualified` / `unknown` / `contradicted`) — inspection over %. |
| **Correction** | Deterministic diff when Act=Correct and C8 holds; else Advise/Refuse. |
| **Accept** | Explicit human consent → Refract bot commit on the PR branch. |
| **Revalidate** | Full re-analysis; Verdict/Gate update from reality. |
| **Outcome** | At merge terminal: Avoided / Shipped / Neutral per Instance rules. |
| **Confidence** | Trust narrative from Outcomes over time (repo-scoped; honest cold start). |

**Detail:** [`PR_PRODUCT_CONTRACT.md`](./PR_PRODUCT_CONTRACT.md) · [`CORRECTION_SYSTEM.md`](./CORRECTION_SYSTEM.md) · [`INTELLIGENCE_PHILOSOPHY.md`](./INTELLIGENCE_PHILOSOPHY.md) · [`CONFIDENCE_MODEL.md`](./CONFIDENCE_MODEL.md) · [`UX_FLOWS_AND_STATE_MODEL.md`](./UX_FLOWS_AND_STATE_MODEL.md)

---

# 6. Pricing & Business Model

| Concept | Decision (Pricing Strategy v2) |
|---------|--------------------------------|
| **Value unit** | AI Code Integrity — merge-time integrity for a codebase |
| **Billing unit** | **Repository under full coverage** (Integrity loop) |
| **Expansion** | Add covered repositories; Scale for org/monorepo via sales |

### Why we do not charge for

| Meter | Why not |
|-------|---------|
| **PRs** | Silence is a feature; healthy PRs must not cost more |
| **Scans / usage** | Anti-vanity; would punish running the immune system |
| **Accepts / Corrections** | Correct is scarce; taxing Accept punishes the core loop |
| **Seats (wedge)** | Value is on the PR without requiring every author to have a Refract seat; seats are not the growth engine (“We price codebase coverage, not PR authors”) |

Seats may appear only as **Scale contract packaging** if procurement requires named admins — never as self-serve value meter.

**Numeric prices:** Decision required (strategy deferred dollar amounts).  
**Integrity repo pack size:** Decision required.

---

# 7. Launch Strategy

Summary of **Launch Strategy v1** (first ~90 days):

| Phase | Focus |
|-------|--------|
| **MVP** | PR experience (Verdict → Accept path) · Signal 1-Accept gate · Integrity entitlements (coverage, Outcomes, Enforce) · install onboarding · instrumentation |
| **First users** | Small ICP (React/TS · GitHub · AI-heavy) · interviews after first Accept |
| **Activation** | Optimize to **first successful Accept** |
| **Metrics** | Early North Star: weekly repos with successful Accept · Conversion: Accept → Integrity · Retention: repos with ≥5 Outcomes still installed |
| **Validation** | Category not perceived as review bot · Correct trust · paywall on second Accept |

**Detail:** Launch Strategy v1 — see [References](#10-references). Sequencing of *code* migration remains [`TRANSFORMATION_PLAN.md`](./TRANSFORMATION_PLAN.md) / [`IMPLEMENTATION_SEQUENCING.md`](./IMPLEMENTATION_SEQUENCING.md).

---

# 8. What We Build Now

Launch-critical (aligned to contracts + Launch Strategy v1):

1. GitHub App install → repository bind (Installed)  
2. PR check + single summary (Verdict hierarchy, Signature language)  
3. Correction preview + **Accept → bot commit → revalidate** (P1)  
4. Signal entitlement: **1 lifetime successful Accept** / account  
5. Integrity: unlimited Accept on covered repos · Outcomes write path · Confidence/Overview with cold-start honesty · Enforce CTA (G7)  
6. Coverage billing entitlements (repos) — no usage/seat meters  
7. Landing copy: AI Code Integrity / immune system (not “AI review”)

Stack/host honesty: React+TypeScript-first, GitHub-first ([`LAUNCH_SCOPE.md`](./LAUNCH_SCOPE.md)).

---

# 9. What We Explicitly Do Not Build

| Do not build (early / wedge) | Why |
|------------------------------|-----|
| **Govern / enterprise suite** | Dilutes wedge; Blueprint removed early enterprise bet |
| **Seat-based growth product** | Violates coverage thesis and PR viral loop |
| **Usage / PR / Accept billing** | Conflicts with silence, scarce Correct, anti-vanity |
| **Findings inbox / Transforms-as-home** | Wrong center of gravity |
| **Health scores / threshold gates** | False confidence |
| **Complex dashboards / vanity KPIs** | Confidence ≠ issue count |
| **Detector settings catalogs** | Zero-config |
| **Security as co-equal pillar** | Advise-only lateral in v1 |
| **Multi-host promises** | GitHub wedge first |
| **Generative Correct (v1)** | Trust / blast-radius laws |

---

# 10. References

## Detailed specifications (in-repo · keep using these)

| Document | Use for |
|----------|---------|
| [`PRODUCT_BLUEPRINT.md`](./PRODUCT_BLUEPRINT.md) | Highest authority — identity, non-negotiables, architecture |
| [`FOUNDATION_LOCKS.md`](./FOUNDATION_LOCKS.md) | Locked decision index |
| [`CORE_OBJECTS.md`](./CORE_OBJECTS.md) | Canonical objects |
| [`PR_PRODUCT_CONTRACT.md`](./PR_PRODUCT_CONTRACT.md) | PR states, Accept/Dismiss, bot commits |
| [`GATE_POSTURE.md`](./GATE_POSTURE.md) | Posture · Installed vs Enforced |
| [`CORRECTION_SYSTEM.md`](./CORRECTION_SYSTEM.md) | Correct / Advise / Refuse · C8 |
| [`VALIDATION_CONTRACT.md`](./VALIDATION_CONTRACT.md) | Healthy · claims · evidence |
| [`CONFIDENCE_MODEL.md`](./CONFIDENCE_MODEL.md) | Outcomes → Confidence |
| [`INTELLIGENCE_PHILOSOPHY.md`](./INTELLIGENCE_PHILOSOPHY.md) | Detection · deterministic Correct · LLM role |
| [`SIGNATURE_MODEL.md`](./SIGNATURE_MODEL.md) · [`SIGNATURE_CATALOG_V1.md`](./SIGNATURE_CATALOG_V1.md) | Signature ontology / catalog |
| [`REPOSITORY_INTELLIGENCE.md`](./REPOSITORY_INTELLIGENCE.md) | History vs magical learning |
| [`LAUNCH_SCOPE.md`](./LAUNCH_SCOPE.md) | Stack · GitHub · attribution · security v1 |
| [`PRODUCT_EXPERIENCE_STRATEGY.md`](./PRODUCT_EXPERIENCE_STRATEGY.md) | Experience thesis |
| [`PRODUCT_EXPERIENCE_DEFINITION.md`](./PRODUCT_EXPERIENCE_DEFINITION.md) | IA · surfaces |
| [`UX_FLOWS_AND_STATE_MODEL.md`](./UX_FLOWS_AND_STATE_MODEL.md) | Behavioural contract |
| [`PRODUCT_INTERFACE_ARCHITECTURE_PROPOSAL.md`](./PRODUCT_INTERFACE_ARCHITECTURE_PROPOSAL.md) · [`PRODUCT_INTERFACE_SPECIFICATION.md`](./PRODUCT_INTERFACE_SPECIFICATION.md) | Interface architecture / Figma-ready spec |
| [`TRANSFORMATION_PLAN.md`](./TRANSFORMATION_PLAN.md) · [`IMPLEMENTATION_SEQUENCING.md`](./IMPLEMENTATION_SEQUENCING.md) · [`TECHNICAL_IMPLEMENTATION_PLAN.md`](./TECHNICAL_IMPLEMENTATION_PLAN.md) | Migration / technical plan |
| [`COPY_GUIDELINES.md`](./COPY_GUIDELINES.md) · [`DESIGN_PRINCIPLES.md`](./DESIGN_PRINCIPLES.md) | Voice · UX thinking |
| [`README.md`](./README.md) | Docs system map · authority order |

## Approved strategy (session) — not yet filed as standalone docs

| Strategy | Role |
|----------|------|
| **Pricing Strategy v2** | Signal / Integrity / Scale · 1 Accept lifetime · repo coverage billing · no seats engine · no usage meters |
| **Launch Strategy v1** | 90-day GTM · activation funnel · North Star · homepage thesis · packaging for launch |

**Decision required:** File these as official `docs/` specs (e.g. pricing & packaging + launch plan) without altering Blueprint contracts, then link them here and in [`README.md`](./README.md).

---

## Decision conflicts

Do **not** silently reconcile. Resolve with Product sign-off:

| Conflict | Sources |
|----------|---------|
| **Commercial tiers** | [`REFRACT_CORE.md`](./REFRACT_CORE.md) describes Free / Pro / Teams with seats, Govern, Monitor, Security pillars. **Pricing Strategy v2** defines Signal / Integrity / Scale, repo coverage, no seats engine, no Govern in wedge. |
| **Positioning one-liner** | `REFRACT_CORE` (“infrastructure layer between AI coding tools and production”) vs Blueprint / Experience Strategy (“merge-time immune system” / AI Code Integrity). Prefer Blueprint until CORE is amended. |
| **Pricing/GTM deferred** | [`README.md`](./README.md) / [`FOUNDATION_LOCKS.md`](./FOUNDATION_LOCKS.md) list Pricing/GTM as deferred. Strategy sessions approved Pricing v2 + Launch v1 but those files are **not yet** in `docs/`. |
| **Moat language in CORE** | CORE emphasizes guidelines-as-code and team infra; Blueprint removed guidelines editor / Govern from identity. Treat CORE historical sections as **non-authoritative** where they conflict with Blueprint. |

---

*This overview orients. Depth and binding mechanism law remain in the linked specifications. Change packaging only via signed Pricing/Launch docs; change product law only via Blueprint / Foundation Locks.*
