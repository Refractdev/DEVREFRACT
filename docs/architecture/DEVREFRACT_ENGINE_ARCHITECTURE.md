# DevRefract — Engine Architecture

> **Status:** Official · highest-priority engineering document · **amended post–Engine 0.5**  
> **Audience:** Engineering, Product  
> **Authority:** Subordinate to product constitution; implements Intelligence Philosophy / Signature / Correction / Validation contracts in technical form  
> **Companions:** [`ARCHITECTURE_GAP_REPORT.md`](./ARCHITECTURE_GAP_REPORT.md) · [`IMPLEMENTATION_PLAN_POST_TRUST.md`](./IMPLEMENTATION_PLAN_POST_TRUST.md) · [`PRODUCT_VISION_LONG_TERM.md`](../product/PRODUCT_VISION_LONG_TERM.md)  
> **Scope:** Proprietary Intelligence Engine design. No UI. No tickets. No code.

**Philosophy:** Simple outside, deep inside. Maximum **trustworthy improvement**, not maximum automation.  
**Guiding question:** *Does this make AI-generated code — and the repository — safer to ship?*

---

## 0. What the Engine is (and is not)

### Is

The **DevRefract Intelligence Engine** is the proprietary core: a deterministic system that **understands** a codebase, **discovers** named failure modes across admitted domains, **explains** with Evidence, **plans** improvements, packages **safe Corrections** (and Plan-scoped Restructure) when earned, **validates** changes, and feeds honest Verdict / delivery outcomes.

It is the **moat**. Surfaces (GitHub App, Web App) can change. The Engine is the product.

### Is not

| Not this | Why |
|----------|-----|
| A linter | Commodity style/local rules are not our job |
| An ESLint / Biome wrapper | Wrapping tools is not a category |
| A generic Sonar-style scanner | We do not sell scores or issue floods |
| A Snyk clone | Security is a **domain under trust law**, not CVE spam identity |
| A generative “AI teammate that rewrites repos” | Correct is scarce, deterministic, human-accepted (smoke Tier A only when explicit) |

**Thesis:** AI makes writing cheap. Judgment and structural integrity did not scale. The Engine exists so AI-speed change becomes **safer to ship** — and, over time, so the **repository** becomes healthier under the same trust DNA.

---

## 1. Placement in the system

```text
                    DEVREFRACT
                         │
              Intelligence Engine   ← this document
                         │
           ┌─────────────┴─────────────┐
           │                           │
      GitHub App                   Web App
    (action / Accept gate)     (Plans / Confidence / memory)
```

- Lives in `packages/engine` (see [`DEVREFRACT_REPOSITORY_STRUCTURE.md`](./DEVREFRACT_REPOSITORY_STRUCTURE.md)).  
- Invoked by **worker** on PR HEAD (primary) and by smoke/benchmark harnesses.  
- Does **not** call GitHub or Postgres directly.  

---

## 2. End-to-end pipeline (target)

```text
Repository context (full or PR-scoped)
        ↓
   Understanding
   (parse · structural · graph · ownership · blast)
        ↓
   Discovery
   (domains → Signatures → Instances)
        ↓
   Planning
   (ImprovementPlan · PlanSteps · impact · risk)
        ↓
   Local Correction  and/or  RestructureAction
        ↓
   Trust Gate (Evidence · Tier · blast)
        ↓
   Approval
   (Production: human Accept · Smoke: Tier A auto)
        ↓
   Apply (bot commit/s)
        ↓
   Validate (sandbox + project-class when available)
        ↓
   Deliver  |  Rollback + Explain
```

**Today (Engine 0.11.0 + Phase G.1 product):** Understanding + Validate/Rollback + ImprovementPlan + Multi-file ChangeSets + Controlled Restructure + Security domain (Advise-first). **Plans persist and appear on PR comments + Repository Web.**  
**Next:** Plan-step Accept UX; scarce mechanical Security Corrects only when Evidence proves them.

Replay ideal: **same revision + same catalog version ⇒ same Instance set** (Plans may order stably).

---

## 3. Pipeline stages (detail)

### 3.1 Parsing

**Purpose:** Turn source files into a machine-usable representation.

| Concern | Stance |
|---------|--------|
| Languages | **TypeScript / TSX first** (React-like). Expand only by amendment. |
| AST | Primary representation for structural rules |
| Symbols | Bindings, exports, component/hook identifiers where resolvable |
| Imports | Specifiers, resolved paths when possible, cycle hints |

**Outputs:** Parse forest / program for in-scope files; skip or soft-fail out-of-scope files without inventing Healthy.

