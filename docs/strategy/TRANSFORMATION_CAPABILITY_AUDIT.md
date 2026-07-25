# Transform Capability Audit

> **Status:** Strategy · mission realignment  
> **Date:** 2026-07-22  
> **Engine:** `0.11.0` · Catalog: `1.5.0-security-domain`  
> **Authority:** Subordinate to [`PRODUCT_BLUEPRINT.md`](../product/PRODUCT_BLUEPRINT.md) and [`PRODUCT_VISION_LONG_TERM.md`](../product/PRODUCT_VISION_LONG_TERM.md)  
> **Question this document answers:** How do we make Refract significantly better at **reducing AI-generated technical debt**?

---

## Mission filter (read first)

Refract is **not** a tool whose main value is finding problems.

Finding problems is the first half.

The product is:

```
AI generates code
  → Refract understands the repository
  → finds technical debt
  → decides what should improve first
  → prepares safe improvements
  → developer approves
  → Refract changes the code
  → validates
  → repository is cleaner
```

**Identity:** the safety **and improvement** layer for AI-generated software.

**Success metric (from vision):** debt avoided and **validated improvements delivered** — not instances found, not warnings shown.

**Optimize for:**

- more real improvements delivered to code  
- more problems converted into safe transformations  
- more validated debt reduction  

**Do not optimize for:** more detectors, dashboards, warnings, security findings, or explanations alone.

Keep immutable: deterministic Corrects, human Accept, validation before delivery, rollback on failure, Evidence before action.

---

## 1. Current transformation capability

### 1.1 What already works (trust chassis)

These are **enablers**, not the finished product:

| Capability | Reality |
|------------|---------|
| Repository understanding | Map, graph, ownership, domains, blast radius (capped; mostly ephemeral) |
| Evidence + Act descend | Runtime may only Correct → Advise; never elevate |
| ImprovementPlan | Domain-folded ordered steps; persisted; visible on Web/PR |
| ChangeSets | Multi-file create/modify/delete; kinds for extract utility/service + restructure |
| Deterministic transforms | 5 signatures in `TRANSFORM_REGISTRY` |
| Prepare (G.2) | Plan step → ChangeSet preview when packaged Correct exists |
| Approval | GitHub Check Accept (prefers prepared Correction) |
| Validate + rollback | Project tooling when present; FileMap/Git rollback on fail |
| Memory | Outcomes, Confidence, repository events |

Product loop that can **deliver** an improvement today:

```
Understand → Plan → Prepare → Approve (GitHub) → Validate → Deliver/Rollback → History
```

…**only when** a packaged Correct (or Correction-backed ChangeSet) exists.

### 1.2 Correct registry (what can change code)

Source: `packages/engine/src/transforms/index.ts`

| Signature | Transform shape | Typical ChangeSet kind |
|-----------|-----------------|------------------------|
| `effect_deps_gap` | Single-file: merge proven deps into effect array | — |
| `effect_leak` | Single-file: insert timer cleanup return | — |
| `dead_state` | Single-file: delete unread `useState` | — |
| `duplicate_logic` | Same-file forwarder **or** multi-file shared utility | `extract_shared_utility` |
| `fetch_in_component` | Multi-file service extract **or** same-file hook | `extract_service_boundary` |

**Packaging is scarce.** Transform success is not enough. Ready Correct also requires Evidence (typecheck not contradicted), trust tier A/B, confidence ≥ 80, and usually sandbox Signature improvement. Otherwise Act **descends to Advise**.

### 1.3 Restructure (engine vs product)

| Operation | Engine | Product prepare/Accept |
|-----------|--------|------------------------|
| `MOVE_MODULE` | Mechanical materialize (create dest, rewrite importers, delete source) when blast bounded | Not a first-class prepare path; Correction Accept only |
| `EXTRACT_MODULE` / `CREATE_BOUNDARY` / `RELOCATE_RESPONSIBILITY` | Proposal; materialize only when backed by ready multi-file Correction | Same |

Restructure confidence is capped; always `human_approval_required`. It is **not** unattended architecture rewrite.

### 1.4 Detection vs transformation ratio

| Catalog | Count |
|---------|------:|
| Signatures | **16** |
| With any transform | **5** |
| Default Advise (never Correct without catalog change) | **11** |

