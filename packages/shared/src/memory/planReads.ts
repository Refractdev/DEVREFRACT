/**
 * Phase G.1 — project engine ImprovementPlan → Memory* without reinventing planning.
 */

import type { Act } from "../ontology/enums.js";
import type { ImprovementPlan, Instance, PlanStep } from "../ontology/entities.js";
import {
  ARCHITECTURE_SIGNATURE_IDS,
  SECURITY_SIGNATURE_IDS,
  type MemoryAttentionArea,
  type MemoryImprovementPlan,
  type MemoryPlanStep,
  type MemoryRepositoryIntegrity,
} from "./reads.js";

const SECURITY = new Set(SECURITY_SIGNATURE_IDS);
const ARCHITECTURE = new Set(ARCHITECTURE_SIGNATURE_IDS);

export function recommendedActionForStep(step: PlanStep): string {
  if (step.act === "correct" && step.correctionId) {
    return step.changeSetId
      ? "Prepare ChangeSet, then Accept on GitHub (human approval required)"
      : "Prepare Correction, then Accept on GitHub (human approval required)";
  }
  if (step.act === "correct") {
    return "Correct intended but not packaged — review Evidence; no Accept yet";
  }
  return "Refract can explain this improvement but cannot safely apply it yet.";
}

export function assessPrepareCapability(input: {
  step: PlanStep;
  correctionReady?: boolean;
  correctionLifecycle?: string;
}): Pick<
  MemoryPlanStep,
  "canPrepare" | "prepareStatus" | "cannotPrepareReason" | "recommendedAction"
> {
  const recommendedAction = recommendedActionForStep(input.step);
  if (input.step.act !== "correct") {
    return {
      canPrepare: false,
      prepareStatus: "advise_only",
      cannotPrepareReason:
        "Refract can explain this improvement but cannot safely apply it yet.",
      recommendedAction,
    };
  }
  if (!input.step.correctionId) {
    return {
      canPrepare: false,
      prepareStatus: "no_correction",
      cannotPrepareReason:
        "No packaged Correction exists for this step — transform refused or Evidence incomplete.",
      recommendedAction,
    };
  }
  if (
    input.correctionReady === false ||
    (input.correctionLifecycle && input.correctionLifecycle !== "available")
  ) {
    return {
      canPrepare: false,
      prepareStatus: "not_ready",
      cannotPrepareReason:
        "Correction exists but is not ready for Accept (lifecycle or Evidence gate).",
      recommendedAction,
    };
  }
  if (input.correctionReady !== true) {
    // Unknown readiness — honest, not ready to prepare
    return {
      canPrepare: false,
      prepareStatus: "not_ready",
      cannotPrepareReason:
        "Correction readiness unknown — re-run analysis or open the PR Check.",
      recommendedAction,
    };
  }
  return {
    canPrepare: true,
    prepareStatus: "ready",
    recommendedAction,
  };
}

export function toMemoryPlanStep(
  step: PlanStep,
  prepare?: {
    correctionReady?: boolean;
    correctionLifecycle?: string;
  },
): MemoryPlanStep {
  const prep = assessPrepareCapability({
    step,
    correctionReady: prepare?.correctionReady,
    correctionLifecycle: prepare?.correctionLifecycle,
  });
  return {
    id: step.id,
    order: step.order,
    title: step.title,
    description: step.description,
    act: step.act,
    risk: step.risk,
    confidence: step.confidence,
    affectedDomains: step.affectedDomains,
    affectedFiles: step.affectedFiles,
    instanceIds: step.instanceIds,
    correctionId: step.correctionId,
    changeSetId: step.changeSetId,
    evidence: step.evidence,
    validationRequirements: step.validationRequirements,
    recommendedAction: prep.recommendedAction,
    canPrepare: prep.canPrepare,
    prepareStatus: prep.prepareStatus,
    cannotPrepareReason: prep.cannotPrepareReason,
  };
}

export function toMemoryImprovementPlan(
  plan: ImprovementPlan,
  analysisRunId: string,
  prepareByCorrection?: Map<
    string,
    { ready: boolean; lifecycle: string }
  >,
): MemoryImprovementPlan {
  const steps = [...plan.planSteps]
    .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id))
    .map((s) => {
      const corr = s.correctionId
        ? prepareByCorrection?.get(s.correctionId)
        : undefined;
      return toMemoryPlanStep(s, {
        correctionReady: corr?.ready,
        correctionLifecycle: corr?.lifecycle,
      });
    });
  return {
    id: plan.id,
    repositoryId: plan.repositoryId,
    analysisRunId,
    createdAt: plan.createdAt,
    status: plan.status,
    scope: plan.scope,
    summary: plan.summary,
    overallRisk: plan.overallRisk,
    overallConfidence: plan.overallConfidence,
    domains: plan.domains,
    instanceIds: plan.instanceIds,
    evidence: plan.evidence,
    steps,
  };
}

