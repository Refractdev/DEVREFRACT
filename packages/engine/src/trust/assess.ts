/**
 * Trust classification (Engine confidence — packaging / sandbox).
 *
 * Tier A (95–100): Engine-ready with static/sandbox proof — NOT unattended merge.
 * Restructure / ChangeSet structural ops (Phase E): never Tier A; always human approval.
 * Tier B (80–94): Correct-ready with disclosed residual risk; production still needs Accept.
 * Tier C (<80): Advise / refuse Correct packaging.
 * Tier B (80–94): Approval-required Correct (human Accept on GitHub).
 * Tier C (<80): Advise only.
 *
 * Delivery confidence is separate: see ValidationRecord after project validate.
 * Production Deliver requires ValidationRecord pass (or warn with unknowns disclosed).
 */
export type TrustTier = "A" | "B" | "C";

export type EvidenceFactorKind = "positive" | "negative" | "uncertainty";
export type EvidenceSource = "static" | "ast" | "graph" | "transform" | "sandbox";

export interface EvidenceFactor {
  kind: EvidenceFactorKind;
  source: EvidenceSource;
  summary: string;
}

export interface TrustAssessment {
  tier: TrustTier;
  /** Engine confidence (0–100) — transform + sandbox only */
  confidence: number;
  factors: EvidenceFactor[];
  riskFactors: string[];
  whySafe: string;
}

/** Post-Accept project validation outcome — distinct from Engine Tier */
export interface DeliveryAssessment {
  confidence: number;
  verdict: "pass" | "warn" | "fail";
  unknowns: string[];
  summary: string;
}

export function tierFromConfidence(confidence: number): TrustTier {
  if (confidence >= 95) return "A";
  if (confidence >= 80) return "B";
  return "C";
}

export function tierAllowsReadyCorrect(tier: TrustTier): boolean {
  return tier === "A" || tier === "B";
}

export function deliveryAssessmentFromValidation(input: {
  verdict: "pass" | "warn" | "fail";
  confidenceAfter: number;
  steps: Array<{ type: string; result: string; grade: string }>;
  summary: string;
}): DeliveryAssessment {
  const unknowns = input.steps
    .filter((s) => s.result === "unknown" || s.grade === "unknown")
    .map((s) => s.type);
  return {
    confidence: input.confidenceAfter,
    verdict: input.verdict,
    unknowns,
    summary: input.summary,
  };
}

