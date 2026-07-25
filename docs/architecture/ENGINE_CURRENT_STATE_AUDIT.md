# Engine Current State Audit

> **Status:** Living audit · last product close **Phase G.2** (2026-07-22)  
> **Date:** 2026-07-22  
> **Engine:** `0.11.0`  
> **Catalog:** `1.5.0-security-domain`  
> **Authority:** Evidence from code, tests, fixtures, and product wiring — not aspiration.
> **Product loop doc:** [`PHASE_G2_PRODUCT_LOOP.md`](./PHASE_G2_PRODUCT_LOOP.md)  
> **Mission filter:** [`../strategy/TRANSFORMATION_CAPABILITY_AUDIT.md`](../strategy/TRANSFORMATION_CAPABILITY_AUDIT.md) — improvement delivered > findings shown

---

## Verdict (read this first)

Refract is a **credible TypeScript/React integrity engine** with a **scarce, trust-gated mutation path** and a **productized explanation + prepare loop** (G.1 + G.2).

It can honestly say: *understand → plan → prepare (when packaged) → GitHub Accept → validate → remember*.

It is **not** yet continuous whole-repo intelligence or broad Correct coverage.

| Layer | Honest maturity |
|-------|-----------------|
| Intelligence (detect / plan / scarce Correct) | Strong for a narrow React/TS structural + security Advise catalog |
| Trust (Evidence, descend Act, Validate, Rollback) | Strong |
| Product explanation (Plan on Web/PR) | G.1 shipped |
| Product action (prepare ChangeSet from plan) | G.2 shipped — Accept remains GitHub-only |
| Full-repo understanding at scale | Partial — capped / heuristic |
| Architecture reorganization | Mostly proposal; one MOVE path works in engine |
| Security remediation | Detect Advise only — no auto-fix |
| Memory of improvements over time | Outcomes + Plans + G.2 event ledger (no vanity scores) |

---

## Snapshot constants

| Constant | Value | Source |
|----------|-------|--------|
| `ENGINE_VERSION` | `0.11.0` | `packages/engine/src/analyzeHead.ts` |
| `CATALOG_VERSION` | `1.5.0-security-domain` | `packages/engine/src/signatures/catalog.ts` |
| Signatures | **16** (11 structural/architecture + 5 security) | catalog |
| Transform registry | **5** Correct signatures | `transforms/index.ts` |
| Default tree cap | **500** code files | `packages/github/src/files/loadFileMap.ts` |
| PR scoped cap | **120** changed files | same |
| Engine tests | **65** across 14 files | `packages/engine` |
| Worker / API / DB tests | 6 / 8 / 5 | respective packages |

---

## 1. Repository understanding

### Does it exist?

**Yes** — Phase A. Every `analyzeHead` builds `RepositoryUnderstanding`.

### Implemented or documented?

**Implemented** in engine:

- Repository map (files, languages, frameworks, entry points, deps)
- Graph v2 (modules, imports/exports, layers)
- Ownership (path + AST-assisted responsibilities; graded)
- Domains (path-rooted feature folders)
- Blast radius
- Graded claims + `unknowns[]`

**Not persisted** by the worker (compute-ephemeral except what feeds Instances/Plans indirectly).

### Works in real flow?

**Partially.** Understanding runs on every analysis. Large repos and PR-scoped loads are capped (`DEFAULT_TREE_CAP=500`, `SCOPED_CAP=120`). Ownership/domains are often **qualified/unknown**, not proven product architecture.

### Limitations

- Path heuristics ≠ semantic product understanding  
- Flat repos → few/no domains  
- Understanding dropped after analysis (no durable repo model in DB)  
- Oversize blobs skipped; monorepos truncated honestly only if callers notice caps  

### Answer: understand or only detect?

**Both, unevenly.** Refract builds a real structural model good enough to grade claims and fold plans — but it still **detects high-signal patterns** more reliably than it “understands the business.” Do not claim full-repo intelligence on large codebases without disclosing caps.

---

## 2. Problem detection

### Does it exist?

**Yes** — 16 catalog Signatures with detectors in `runDetectors`.

