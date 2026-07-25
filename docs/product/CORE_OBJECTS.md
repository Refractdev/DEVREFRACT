# Refract — Core Product Objects

> **Status:** Locked · OBJ-R + S-OBJ-1 · amended OBJ-AMD=A  
> **Subordinate to:** Blueprint · [`FOUNDATION_LOCKS.md`](./FOUNDATION_LOCKS.md)  
> **Not:** SQL schemas, API types, or React components.

---

## Canonical objects

| Object | Definition |
|--------|------------|
| **Signature** | Product identity of a failure mode (stable ID + human name + default Act + **domain**) |
| **Detector** | Internal implementation that emits candidates → Signature |
| **Instance** | Concrete occurrence (signature + location + evidence); Accept/Dismiss target; Sig3 unit |
| **Act** | Correct \| Advise \| Refuse |
| **Correction** | Deterministic validated patch when Act=Correct and C8 satisfied (single- or multi-file); carries `previousFileContent` for rollback |
| **ValidationRecord** | First-class validation run: steps, verdict pass/warn/fail, Evidence, confidence impact (Engine 0.7+) |
| **MutationSnapshot** | Recoverable pre-change FileMap + mutations (engine-owned; not git-only) |
| **Evidence** | Graded claims: `proven` \| `qualified` \| `unknown` \| `contradicted` per claim |
| **ImprovementPlan** | Ordered, impact-aware proposal over Instances / domains. Strategy layer. **Phase G.1:** persisted + explained on Web/PR (not executed by itself). |
| **PlanStep** | One step: optional `correctionId` / `changeSetId` / `restructurePlanId` · Evidence · recommended action |
| **RepositoryIntegrity** (product read) | Phase G.1 summary: attention areas + latest plan — no vanity health score |
| **RestructurePlan** | Bounded structural target + operations (Phase E) — never unattended-safe |
| **RestructureOperation** | `MOVE_MODULE` \| `EXTRACT_MODULE` \| `CREATE_BOUNDARY` \| `RELOCATE_RESPONSIBILITY` |
| **ChangeSet** | Coordinated multi-file mutation from Correct or Restructure |
| **Correction** | Deterministic code modification (single- or multi-file) |
| **PRVerdict** | pending \| healthy \| corrections_ready \| needs_judgment \| blocked \| error |
| **GateEffect** | Pass \| Warn \| Block (derived) |
| **Posture** | Relaxed \| Balanced \| Strict (default Balanced) |
| **InstallState** | Installed \| Enforced |
| **Outcome** | Avoided \| Shipped \| Neutral |
| **HistoryEvent** | Append-only record of analyses, acts, accepts, dismissals, overrides, merges, plans |
| **Repository** | Unit of truth |
| **Understanding** | Analysis-time repo model on every `analyzeHead` (Engine 0.6+): map, graph, ownership, domains — graded claims; History-derived persistence later (RI-AMD=A) |

---

## Domains (catalog admission)

| Domain | Role |
|--------|------|
| **Structural** | AI React/TS debt — v1 core of 11 Signatures |
| **Architecture** | Layers, ownership, drilling — Plan/Restructure primary |
| **Security** | Secrets, unsafe sinks, weak crypto — **admitted Engine 0.11.0** (Advise-first under trust law) |
| **Quality** | Duplicates, dead code — same Act/Evidence rules |

---

## Relations

```text
Understanding ──► Discovery (Signatures → Instances)
                      │
                      ├─► ImprovementPlan ──► PlanStep*
                      │         │
                      │         ├─ Local Correction ──► Evidence ──► Accept ──► Apply ──► Validate
                      │         └─ RestructureAction ──► (same trust path)
                      │
                      └─ Instance ──► Act
                                      ├─ Correct ──► Correction
                                      ├─ Advise
                                      └─ Refuse

Smoke/benchmark may auto-apply Tier A only.
Production: human Accept required.
Validate fail ⇒ do not Deliver; Rollback if already applied.
```

---

## Security (S-OBJ-1 + OBJ-AMD=A + Phase F)

**Engine 0.11.0:** Security Signatures are first-class catalog entries (`domain: "security"`). They emit advisory Instances with Evidence, fold into ImprovementPlan (`security_integrity`), and never Block-by-default. Mechanical Correct is **not** enabled until transforms are proven local + high Evidence.

**Still forbidden:** Sonar-style CVE spam, generative auth redesign, silent secret rotation.

---

## Not product objects

Proposal (as free-floating inbox), Transform (as user-facing name), Hunk, Rail, Drift, GateMode (as name), ExceptionRule, OrgConfidence, generative Patch, health-score dashboards.

---

## Decision log

| ID | Status |
|----|--------|
| OBJ-R + S-OBJ-1 | **Locked** (v1) |
| OBJ-AMD=A | **Locked** — ImprovementPlan / PlanStep / multi-file Correction / Security domain path |
