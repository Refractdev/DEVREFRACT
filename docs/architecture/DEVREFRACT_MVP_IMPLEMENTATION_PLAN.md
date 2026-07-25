# DevRefract — MVP Implementation Plan

> **Status:** Official · correct build order for V2  
> **Audience:** Engineering leadership + implementers  
> **Authority:** Follows architecture docs in this folder; does not invent product law  
> **Scope:** Phased delivery order, dependencies, exit criteria. **No tickets. No feature laundry lists.**

**Philosophy:** Simple outside, deep inside.  
**Guiding question:** *Does this make AI-generated code safer to ship?*  
If a phase item does not improve merge safety or honest memory, cut it.

---

## 0. Sequencing law

```text
Foundation (repo, contracts, DB)
        ↓
Engine foundation (parse → structure → first Signatures)
        ↓
GitHub integration (PR analysis → Check + Comment)
        ↓
Corrections (transforms → Accept → bot commit → validation)
        ↓
Web App memory (repos → history → Confidence)
        ↓
Polish (UX · reliability · performance)
```

**Do not invert:**

- Web Confidence before Outcomes  
- Accept before Evidence / Correct readiness  
- Fancy Overview before honest Check  
- Microservices before a working Engine + PR loop  

---

## Phase 0 — Foundation

### Objective

Stand up the monorepo, shared contracts, and conceptual schema so all later work shares one ontology.

### Why it exists

Without frozen boundaries and contracts, apps invent parallel types and the Engine stops being a single moat.

### Includes

- Repository layout per [`DEVREFRACT_REPOSITORY_STRUCTURE.md`](./DEVREFRACT_REPOSITORY_STRUCTURE.md)  
- Workspace tooling (apps + packages wired)  
- `packages/shared` ontology contracts (Signature, Instance, Act, Correction, Evidence, Verdict, Outcome, …)  
- Database foundation aligned to [`DEVREFRACT_DATABASE_SCHEMA.md`](./DEVREFRACT_DATABASE_SCHEMA.md) (migrations may start here; this plan does not list tickets)  
- Architecture docs accepted as source of truth  

### Dependencies

- None (start here)  
- Product constitution + stack freeze available for reference  

### Advance when

- [ ] Monorepo builds/typechecks empty apps/packages skeleton  
- [ ] Shared ontology types exist and are the only canonical definitions  
- [ ] Import boundary rules documented and enforceable by convention/lint where practical  
- [ ] Core tables/entities planned or migrated without score/health vanity tables  

---

## Phase 1 — Engine foundation

### Objective

Make `packages/engine` real: parse TS/TSX, build structural model + code graph, emit first Signature-linked Instances.

### Why it exists

GitHub and Web are worthless without proprietary intelligence. The Engine is the product.

### Includes

- Parsing (AST, imports, symbols)  
- Structural understanding + code graph  
- Pattern recognition for a **small** first Signature set (quality over quantity)  
- Signature mapping + Instance creation  
- Explicit **no** generative Correct yet (may stub Advise-only)  

### Dependencies

- Phase 0 complete  
- [`DEVREFRACT_ENGINE_ARCHITECTURE.md`](./DEVREFRACT_ENGINE_ARCHITECTURE.md)  

### Advance when

- [ ] Engine can analyze a fixture React/TS repo HEAD and emit Instances with `signature_id` + Act  
- [ ] Detectors are internal; product vocabulary is Signatures  
- [ ] Replay-ish tests: same fixture ⇒ stable Instance set  
- [ ] LLM is not used to create Instances  

---

## Phase 2 — GitHub integration

### Objective

Wire Install → webhook → worker → Engine → **Verdict → Check + Comment** on real PRs.

### Why it exists

DevRefract is PR-first. First value must appear where developers already work — without requiring Enforced or Web Accept.

### Includes

- GitHub App auth + installation binding  
- Webhook verify + enqueue  
- Worker job claim + clone/analyze  
- Check pending → terminal with Verdict language (no scores)  
- Single idempotent summary comment  
- InstallState = Installed; Enforced detection may be thin but copy must not lie  

### Dependencies

- Phase 1 (Engine emits Instances)  
- [`DEVREFRACT_GITHUB_APP_ARCHITECTURE.md`](./DEVREFRACT_GITHUB_APP_ARCHITECTURE.md)  

### Advance when