**Bottleneck:** transform coverage and packaging success rate — **not** missing trust infrastructure.

---

## 2. Biggest gap between current product and original mission

### Gap formula

```
understand + detect + explain  ≫  prepare + apply + validate improvements
```

Refract can **see** more AI-shaped debt than it can **safely fix**.

### Product risk

G.1/G.2 made Plans and prepare UX real. That is correct for the mission **if** Correct coverage grows.

If Correct coverage stays flat, the product **feels** like:

> “Great, it tells me my AI code is bad.”

Instead of:

> “Refract helps me continuously improve AI-generated code safely.”

Trust without transformation volume is a polished gate — not an immune system.

### What the mission requires next

Increase **problems converted into safe transformations** for AI structural debt already in (or adjacent to) the catalog — before more Advise-only detectors or explanation chrome.

---

## 3. Category matrix

For each category:

1. Can Refract detect it?  
2. Can Refract explain it?  
3. Can Refract prepare a real improvement?  
4. If not, what prevents it?  
5. What deterministic transformation could solve it?  
6. What Evidence would be required before applying?

### 3.1 Structural — Correct-capable today

#### `effect_deps_gap`

| # | Answer |
|---|--------|
| 1 | **Yes** — missing/incomplete effect deps |
| 2 | **Yes** |
| 3 | **Yes** — when deps are resolvable identifiers |
| 4 | Refuses non-array deps, unresolvable names, missing call site |
| 5 | Mechanical dep-array merge of proven identifiers |
| 6 | AST binding resolution; typecheck not contradicted; sandbox Signature drop |

#### `effect_leak`

| # | Answer |
|---|--------|
| 1 | **Yes** — `setInterval`/`setTimeout` without cleanup |
| 2 | **Yes** |
| 3 | **Yes** — when close-line heuristics match |
| 4 | Line-based insert is brittle; other subscriptions not covered |
| 5 | Insert `return () => clearInterval/Timeout(...)` |
| 6 | Binding present; no existing cleanup return; Signature drop after apply |

#### `dead_state`

| # | Answer |
|---|--------|
| 1 | **Yes** — `useState` unread (Correct when setter also unused) |
| 2 | **Yes** |
| 3 | **Yes** for unread state+setter |
| 4 | Name collisions; does not cover dead props/imports/functions |
| 5 | Delete the `useState` statement |
| 6 | File-wide unread proof; typecheck; Signature drop |

#### `duplicate_logic`

| # | Answer |
|---|--------|
| 1 | **Yes** — exact normalized body hash (≥40 chars) |
| 2 | **Yes** |
| 3 | **Partial** — pure same-module or pure cross-file → shared utility |
| 4 | Impure → Advise; shared path exists → refuse; no fuzzy/near-miss clones |
| 5 | Forwarder or extract `_shared` module + rewrite pair |
| 6 | Purity analysis; both sources present; project validate for multi-file |

#### `fetch_in_component`

| # | Answer |
|---|--------|
| 1 | **Yes** — `fetch`/`axios` in components |
| 2 | **Yes** |
| 3 | **Partial** — extractable effect + static deps → service or hook |
| 4 | Dynamic deps, non-extractable, invent path collisions, axios-only paths weaker |
| 5 | Create `services/*Api.ts` (or same-file hook) + replace call site |
| 6 | Extractability flags; no dynamic deps; import integrity; project validate |

---

### 3.2 Structural — Advise today

#### `state_explosion`

| # | Answer |
|---|--------|
| 1 | **Yes** — ≥5 `useState` in one function |
| 2 | **Yes** |
| 3 | **No** |
| 4 | No transform; “fix architecture” would invent design |
| 5 | Only mechanical: remove proven-dead states; maybe coalesce trivial pairs with strong AST Evidence — **not** free-form reducer redesign |
| 6 | Per-state unread/derived proofs; blast radius; project validate |

#### `missing_timeout`

| # | Answer |
|---|--------|
| 1 | **Yes** — effect fetch without abort/timeout |
| 2 | **Yes** |
| 3 | **No** — intentionally excluded from registry |
| 4 | AbortController Correct not proven under Evidence bar |
| 5 | Inject `AbortController` + effect cleanup + pass `signal` to fetch |
| 6 | Effect-local fetch; no existing abort; typecheck; Signature drop; no behavior claim beyond abort wiring |