### Catalog reality

| Domain | IDs | Default Act |
|--------|-----|-------------|
| Structural | `fetch_in_component`, `effect_deps_gap`, `state_explosion`, `dead_state`, `duplicate_logic`, `effect_leak`, `missing_timeout`, `missing_error_boundary` | Mix Correct/Advise |
| Architecture | `layer_violation`, `business_logic_in_ui`, `prop_drilling` | Advise |
| Security | `secret_in_source`, `dangerous_code_execution`, `unsafe_command_execution`, `sql_injection_risk`, `weak_cryptography` | Advise |

### What it detects well

- React effect/deps/timer/state smells  
- Fetch-in-UI and duplication (when pure/local enough)  
- Layer/ownership boundary smells (Advise)  
- High-signal source security patterns (Advise; FP controls in fixtures)

### What it misses

- Most quality/lint concerns (intentionally)  
- AuthZ design, threat modeling, CVE/deps  
- Non-TS languages  
- Deep semantic architecture beyond path/graph heuristics  
- Many AI-debt forms not in the 16 IDs  

### False positive risk

- **Security:** deliberately conservative (placeholders, env refs, ORM-safe SQL skipped)  
- **Architecture Advise:** can over-flag path coupling  
- **Duplicates:** purity gates reduce FP; impure dups stay silent/Advise  
- Trust bias: prefer miss over invent  

### Real flow?

Detectors run in worker analysis. Instances persist (core fields). Presentation fields may thin on Supabase insert path.

---

## 3. Explanation quality

### Does it exist?

**Yes** for Instances via `presentFinding`:

- title, severity, confidence, category, snippet  
- whyProblem, whyActionSafe  
- evidenceFactors, uncertaintyFactors, trustTier  

Corrections carry graded `EvidenceClaim`s (typecheck, sandbox, trust).

Plans carry `PlanEvidence` (supporting evidence + uncertainties).

### Gaps

- Supabase `replaceInstances` historically stores core identity fields — rich UX fields may not survive remote store  
- PR comments summarize; do not dump full Evidence packets  
- “Impact” is severity/risk language — not quantified business impact  

### Honesty

Unknowns and uncertainties are first-class when Evidence is weak. Weak confidence does not Block by default.

---

## 4. Planning

### Does it exist?

**Yes** — `generateImprovementPlan` (Phase C) + **G.1 persistence/API/Web/PR**.

### Useful improvement order?

**Yes, within catalog scope.** Steps fold by domain + family:

1. security_integrity  
2. local_correctness  
3. separate_responsibilities  
4. extract_duplication  
5. reduce_state  
6. address_findings  

Considers risk, confidence, ownership unknowns, blast-ish file sets, ready Correction/ChangeSet ids when present.

### Limitations

- Strategy only — does not execute  
- Quality of plan ≤ quality of Instances  
- No Plan-step Accept yet (G.2)  
- RestructurePlan ids may attach in engine; Restructure not productized  

---

## 5. Correction ability

### Registry (what can auto-Correct)

| Signature | Solves | Safe when | Multi-file | Limitations |
|-----------|--------|-----------|------------|-------------|
| `effect_deps_gap` | Missing effect deps | Resolvable bindings | No | Ambiguous deps → descend Advise |
| `effect_leak` | Timer without cleanup | Local clear* insert | No | Complex effects may refuse |
| `dead_state` | Unused useState | No remaining refs | No | Setter still used → refuse |
| `duplicate_logic` | Pure duplicate helpers | Pure + canonical | Yes (shared util) | Impure/cross-file ambiguous → refuse |
| `fetch_in_component` | Fetch in UI | Extractable pattern | Yes (service) preferred; else same-file hook | Dynamic deps → refuse |

### Descend law

Catalog Correct without ready packaging → **Advise**. Never elevates Advise → Correct without transform + Evidence + trust gates.

### Real flow?

**Yes** for GitHub Accept → bot commit → project validate → rollback on fail (worker). Multi-file works in memory/file path; **Supabase schema lag** risks losing `files` / `changeSetId` on remote.