- [ ] Open/sync PR triggers analysis and publishes Check + one comment  
- [ ] Healthy path is quiet; incomplete analysis never Healthy  
- [ ] Webhook path stays fast (work in worker)  
- [ ] Developer can understand Verdict without leaving GitHub  

---

## Phase 3 — Corrections

### Objective

Ship scarce **safe transformations**, Evidence packaging, Accept on GitHub, bot commit, revalidation.

### Why it exists

Detection without trustworthy Correct (or honest Advise) recreates review bots. Accept → commit → revalidate is the trust loop.

### Includes

- Deterministic transforms for Signatures that default to Correct  
- Validation + Evidence grades  
- Descend Act when C8/Evidence fails  
- Accept / Dismiss on PR  
- Bot commit + full revalidation  
- Draft/fork/no-commit degradation  
- Outcome attribution on merge (data plane for Phase 4)  

### Dependencies

- Phase 2 (PR surface exists)  
- Engine transform + validation modules  

### Advance when

- [ ] Ready Correction can be Accepted on GitHub without Web  
- [ ] Bot commit lands; revalidation refreshes Verdict  
- [ ] Failed apply never narrated as success  
- [ ] Advise has no Accept CTA  
- [ ] Merge writes Outcomes (Avoided / Shipped / Neutral)  

---

## Phase 4 — Web App (memory)

### Objective

Ship the memory surface: Repositories, History, Overview/Confidence — **not** a findings dashboard.

### Why it exists

Trust over time cannot fit in a single PR. Web answers “is AI-speed change getting safer?” using Outcomes.

### Includes

- Auth + repository list (InstallState, attention)  
- Repository History (HistoryEvents / Outcomes)  
- Overview Confidence narrative + Avoided vs Shipped (cold start honest)  
- Merge checks / Posture / Require check CTA  
- Account thin surface  

### Dependencies

- Phase 3 Outcomes exist  
- **No** Confidence claims before cold-start clearance  

### Advance when

- [ ] Web never required for default Accept  
- [ ] Overview uses Outcomes only — no score gauges  
- [ ] Cold start empty state is honest  
- [ ] Nav stays tiny (Overview · Repositories · Account)  

---

## Phase 5 — Polish

### Objective

Harden UX clarity, reliability, and performance without adding platform sprawl.

### Why it exists

Trust dies on flaky Checks, duplicate comments, timeouts that fake green, and confusing copy.

### Includes

- Idempotency / retry hardening  
- Worker timeout honesty + scaling path if needed  
- Copy pass (Installed ≠ Enforced; Evidence claims)  
- Performance on medium repos (scoped file sets, Pending honesty)  
- UX polish on PR comment hierarchy and Web empty/healthy states  

### Dependencies

- Phases 0–4 kernel working  

### Advance when (MVP “done enough”)

- [ ] PR loop reliable under normal sync/Accept/merge  
- [ ] No vanity metrics introduced during polish  
- [ ] Guiding question still passes for every remaining surface  
- [ ] Team can onboard a React/TS GitHub repo to first Accept without a tour of dashboards  

---

## Cross-phase non-goals (entire MVP)

- ESLint/Sonar/Snyk clone positioning  
- Generative Correct as core  
- Multi-host VCS  
- Security/Govern/Monitor as peer product pillars  
- Seat/activity metering as identity  
- Microservices mesh  
- Features that do not increase merge confidence  

---

## Phase dependency diagram

```mermaid
flowchart LR
  P0[Phase0_Foundation] --> P1[Phase1_Engine]
  P1 --> P2[Phase2_GitHub]
  P2 --> P3[Phase3_Corrections]
  P3 --> P4[Phase4_WebMemory]
  P4 --> P5[Phase5_Polish]
```

---

## Related documents

- [`README.md`](./README.md)  
- [`DEVREFRACT_REPOSITORY_STRUCTURE.md`](./DEVREFRACT_REPOSITORY_STRUCTURE.md)  
- [`DEVREFRACT_ENGINE_ARCHITECTURE.md`](./DEVREFRACT_ENGINE_ARCHITECTURE.md)  
- [`DEVREFRACT_DATABASE_SCHEMA.md`](./DEVREFRACT_DATABASE_SCHEMA.md)  
- [`DEVREFRACT_GITHUB_APP_ARCHITECTURE.md`](./DEVREFRACT_GITHUB_APP_ARCHITECTURE.md)  

---

*End of MVP Implementation Plan. Execute in order. Do not skip Engine or Outcomes to chase UI.*