#### `missing_error_boundary`

| # | Answer |
|---|--------|
| 1 | **Partial** — `App` in `app.tsx` without ErrorBoundary identifier |
| 2 | **Yes** (narrow) |
| 3 | **No** |
| 4 | Framework diversity (Next/Remix roots); inventing boundary component is product design |
| 5 | Possible: wrap `App` return in a **known** local `ErrorBoundary` import if one already exists in repo — never invent a new boundary library |
| 6 | Existing boundary symbol in repo; single known shell file; human Accept |

---

### 3.3 Architecture — Advise today

#### `business_logic_in_ui`

| # | Answer |
|---|--------|
| 1 | **Partial** — ≥4 arithmetic ops + ≥2 branches in a component |
| 2 | **Yes** |
| 3 | **No** |
| 4 | Heuristic only; no extract transform; defaultAct advise |
| 5 | Bounded extract of marked pure block → `useX` hook or `domain/` function; leave JSX behind |
| 6 | Contiguous AST region; purity or explicit local scope; import graph; project validate; refuse if ownership unknown |

#### `layer_violation`

| # | Answer |
|---|--------|
| 1 | **Partial** — path heuristic `ui → api/services/domain` |
| 2 | **Yes** |
| 3 | **No** as Correct; MOVE may propose |
| 4 | Path ≠ real architecture; silent Correct forbidden (catalog law) |
| 5 | Restructure `MOVE_MODULE` / boundary ChangeSet when Understanding ownership supports it |
| 6 | Graded ownership not contradicted; importer rewrite complete; blast ≤ bound; human Accept |

#### `prop_drilling`

| # | Answer |
|---|--------|
| 1 | **Partial** — ≥3 props only forwarded |
| 2 | **Yes** |
| 3 | **No** |
| 4 | Context/composition redesign is generative |
| 5 | Almost none deterministic without inventing Context providers |
| 6 | Would require existing pattern match (e.g. already has matching Context) — otherwise stay Advise |

---

### 3.4 Security — Advise only

| Signature | Detect | Explain | Prepare | Blocker | Deterministic transform? | Evidence bar |
|-----------|--------|---------|---------|---------|--------------------------|--------------|
| `secret_in_source` | Yes | Yes | **No** | Never auto-rotate / rewrite secrets | Move literal → `process.env` **only** if placeholder name proven and no real secret exfiltration claim | Extremely high; usually **Refuse Correct forever** for live secrets |
| `dangerous_code_execution` | Yes | Yes | **No** | Intent / threat context | Almost none safe | Human remediation |
| `unsafe_command_execution` | Yes | Yes | **No** | Shell semantics | Static argv arrays only in narrow cases | Proven static args; still Prefer Advise |
| `sql_injection_risk` | Yes | Yes | **No** | ORM diversity | Parameterized rewrite only for known unsafe APIs with AST proof | Proven API + literal structure |
| `weak_cryptography` | Yes | Yes | **No** | Security semantics | `Math.random` → `crypto.getRandomValues` only for proven non-UI bindings | Sensitive binding Evidence |

**Mission rule:** security Corrects are not the near-term AI-debt lever. Do not grow security Advise volume as a substitute for structural improvement.

---

### 3.5 AI-generated debt examples (mission lens)

| AI debt pattern | Detect | Explain | Prepare improvement | Coverage |
|-----------------|--------|---------|---------------------|----------|
| Huge / oversized components | **No** | — | **No** | **Gap** — no LOC/complexity detector; do not add without a transform plan |
| Business logic mixed with UI | Partial | Yes | **No** | **Priority transform candidate** |
| Duplicated AI-generated functions | Partial (exact hash) | Yes | **Partial** (pure only) | **Widen packaging** |
| Repeated API calls | Partial (per component fetch) | Yes | **Partial** (extract fetch) | No cross-file “same URL N times” clustering |
| Wrong responsibility placement | Partial (layer + Understanding) | Yes | **Partial** (MOVE propose) | **Productize MOVE** |
| Unnecessary state | Partial (`dead_state`, `state_explosion`) | Yes | **Partial** (dead only) | Explosion stays Advise |
| Bad abstractions | **No** | — | **No** | **Gap** — stay out until Evidence+transform exist |
| Inconsistent patterns | **No** | — | **No** | **Gap** — pattern lint ≠ mission; skip |
| Dead code (beyond unread useState) | **No** | — | **No** | **Gap** — unused exports/fns not detected |
| Poor module boundaries | Partial | Yes | **Partial** (Restructure proposal) | Needs Correction-backed materialize + Accept UX |