function attentionKind(signatureId: string): MemoryAttentionArea["kind"] {
  if (SECURITY.has(signatureId)) return "security";
  if (ARCHITECTURE.has(signatureId)) return "architecture";
  if (
    signatureId === "duplicate_logic" ||
    signatureId === "dead_state" ||
    signatureId === "state_explosion"
  ) {
    return "maintenance";
  }
  return "other";
}

function areaTitle(kind: MemoryAttentionArea["kind"]): string {
  if (kind === "security") return "Security";
  if (kind === "architecture") return "Architecture";
  if (kind === "maintenance") return "Maintenance";
  return "Other integrity concerns";
}

/**
 * Build integrity summary from open Instances + latest plan.
 * Never invents scores; unknowns stay explicit when analysis is absent.
 */
export function buildRepositoryIntegrity(input: {
  repositoryId: string;
  ownerLogin: string;
  name: string;
  openInstances: Instance[];
  correctReadyCount: number;
  latestPlan: MemoryImprovementPlan | null;
}): MemoryRepositoryIntegrity {
  const { openInstances, latestPlan, correctReadyCount } = input;
  const unknowns: string[] = [];

  if (!latestPlan && openInstances.length === 0) {
    unknowns.push("No analysis plan stored yet for this repository");
  }

  const securityFindingCount = openInstances.filter((i) =>
    SECURITY.has(i.signatureId),
  ).length;

  const byKind = new Map<MemoryAttentionArea["kind"], Instance[]>();
  for (const inst of openInstances) {
    const kind = attentionKind(inst.signatureId);
    const list = byKind.get(kind) ?? [];
    list.push(inst);
    byKind.set(kind, list);
  }

  const kindOrder: MemoryAttentionArea["kind"][] = [
    "security",
    "architecture",
    "maintenance",
    "other",
  ];

  const attentionAreas: MemoryAttentionArea[] = [];
  for (const kind of kindOrder) {
    const list = byKind.get(kind);
    if (!list || list.length === 0) continue;
    const titles = [
      ...new Set(
        list
          .map((i) => i.title ?? i.signatureId)
          .filter(Boolean)
          .slice(0, 4),
      ),
    ];
    const manual = list.every((i) => i.act !== "correct");
    const confidences = list
      .map((i) => i.confidence)
      .filter((c): c is number => typeof c === "number");
    const minConf =
      confidences.length > 0 ? Math.min(...confidences) : undefined;
    const uncertainties = [
      ...new Set(list.flatMap((i) => i.uncertaintyFactors ?? [])),
    ].slice(0, 4);
    if (list.some((i) => !i.evidenceFactors?.length)) {
      uncertainties.push("Some findings have limited Evidence factors");
    }

    attentionAreas.push({
      kind,
      title: areaTitle(kind),
      detail: titles.join("; "),
      requiresManualAction: manual || kind === "security",
      confidence: minConf,
      uncertainties,
    });
  }

  let leadSentence: string;
  if (openInstances.length === 0 && !latestPlan) {
    leadSentence =
      "No stored improvement analysis yet — connect a PR analysis or wait for the next run.";
  } else if (openInstances.length === 0) {
    leadSentence =
      latestPlan?.summary ??
      "Latest plan is available; no open findings on tracked pull requests.";
  } else if (securityFindingCount > 0 && correctReadyCount > 0) {
    leadSentence = `Open integrity concerns include security Advise and ${correctReadyCount} Correct-ready change${correctReadyCount === 1 ? "" : "s"} — review the plan, then Accept on GitHub.`;
  } else if (securityFindingCount > 0) {
    leadSentence =
      "Security integrity concerns need manual remediation — Refract will not auto-rotate secrets or rewrite auth.";
  } else if (correctReadyCount > 0) {
    leadSentence = `${correctReadyCount} deterministic Correct${correctReadyCount === 1 ? "" : "s"} ready for Accept on GitHub; remaining items stay Advise.`;
  } else {
    leadSentence =
      latestPlan?.summary ??
      `${openInstances.length} open finding${openInstances.length === 1 ? "" : "s"} need judgment — no ready Correct packaged.`;
  }

  return {
    repositoryId: input.repositoryId,
    ownerLogin: input.ownerLogin,
    name: input.name,
    leadSentence,
    analyzedAt: latestPlan?.createdAt ?? null,
    openFindingCount: openInstances.length,
    correctReadyCount,
    securityFindingCount,
    attentionAreas,
    latestPlan,
    unknowns,
  };
}

/** Helper for publish copy — count security among instances */
export function countSecurityInstances(
  instances: Array<{ signatureId: string }>,
): number {
  return instances.filter((i) => SECURITY.has(i.signatureId)).length;
}

export function isSecuritySignature(signatureId: string): boolean {
  return SECURITY.has(signatureId);
}

export function actLabel(act: Act): string {
  if (act === "correct") return "Correct (when packaged)";
  if (act === "refuse") return "Refuse";
  return "Advise";
}