---

## 6. Structural improvements (Restructure)

| Capability | Status |
|------------|--------|
| Generate RestructurePlan from PlanSteps | **Working (engine)** |
| `MOVE_MODULE` materialize + validate | **Working (engine/smoke)** |
| `CREATE_BOUNDARY` / extract / relocate without ready ChangeSet | **Proposal only** (refuse invent rewrite) |
| Persist RestructurePlan | **Missing (product)** |
| Production Accept Restructure | **Missing** |
| Generative architecture rewrite | **Forbidden / missing by design** |

**Honest claim:** Refract can **propose** safer structure and **execute a narrow class of mechanical moves** in engine tests — not “reorganize your app” in production UX.

---

## 7. Security

| Question | Answer |
|----------|--------|
| What can it find? | Hardcoded secrets (patterned), eval/Function, unsafe shell, string-built SQL, weak crypto in security-ish context |
| What can it fix? | **Nothing automatically** (Advise-only; no Security Correct) |
| What requires humans? | Env migration, auth redesign, input trust boundaries, crypto API choice |
| CVE / dependency DB? | **Not built** (intentional) |

Security folds into ImprovementPlan (`security_integrity`) and PR “### Security” section (G.1).

---

## 8. Validation and rollback

### Exists and works?

**Yes** — among the strongest subsystems.

| Layer | Role |
|-------|------|
| Sandbox | Pre-package typecheck + signature re-detect |
| Project validate | Real tooling in temp workspace when available |
| Mutation snapshot | FileMap rollback |
| Accept path | Bot commit → validate → `rollback_correction` on fail |

### Limitations

- Incomplete project tooling → honest `unknown` / warn — not fake green  
- New-file create rollback on Git weaker than modify restore  
- Live Accept needs GitHub App secrets (smoke gap)  
- Accept path uses conservative delivery confidence, not marketing scores  

---

## 9. Complete user workflow — where it breaks

```text
Repository connected          ⚠ local session often ≠ store-backed install
        ↓
Analysis                      ✓ worker analyzeHead
        ↓
Problems found                ✓ Instances (+ Security Advise)
        ↓
Improvement plan              ✓ generated + G.1 persisted / Web / PR
        ↓
User chooses improvement      ✗ no Plan-step chooser; only Correction Accept
        ↓
Change prepared               ✓ scarce Corrections / ChangeSets (engine)
        ↓
Approval                      ✓ GitHub Check Accept (Correction only)
        ↓
Apply                         ✓ bot commit (single- or multi-file when payload survives)
        ↓
Validation                    ✓ project validate
        ↓
Delivery / Rollback           ✓ / ✓ on fail
        ↓
History                       ✓ Outcomes → Confidence/Insights
                              ⚠ Understanding / Restructure / full Plan history thin
```

### Break points (critical)

1. **Correct coverage** — Most Advise steps remain explain-only.  
2. **Understanding durability** — Repo model still compute-ephemeral.  
3. **Dedicated Plan Accept** — Prepare + Correction Accept works; Plan/Restructure identifiers not separate.  
4. **Scale** — tree/PR caps truncate understanding without a product banner always.

---

## Compare against vision

| Capability | Exists? | Reality | Missing |
|------------|---------|---------|---------|
| Understand repository | **Partial** | Solid TS/React structural model + graded claims | Durable Understanding; large-repo honesty UX; semantic domains |
| Find structural / AI debt | **Yes** | 11 structural/architecture Signatures | Broader AI-debt catalog (admission-gated) |
| Find architecture problems | **Partial** | Advise Signatures + Plan/Restructure proposals | Executable architecture Correct without inventing |
| Find security problems | **Partial** | 5 high-signal Advise detectors | Coverage breadth; any mechanical Correct |
| Explain with Evidence | **Yes** | Findings + Plan Evidence + uncertainties | Impact quantification |
| Improvement order | **Yes** | Domain-folded ImprovementPlan | Multi-step Plan Accept UX |
| Prepare safe changes | **Yes (scarce)** | G.2 prepare when packaged Correct/ChangeSet exists | Most Advise have no transform |
| Human approval | **Yes** | GitHub Accept for Corrections (prepared preferred) | Plan/Restructure Accept identifiers |
| Apply + validate + rollback | **Yes** | Worker Accept path | Stronger create-file Git rollback; always-on tooling |
| Remember over time | **Partial** | Outcomes + Plans + G.2 event ledger | Understanding history |
| Productize explanation | **Yes** | G.1 + G.2 Web plan/prepare/preview/history | Open PR detail depth |