export function assessCorrectionTrust(input: {
  signatureId: string;
  candidateDetails?: DetectorCandidateDetails;
  transformSucceeded: boolean;
  typecheckOk: boolean;
  /** Confidence boost from sandbox validation (can push B→A) */
  sandboxBoostedConfidence?: number;
}): TrustAssessment {
  const factors: EvidenceFactor[] = [];
  const riskFactors: string[] = [];
  let confidence = 70;

  switch (input.signatureId) {
    case "effect_deps_gap": {
      factors.push({
        kind: "positive",
        source: "ast",
        summary: "Missing dependency identifiers resolved in value scope",
      });
      factors.push({
        kind: "positive",
        source: "transform",
        summary: "Mechanical dependency-array edit only",
      });
      confidence = 96;
      break;
    }
    case "effect_leak": {
      factors.push({
        kind: "positive",
        source: "ast",
        summary: "Timer binding without cleanup return",
      });
      factors.push({
        kind: "positive",
        source: "transform",
        summary: "Insert clearInterval/clearTimeout in effect return",
      });
      confidence = 97;
      break;
    }
    case "dead_state": {
      const writeOnly = Boolean(
        input.candidateDetails?.deadState &&
          !input.candidateDetails.deadState.setterUnused,
      );
      if (writeOnly && input.transformSucceeded) {
        factors.push({
          kind: "positive",
          source: "ast",
          summary: "useState value unread; setter used (write-only)",
        });
        factors.push({
          kind: "positive",
          source: "transform",
          summary: "Rewrite write-only useState → useRef + ref.current =",
        });
        confidence = 88;
        riskFactors.push("Write-only ref does not trigger re-renders");
      } else {
        factors.push({
          kind: "positive",
          source: "ast",
          summary: "useState value unread; setter unused",
        });
        confidence = 94;
        riskFactors.push("May remove intentional future state");
      }
      break;
    }
    case "missing_timeout": {
      if (input.transformSucceeded) {
        factors.push({
          kind: "positive",
          source: "ast",
          summary: "Effect-local fetch/axios without AbortSignal",
        });
        factors.push({
          kind: "positive",
          source: "transform",
          summary:
            "AbortController + signal; abort merged into cleanup or new return",
        });
        confidence = 88;
        riskFactors.push(
          "Does not add request timeouts — only abort-on-unmount wiring",
        );
      } else {
        factors.push({
          kind: "uncertainty",
          source: "ast",
          summary: "Missing timeout/abort detected; Correct packaging refused",
        });
        confidence = 50;
      }
      break;
    }
    case "state_explosion": {
      const n = input.candidateDetails?.removableDeadStates?.length ?? 0;
      const w = input.candidateDetails?.writeOnlyStates?.length ?? 0;
      if (input.transformSucceeded && (n > 0 || w > 0)) {
        if (n > 0) {
          factors.push({
            kind: "positive",
            source: "ast",
            summary: `${n} fully unused useState hook(s) inside oversized state component`,
          });
          factors.push({
            kind: "positive",
            source: "transform",
            summary: "Remove unread state+setter declarations only",
          });
        }
        if (w > 0) {
          factors.push({
            kind: "positive",
            source: "ast",
            summary: `${w} write-only useState hook(s) (value unread, setter used)`,
          });
          factors.push({
            kind: "positive",
            source: "transform",
            summary: "Rewrite write-only useState → useRef + ref.current =",
          });
        }
        confidence = n > 0 && w > 0 ? 88 : n > 0 ? 90 : 86;
        riskFactors.push("Does not redesign state architecture");
      } else if (input.transformSucceeded) {
        factors.push({
          kind: "positive",
          source: "transform",
          summary:
            "Extract contiguous useState block into local use*LocalState hook",
        });
        confidence = 84;
        riskFactors.push("Hook extract is mechanical — review Accept");
      } else {
        factors.push({
          kind: "uncertainty",
          source: "ast",
          summary:
            "Many useState hooks — no mechanical dead/write-only/hook-extract path",
        });
        confidence = 48;
        riskFactors.push("Advise until a bounded extract exists");
      }
      break;
    }
    case "duplicate_logic": {
      if (input.candidateDetails?.sameModule && input.candidateDetails.isPure) {
        factors.push({
          kind: "positive",
          source: "ast",
          summary: "Identical normalized body; pure-function verified",
        });
        factors.push({
          kind: "positive",
          source: "transform",
          summary: "Same-module forwarder preserves signature",
        });
        confidence = 94;
      } else if (
        input.candidateDetails?.sameModule === false &&
        input.candidateDetails.isPure &&
        input.transformSucceeded
      ) {
        // Phase D — extract shared utility (bounded ChangeSet)
        factors.push({
          kind: "positive",
          source: "ast",
          summary: "Identical pure bodies across modules",
        });
        factors.push({
          kind: "positive",
          source: "transform",
          summary: "Shared utility extract + import rewrite (ChangeSet)",
        });
        confidence = 91;
        riskFactors.push("Multi-file ChangeSet — requires project validate");
      } else if (input.candidateDetails?.sameModule) {
        factors.push({
          kind: "negative",
          source: "ast",
          summary: "Duplicate has side effects — Correct refused",
        });
        confidence = 45;
        riskFactors.push(
          ...(input.candidateDetails.purityReasons ?? ["impure body"]),
        );
      } else {
        factors.push({
          kind: "negative",
          source: "graph",
          summary: "Cross-file duplicate without pure+transform — Advise",
        });
        confidence = 55;
        riskFactors.push("Cross-file move requires Phase D shared-utility path");
      }
      break;
    }
    case "fetch_in_component": {
      const f = input.candidateDetails?.fetchInComponent;
      if (input.transformSucceeded) {
        factors.push({
          kind: "positive",
          source: "ast",
          summary: f?.dynamicDeps
            ? "fetch/axios in component — service extract despite dynamic deps"
            : f?.extractable
              ? "fetch inside useEffect with static dependency array"
              : "fetch/axios call-site extractable to service module",
        });
        factors.push({
          kind: "positive",
          source: "transform",
          summary: "Service/hook extraction preserves call expression as-is",
        });
        confidence = f?.extractable && !f.dynamicDeps ? 90 : 84;
        if (f?.preservesDeps) {
          factors.push({
            kind: "positive",
            source: "ast",
            summary: "Dependency array preserved as static identifiers",
          });
          confidence += 2;
        }
        if (f?.preservesCleanup) {
          factors.push({
            kind: "positive",
            source: "ast",
            summary: "Effect cleanup present and moved with hook",
          });
          confidence += 1;
        }
        if (f?.preservesLoading || f?.preservesError) {
          factors.push({
            kind: "positive",
            source: "ast",
            summary: "Loading/error setters referenced in effect moved with hook",
          });
          confidence += 1;
        }
        confidence = Math.min(94, confidence);
        if (f?.dynamicDeps) {
          riskFactors.push(
            "Dynamic deps — service extract only; same-file hook refused",
          );
        }
        riskFactors.push(
          "Hook/service naming heuristic — review Accept for tier B until sandbox",
        );
      } else if (f?.dynamicDeps) {
        factors.push({
          kind: "negative",
          source: "ast",
          summary:
            "Dynamic/non-literal dependency array — same-file hook refused; service extract unavailable",
        });
        confidence = 40;
        riskFactors.push("Dynamic deps or non-literal URL/init blocked Correct");
      } else {
        factors.push({
          kind: "negative",
          source: "ast",
          summary: "fetch not in a simple extractable pattern",
        });
        confidence = 40;
        riskFactors.push("URL/init too dynamic or pattern unsupported");
      }
      break;
    }
    case "business_logic_in_ui": {
      if (input.transformSucceeded) {
        factors.push({
          kind: "positive",
          source: "transform",
          summary:
            "Nested pure domain helpers extracted to domain/ module — JSX left in UI",
        });
        factors.push({
          kind: "positive",
          source: "ast",
          summary: "Extracted helpers had no JSX/setState/fetch side effects",
        });
        confidence = 86;
        riskFactors.push(
          "Heuristic purity — project validate required after Accept",
        );
      } else {
        factors.push({
          kind: "uncertainty",
          source: "ast",
          summary:
            "Logic-in-UI detected but no nested pure helper eligible for extract",
        });
        confidence = 45;
        riskFactors.push("Advise until a bounded extract region exists");
      }
      break;
    }
    case "missing_error_boundary": {
      if (input.transformSucceeded) {
        factors.push({
          kind: "positive",
          source: "transform",
          summary: "Minimal ErrorBoundary scaffold + App wrap",
        });
        confidence = 84;
        riskFactors.push("Boundary UI is minimal — customize recovery UX");
      } else {
        confidence = 45;
        riskFactors.push("App export or return JSX not eligible for wrap");
      }
      break;
    }
    case "prop_drilling": {
      if (input.transformSucceeded) {
        factors.push({
          kind: "positive",
          source: "transform",
          summary: "Context provider for single-child forwarded props",
        });
        confidence = 82;
        riskFactors.push("Bounded to one child recipient — review consumer");
      } else {
        confidence = 48;
        riskFactors.push("Multi-child or spread attrs — Advise");
      }
      break;
    }
    case "layer_violation": {
      if (input.transformSucceeded) {
        factors.push({
          kind: "positive",
          source: "transform",
          summary: "Import rewritten to existing services/domain module",
        });
        confidence = 83;
        riskFactors.push("Shim only when backing module already exists");
      } else {
        confidence = 50;
        riskFactors.push("No existing service/domain target for import shim");
      }
      break;
    }
    default:
      confidence = 60;
      riskFactors.push("No specialized trust model for this Signature");
  }

  if (!input.transformSucceeded) {
    confidence = Math.min(confidence, 50);
    factors.push({
      kind: "negative",
      source: "transform",
      summary: "Transform did not produce a patch",
    });
  }
  if (!input.typecheckOk) {
    confidence = Math.min(confidence, 40);
    factors.push({
      kind: "negative",
      source: "static",
      summary: "Post-Correct syntactic check failed",
    });
    riskFactors.push("Patch would not parse");
  }

  if (typeof input.sandboxBoostedConfidence === "number") {
    factors.push({
      kind: "positive",
      source: "sandbox",
      summary: `Sandbox validation adjusted confidence → ${input.sandboxBoostedConfidence}%`,
    });
    confidence = input.sandboxBoostedConfidence;
  }

  const tier = tierFromConfidence(confidence);
  const whySafe =
    tier === "C"
      ? "Confidence below Correct threshold — Advise only."
      : factors
          .filter((f) => f.kind === "positive")
          .map((f) => f.summary)
          .join("; ") || "Deterministic local transform with Evidence.";

  return { tier, confidence, factors, riskFactors, whySafe };
}

type DetectorCandidateDetails = {
  sameModule?: boolean;
  isPure?: boolean;
  purityReasons?: string[];
  fetchInComponent?: {
    extractable: boolean;
    dynamicDeps?: boolean;
    preservesLoading?: boolean;
    preservesError?: boolean;
    preservesCleanup?: boolean;
    preservesDeps?: boolean;
  };
  missingDeps?: string[];
  removableDeadStates?: Array<{
    startLine: number;
    stateName: string;
    setterName: string;
  }>;
  writeOnlyStates?: Array<{
    startLine: number;
    stateName: string;
    setterName: string;
  }>;
  deadState?: {
    stateName: string;
    setterName: string;
    setterUnused?: boolean;
  };
};