---

## 4. Which existing problems should become real transformations

Ranked by **mission leverage × deterministic feasibility × Evidence bar** — not detection vanity.

| Priority | Move | Why |
|----------|------|-----|
| **P0** | **Widen packaging success** for existing Corrects (`fetch_in_component`, `duplicate_logic` multi-file) | Already Detect+transform; every refuse/descend is lost debt reduction |
| **P1** | **`business_logic_in_ui` → bounded extract** (hook/domain module) when region is local and Evidence-backed | Core AI sprawl; architecture Advise today; high user value if scarce and honest |
| **P1** | **Productize `MOVE_MODULE` Restructure** on Plan prepare → GitHub Accept | Engine already materializes; product still Correction-only |
| **P2** | **`state_explosion` mechanical reduce** only for proven-dead/unused states inside the finding | Touches AI “too much useState” without inventing architecture |
| **P2** | **`missing_timeout` → AbortController Correct** when effect-local | Completes a Correct-default family currently blocked on purpose |
| **P3** | Security Corrects | Only mechanical + local; **never** secret rotation |

**Do not prioritize** new Advise-only detectors (inconsistent patterns, huge components, bad abstractions) until a deterministic transform design exists.

---

## 5. Which transformations create the biggest user value

User outcome: **an AI-written PR leaves the repository more maintainable after Accept.**

Highest value (when Evidence holds):

1. **Extract fetch/API out of UI** — stops the most common AI React pattern from hardening into architecture debt  
2. **Collapse exact duplicate helpers** into shared modules — AI copy-paste tax  
3. **Remove dead state / fix effect hygiene** — small, frequent, high-trust cleanliness  
4. **Bounded module moves** for wrong placement — organization without generative redesign  
5. **Extract local business logic from components** — when AST region is proven local  

Lower near-term value for the mission (keep Advise):

- Security findings without mechanical Correct  
- Prop-drilling / ErrorBoundary / fuzzy “bad abstraction” lectures  

---

## 6. Which things should NOT be built

| Do not build | Why |
|--------------|-----|
| More security / Advise scanners without Correct path | Pulls product toward Sonar; mission is improvement |
| LLM-authored Correct / autonomous coder / Cursor clone | Breaks deterministic trust advantage |
| Generative “fix my architecture” | Invents structure; Blueprint forbids |
| Issue-count dashboards / vanity health scores | Optimizes wrong metric |
| Huge-component or bad-abstraction **detectors alone** | Detection without transform = debt theater |
| Web Accept / auto-merge | Trust law: GitHub-first human Accept |
| Mass catalog expansion for coverage optics | Trust beats coverage |

---

## 7. Honest answer

### If a company gives Refract a repository full of AI-generated code today, how much can it actually improve?

**A meaningful slice of local React/TS structural debt — not the whole mess.**

**What it can improve (when packaging succeeds and a human Accepts):**

- Missing effect dependencies  
- Timer leaks without cleanup  
- Unread `useState`  
- Exact duplicate pure functions (same-file or shared utility extract)  
- Fetch-in-component extracted to hook/service in bounded cases  

Those changes are real: bot commit → project validate when tooling exists → rollback on failure → history.

**What it mostly cannot improve yet:**

- Sprawling “AI page components” (size, mixed concerns) beyond Advise heuristics  
- Fuzzy / renamed / JSX copy-paste duplication  
- Cross-file repeated API URL patterns as a first-class Correct  
- Invented module boundaries and abstractions  
- Dead code outside unread state  
- Security issues (explain only; no safe auto-remediation)  
- Continuous whole-repo cleanup without PR-scoped analysis and load caps  

**Net judgment:**