---

### 3.2 Understanding (structural + ownership) — **Engine 0.6**

**Purpose:** Recover *how this repo is organized now* — at analysis time — and optionally attach History-derived Understanding artifacts that re-verify (RI-AMD=A).

**Implemented (`packages/engine/src/understanding/`):**

| Artifact | Contents |
|----------|----------|
| **RepositoryMap** | files, directories, languages, frameworks, entry points, configs, dependency manifest, important modules |
| **UnderstandingGraph** | CodeGraph + exports, symbol imports, importedBy, graded edges |
| **Ownership** | per-file responsibilities (presentation / business_logic / data_access / utility / configuration / domain / unknown) with Evidence + confidence |
| **Domains** | feature/domain path areas + mixed-responsibility notes |
| **BlastRadius** | direct + transitive importers/importees for a module |

**Honesty:** Every claim carries `proven` \| `qualified` \| `unknown` \| `contradicted`. Path-only ownership stays qualified/unknown. Missing `package.json` ⇒ dependency manifest unknown — never invented.

**Law:** Architecture is **rediscovered**, not mystically remembered. No embeddings-as-truth.

**Outputs:** `RepositoryUnderstanding` on every `analyzeHead` result — foundation for Plans, multi-file Correct, Restructure, Security scoping.

---

### 3.3 Code graph

**Purpose:** Explicit graph over modules/symbols for pattern and blast-radius reasoning.

Typical edges: `imports` / `imported_by` · `calls` / `defines` · `renders` / `uses_hook` · layer membership.

**Outputs:** Queryable graph for detectors, transform safety, and Plan ordering.

---

### 3.4 Discovery (pattern recognition by domain)

**Purpose:** Detect failure modes across admitted **domains**.

| Domain | Examples |
|--------|----------|
| **Structural (v1 core)** | Fetch in component, effect deps/leaks, dead state, duplicate logic |
| **Architecture** | Layer violation, prop drilling, misplaced business logic |
| **Security** | Secrets, dangerous eval, unsafe shell, SQL string-build, weak crypto (Advise-first, Engine 0.11.0) |
| **Quality** | Overlaps with structural/quality Signatures |

**Internal name:** Detectors. **Product name:** **Signatures** only.

Commodity lint that ESLint/Biome own better stays **off the primary path**.

---

### 3.5 Signature mapping

**Purpose:** Map detector candidates → curated **Signatures** with domain + default Act.

A Signature exists because a **product failure mode deserves identity** — not merely because a detector can fire.

**Admission:** Product gate per domain. v1 structural set of 11 remains the shipped core; growth is not “11 forever,” not detector spam (CAT-AMD=A).

Runtime may only **descend** Act (Correct → Advise/Refuse), never elevate without an approved transform.

---

### 3.6 Instance creation

**Purpose:** Materialize decision units for surfaces, Plans, and Outcomes.

Each Instance includes at least: `signature_id` · location · Act · analysis-run / HEAD linkage · Evidence / Correction links · presentation fields.

**Counting:** “14 instances” — never “14 issues” as product language.

---

### 3.7 Planning — **Engine 0.8.0**

**Purpose:** Produce an **ImprovementPlan**: ordered PlanSteps with impact, risk, and recommended Acts.

- Folds Instances into **domain-level** steps (not one warning per step).  
- May recommend Local Correction and/or future RestructureAction.  
- **Does not apply anything** in Phase C.  
- Surfaces (later): PR comment section + Web Plans view.  
- Bridge: Understanding → ImprovementPlan → future execution.

LLM may help **explain** a Plan; must not invent Instances or Correct diffs.

See [`PHASE_C_IMPROVEMENT_PLAN.md`](./PHASE_C_IMPROVEMENT_PLAN.md).

---

### 3.8 Safe transformation (local Correct)

**Purpose:** When Act = Correct and rules hold, produce a **deterministic** patch (single- or multi-file within blast Evidence).

**Hierarchy:** Correct if safe → Advise if uncertain → Refuse if unsafe.

**Safe means:** Minimal · local · reversible bot commit · Signature-explainable · blast-bounded · maintain≠author for local Correct · not contradicted by validation.

**Never production auto-apply.** Smoke/benchmark may auto-apply **Tier A only** (SMOKE-A).

---

### 3.9 Restructure (Plan-class)

**Purpose:** Mechanical repository organization (move file + import rewrite, extract module) under Plan approval.

Same trust path as Correct. Refuse public API breaks without explicit opt-in. Never invent business features.

---

### 3.10 Validation — **Engine 0.7.1**

