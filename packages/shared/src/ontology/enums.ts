/**
 * Canonical product ontology — Phase 0.
 * All apps/packages must import these types from @devrefract/shared.
 * Do not redefine Act / Verdict / Outcome elsewhere.
 */

/** Correction aspiration hierarchy: Correct → Advise → Refuse */
export type Act = "correct" | "advise" | "refuse";

/** Apex PR analysis state (P1-S) */
export type PRVerdictState =
  | "pending"
  | "healthy"
  | "corrections_ready"
  | "needs_judgment"
  | "blocked"
  | "error";

/** Derived gate publication */
export type GateEffect = "pass" | "warn" | "block";

/** Repository guardian posture (default: balanced) */
export type Posture = "relaxed" | "balanced" | "strict";

/** GitHub integration honesty */
export type InstallState = "installed" | "enforced";

/** Terminal merge attribution for Confidence */
export type OutcomePolarity = "avoided" | "shipped" | "neutral";

/** Per-claim evidence grade (V5) */
export type EvidenceGrade =
  | "proven"
  | "qualified"
  | "unknown"
  | "contradicted";

/** Human decision kinds on a PR */
export type DecisionType = "accept" | "dismiss" | "override";

/** Correction packaging lifecycle */
export type CorrectionLifecycle =
  | "available"
  | "accepted"
  | "applying"
  | "revalidating"
  | "verified"
  | "failed";

/** Instance open-set status */
export type InstanceStatus =
  | "open"
  | "accepted"
  | "dismissed"
  | "terminal";

/** ImprovementPlan lifecycle (Phase C) — planning only; not execution */
export type ImprovementPlanStatus =
  | "draft"
  | "ready_for_review"
  | "approved"
  | "completed"
  | "failed";

/** Qualitative risk on plans / steps */
export type PlanRisk = "low" | "medium" | "high";

/**
 * ChangeSet lifecycle (Phase D) — coordinated multi-file Correct.
 * Production always requires approval before applying.
 */
export type ChangeSetStatus =
  | "draft"
  | "approved"
  | "applying"
  | "validated"
  | "failed"
  | "rolled_back";

/**
 * RestructurePlan lifecycle (Phase E) — structural improvement proposal.
 * Never unattended-safe; always requires human approval in production.
 */
export type RestructurePlanStatus =
  | "draft"
  | "ready_for_review"
  | "approved"
  | "executing"
  | "completed"
  | "failed"
  | "rolled_back";

/** Bounded structural operation kinds (Phase E) — no generic rewrite */
export type RestructureOperationType =
  | "MOVE_MODULE"
  | "EXTRACT_MODULE"
  | "CREATE_BOUNDARY"
  | "RELOCATE_RESPONSIBILITY";

/**
 * Catalog domain (Phase F) — product admission lane for Signatures.
 * Distinct from repository DomainArea (checkout/payment folders).
 */
export type CatalogDomain =
  | "structural"
  | "architecture"
  | "security"
  | "quality";