> Today Refract is an **early improvement layer** with a strong safety system — credible on a **narrow** set of AI-shaped React/TS problems, and largely an **advisor** on architecture and security. It is **not** yet capable of continuously turning a heavily AI-generated codebase into maintainable production structure at scale.

That is the gap to close: **convert more detected AI debt into Evidence-backed, approved, validated transformations** — not more warnings.

---

## 8. North star (sequencing)

```
Increase transform conversion rate
  → deepen Corrects for existing AI-debt families
  → productize bounded Restructure (MOVE) on the plan loop
  → only then admit new signatures that ship with a transform design
```

**Filter for every next engineering decision:**

> Does this increase Refract’s ability to transform bad AI-generated code into maintainable production code — safely, with Evidence — or does it mostly tell developers what is wrong?

If the latter, do not build it.

---

## 9. Shipped progress (Engine 0.15.0)

| Item | Status |
|------|--------|
| P0 — `provenImprovement` sandbox packaging (partial mechanical Corrects) | **Shipped** (0.15) |
| P0 — `dead_state` write-only → useRef bridge | **Shipped** (0.15) |
| P1 — `missing_error_boundary` scaffold + App wrap | **Shipped** (0.15) |
| P1 — `prop_drilling` bounded Context shell (single child) | **Shipped** (0.15) |
| P1 — widen `business_logic_in_ui` (handler arrow extract) | **Shipped** (0.15) |
| P2 — `effect_leak` AST cleanup insert | **Shipped** (0.15) |
| P2 — `effect_deps_gap` external deps identifier inline | **Shipped** (0.15) |
| P2 — `duplicate_logic` multi-file when `isPure` undefined | **Shipped** (0.15) |
| P2 — `layer_violation` import shim to existing services/domain | **Shipped** (0.15) |
| Restructure — `mixMoveAndBacked` sequential packaging | **Shipped** (0.15) |
| Shared `transforms/ast/*` utilities | **Shipped** (partial refactor) |
| Security Corrects | Not yet (deferred) |

Engine: `0.15.0`. Registry Correct signatures: **11**.

### 0.15 transform delta (smoke-customer fixture)

| Metric | 0.14 baseline | 0.15 after implementation |
|--------|---------------|----------------------------|
| TRANSFORM_REGISTRY signatures | 8 | 11 (+`missing_error_boundary`, `prop_drilling`, `layer_violation`) |
| Smoke instances `correct` | 17/29 | run `vitest smoke` to measure |
| Packaging discards (transform ok, !ready) | partial-fix signatures dropped | `provenImprovement` per signature |

### 0.14 transform delta (short)

| Signature | Newly converting to Correct | Still often Advise-only |
|-----------|----------------------------|-------------------------|
| `fetch_in_component` | dynamicDeps + handler/render literal fetch → service | URL/init too dynamic |
| `business_logic_in_ui` | const-arrow / function-expression helpers | inline-only math (no helper) |
| `missing_timeout` | effects that already had a cleanup return | abort already present / non-effect |
| `state_explosion` | write-only hooks → ref; still removes fully dead | all hooks read+write (no mechanical cut) |
| Restructure BOUNDARY/EXTRACT | plan step links when ready Correction files exist | proposal-only when no backing Correction |

---

## References

| Path | Role |
|------|------|
| `docs/product/PRODUCT_BLUEPRINT.md` | Mission, Correct when safe, AI structural debt |
| `docs/product/PRODUCT_VISION_LONG_TERM.md` | Ten capabilities; success = validated debt reduction |
| `docs/product/CORRECTION_SYSTEM.md` | Restructure ≠ silent Correct |
| `docs/product/SIGNATURE_CATALOG_V1.md` | Architecture Advise; growth by admission |
| `packages/engine/src/transforms/index.ts` | Correct registry |
| `packages/engine/src/signatures/catalog.ts` | 16 signatures; `descendAct` |
| `packages/engine/src/planning/generateImprovementPlan.ts` | Plan ordering |
| `packages/engine/src/changeset/` | ChangeSet apply/validate |
| `packages/engine/src/restructure/` | MOVE/EXTRACT/BOUNDARY |
| `docs/architecture/PHASE_G2_PRODUCT_LOOP.md` | Prepare → Accept loop |
| `docs/architecture/ENGINE_CURRENT_STATE_AUDIT.md` | Living capability audit |