**Purpose:** Prove what we are allowed to claim; gate Deliver.

| Class | Role |
|-------|------|
| Engine sandbox | Parse/apply/re-detect/syntactic (packaging / Engine Tier) |
| Project validate | `validateProject(workspace)` — tsc / test / lint / build when present |
| Mutation lifecycle | Snapshot → apply → validate → compare → verified \| rollback |
| Live Accept | Load FileMap → bot commit → project validate → verified \| enqueue `rollback_correction` |
| Verified / Failed | Delivery confidence from ValidationRecord; Failed restores previousFileContent |

**Engine Tier A ≠ unattended merge.** Delivery requires ValidationRecord pass (warn discloses unknowns).

**ValidationRecord** fields: type/command/result/Evidence/timestamp/scope/confidence impact.  
Verdict: **pass** (deliver) · **warn** (review) · **fail** (rollback).

See [`PHASE_B_VALIDATE_ROLLBACK.md`](./PHASE_B_VALIDATE_ROLLBACK.md).

---

### 3.11 Evidence

Graded honesty per claim: `proven` · `qualified` · `unknown` · `contradicted`. Weakest wins. Inspectable on the PR.

---

### 3.12 Verdict / delivery inputs

Engine (+ thin pure helpers) produce facts for **PRVerdict** and delivery state.

Healthy means analysis complete + no open Correct-class items + no blocking needs-judgment + no validation failure + no engine error — **not** bug-free, secure, or staff-engineer equivalent.

Advisories do not break Healthy by default. Security Corrects, when admitted, follow the same Correct-class rules.

---

## 4. External tools (support only)

| Tool | Allowed | Forbidden |
|------|---------|-----------|
| TypeScript compiler | Evidence for typecheck claims | Defining product identity |
| Test / lint / build runners | Project Evidence when executed | Green claims on skip |
| Security heuristics / libs | Security-domain Instances under trust law | CVE flood / weak Block |
| LLM | Plan/Signature explanation copy | Instances, Correct diffs, Act elevation, Evidence mutation |

---

## 5. LLM role (hard boundary)

**May:** Explain Signatures / Plans; polish comment copy.  
**Must not:** Decide debt exists; invent Signatures; write Correct diffs; elevate Act; change Evidence; auto-apply in production.

---

## 6. Quality vs lint

Success is not “a rule fired.” Success is:

> Did we make this change — and this repository — safer to ship, with Evidence, without overclaiming?

---

## 7. Outputs consumed by surfaces

| Output | GitHub (action) | Web (memory) |
|--------|-----------------|--------------|
| Instances + Acts | Comment hierarchy | History / attention |
| Correction + Evidence | Accept path | Interim mirror if needed |
| ImprovementPlan | Plan section / Accept | Plans cockpit |
| Verdict inputs | Check + comment apex | Links to PRs |
| Outcomes | — | Confidence / Overview |
| Understanding | Debug / optional | Memory surfaces |

---

## 8. Non-negotiable Engine principles

1. Deterministic detection and Correct.  
2. Signature catalog is product vocabulary (domains grow by admission).  
3. Descend-only Act at runtime.  
4. Evidence bounds every trust claim.  
5. Local Correct: maintain ≠ author; Restructure: Plan-approved only.  
6. No generative Correct as Correct-class.  
7. Fail closed when incomplete.  
8. No fake scores.  
9. React/TS-first honesty.  
10. Production never mutates without Accept; smoke Tier A only when explicit.  
11. Validate before Deliver; Rollback on failed post-apply validate.  
12. Every stage must answer: *safer to ship?*

---

## 9. Related documents

- [`ARCHITECTURE_GAP_REPORT.md`](./ARCHITECTURE_GAP_REPORT.md)  
- [`IMPLEMENTATION_PLAN_POST_TRUST.md`](./IMPLEMENTATION_PLAN_POST_TRUST.md)  
- [`DEVREFRACT_REPOSITORY_STRUCTURE.md`](./DEVREFRACT_REPOSITORY_STRUCTURE.md)  
- [`DEVREFRACT_DATABASE_SCHEMA.md`](./DEVREFRACT_DATABASE_SCHEMA.md)  
- [`DEVREFRACT_GITHUB_APP_ARCHITECTURE.md`](./DEVREFRACT_GITHUB_APP_ARCHITECTURE.md)  
- Product: Vision · Roadmap · Intelligence · Signature · Catalog · Correction · Validation · Confidence · Core Objects  

---

*End of Engine Architecture. Change only with Product + Engineering sign-off.*