---

## Final verdict

### 1. What can Refract honestly claim today?

> I understand your repository (within load caps), I can show you what should improve, I can prepare safe improvements when a packaged Correct exists, you approve on GitHub, I validate, and I remember what happened.

### 2. What is still missing?

- Durable Understanding and Restructure in the product  
- Dedicated Plan/Restructure Accept identifiers (beyond Correction Accept)  
- Broad Correct coverage (especially architecture + security)  
- Scale storytelling when trees are capped  
- Understanding snapshots for deeper “current state”

### 3. What should be built next?

Prioritize **transform capacity** (problems → safe approved improvements), not more detectors or product chrome.

North star: [`../strategy/TRANSFORMATION_CAPABILITY_AUDIT.md`](../strategy/TRANSFORMATION_CAPABILITY_AUDIT.md)

1. Widen packaging success for existing Corrects (`fetch_in_component`, `duplicate_logic`)  
2. Bounded transforms for high-leverage AI debt already detected (`business_logic_in_ui` extract) + productize `MOVE_MODULE` Restructure on the plan loop  
3. Persist Understanding snapshot for Repository depth  
4. Dedicated Plan/Restructure Accept on GitHub when multi-step plans need it  
5. Expand Correct catalog **only** with Evidence bars and a transform design  
6. Stronger large-repo honesty UX when trees are capped  

### 4. What should NOT be built yet?

- CVE / Sonar-style scanners  
- Generative Correct / auth redesign  
- Web Accept buttons (keep GitHub as action surface unless product law changes)  
- Vanity health scores  
- Mass catalog expansion without Evidence bars  
- Autonomous Restructure of whole apps  

---

## Capability scorecard (critical)

Scale 0–10 vs the original six goals.

| Goal | Score | Note |
|------|------:|------|
| Understand | **6** | Real layer; capped + heuristic |
| Find problems | **5.5** | Strong narrow catalog; not comprehensive |
| Explain | **7.5** | Plan + ChangeSet preview on Web |
| Improvement order | **7.5** | Plans real + visible + preparable |
| Safely improve | **7** | Trust path + prepare/Accept loop; coverage still scarce |
| Remember over time | **6.5** | Outcomes + G.2 event ledger; Understanding still ephemeral |
| **Overall product readiness** | **6.5** | Product loop closed for packaged Corrects |

---

## Principle check

| Principle | Preserved? |
|-----------|------------|
| Evidence before action | **Yes** |
| No invented architecture | **Mostly yes** (Restructure refuses unbacked boundaries) |
| Deterministic Correct only | **Yes** |
| Human approval for production mutation | **Yes** (Correction Accept) |
| Validation before delivery | **Yes** on Accept |
| Rollback on failure | **Yes** with caveats |
| Never hide uncertainty | **Mostly yes** — enforce on all store/UI paths |

---

## References

| Doc / code | Role |
|------------|------|
| `packages/engine/src/analyzeHead.ts` | Pipeline entry |
| `packages/engine/src/signatures/catalog.ts` | Catalog law |
| `packages/engine/src/transforms/index.ts` | Correct registry |
| `docs/architecture/PHASE_G1_IMPROVEMENT_PLAN_PRODUCT.md` | Plan productization |
| `docs/architecture/PHASE_G_PRODUCTIZATION_AUDIT.md` | Pre–G.1 product gaps (partially superseded) |
| `docs/architecture/PHASE_F_SECURITY.md` | Security admission |
| `docs/qa/SMOKE_TEST_REPORT.md` | Latest smoke verdict |

---

*End of audit. No implementation implied.*
