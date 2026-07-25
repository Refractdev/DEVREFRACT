import type {
  EvidenceGrade,
  GateEffect,
  Instance,
  ImprovementPlan,
} from "@devrefract/shared";
import { gateEffectToLabel, type ReceiptGateLabel } from "../verdict/computeGateEffect.js";

export interface ReceiptFinding {
  instanceId: string;
  signatureId: string;
  title: string;
  filePath: string;
  fingerprint: string;
  deepLink: string;
}

export interface AiCodeReceipt {
  summary: string;
  gate: ReceiptGateLabel;
  structuralChanges: string[];
  introducedDebt: ReceiptFinding[];
  eliminatedDebt: ReceiptFinding[];
  integrityDelta: {
    before?: string;
    after: string;
    note: string;
  };
  evidence: Array<{ claimKey: string; grade: string; note?: string }>;
  confidence: number;
  affectedModules: string[];
  recommendations: string[];
  findings: ReceiptFinding[];
}

export interface BuildAiCodeReceiptInput {
  gateEffect: GateEffect;
  instances: Instance[];
  /** Fingerprints from the previous analysis run on this PR (if any) */
  previousFingerprints?: string[];
  previousInstanceSummaries?: Array<{
    fingerprint: string;
    instanceId: string;
    signatureId: string;
    title?: string;
    filePath: string;
  }>;
  improvementPlan?: Pick<
    ImprovementPlan,
    "summary" | "planSteps" | "overallRisk" | "domains" | "evidence"
  > | null;
  repositoryId: string;
  webAppBaseUrl: string;
  /** Optional understanding claim grades */
  understandingClaims?: Array<{
    claimKey: string;
    grade: EvidenceGrade;
    note?: string;
  }>;
}

function deepLink(
  base: string,
  repositoryId: string,
  instanceId: string,
): string {
  const root = base.replace(/\/$/, "");
  return `${root}/repositories/${repositoryId}?instance=${encodeURIComponent(instanceId)}`;
}

function toFinding(
  inst: Pick<
    Instance,
    "id" | "signatureId" | "title" | "filePath" | "fingerprint"
  >,
  repositoryId: string,
  webAppBaseUrl: string,
): ReceiptFinding {
  return {
    instanceId: inst.id,
    signatureId: inst.signatureId,
    title: inst.title ?? inst.signatureId,
    filePath: inst.filePath,
    fingerprint: inst.fingerprint,
    deepLink: deepLink(webAppBaseUrl, repositoryId, inst.id),
  };
}

/**
 * Build an AI Code Receipt from analysis results for PR publication.
 */
export function buildAiCodeReceipt(
  input: BuildAiCodeReceiptInput,
): AiCodeReceipt {
  const gate = gateEffectToLabel(input.gateEffect);
  const prev = new Set(input.previousFingerprints ?? []);
  const currentFp = new Set(input.instances.map((i) => i.fingerprint));

  const introducedDebt = input.instances
    .filter((i) => !prev.has(i.fingerprint))
    .map((i) => toFinding(i, input.repositoryId, input.webAppBaseUrl));

  const eliminatedDebt = (input.previousInstanceSummaries ?? [])
    .filter((p) => !currentFp.has(p.fingerprint))
    .map((p) =>
      toFinding(
        {
          id: p.instanceId,
          signatureId: p.signatureId,
          title: p.title,
          filePath: p.filePath,
          fingerprint: p.fingerprint,
        },
        input.repositoryId,
        input.webAppBaseUrl,
      ),
    );

  const findings = input.instances.map((i) =>
    toFinding(i, input.repositoryId, input.webAppBaseUrl),
  );

  const affectedModules = [
    ...new Set(input.instances.map((i) => i.filePath)),
  ].sort();

  const structuralChanges: string[] = [];
  if (introducedDebt.length > 0) {
    structuralChanges.push(
      `${introducedDebt.length} new structural finding${introducedDebt.length === 1 ? "" : "s"} on this HEAD`,
    );
  }
  if (eliminatedDebt.length > 0) {
    structuralChanges.push(
      `${eliminatedDebt.length} finding${eliminatedDebt.length === 1 ? "" : "s"} cleared vs prior analysis`,
    );
  }
  if (structuralChanges.length === 0) {
    structuralChanges.push(
      input.instances.length === 0
        ? "No Signature instances on this HEAD"
        : "Findings unchanged vs prior analysis (or first run)",
    );
  }

  const confidences = input.instances
    .map((i) => i.confidence)
    .filter((c): c is number => typeof c === "number");
  const confidence =
    confidences.length > 0
      ? Math.round(
          confidences.reduce((a, b) => a + b, 0) / confidences.length,
        )
      : input.instances.length === 0
        ? 100
        : 60;

  const recommendations: string[] = [];
  const plan = input.improvementPlan;
  if (plan && plan.planSteps.length > 0) {
    const ordered = [...plan.planSteps].sort((a, b) => a.order - b.order);
    for (const step of ordered.slice(0, 5)) {
      recommendations.push(
        `${step.title} (${step.act} · risk ${step.risk})`,
      );
    }
  } else if (input.instances.some((i) => i.act === "correct")) {
    recommendations.push("Accept ready Corrections on the DevRefract check");
  } else if (input.instances.length > 0) {
    recommendations.push("Review Advise findings before merge");
  } else {
    recommendations.push("No action required — HEAD is Healthy");
  }

  const evidence = input.understandingClaims
    ? input.understandingClaims.slice(0, 8).map((c) => ({
        claimKey: c.claimKey,
        grade: c.grade,
        note: c.note,
      }))
    : plan
      ? [
          {
            claimKey: "improvement_plan",
            grade: "qualified",
            note: plan.summary.slice(0, 160),
          },
        ]
      : [];

  const afterLabel =
    input.instances.length === 0
      ? "healthy"
      : `${input.instances.length} open finding${input.instances.length === 1 ? "" : "s"}`;
  const beforeLabel =
    prev.size > 0
      ? `${prev.size} prior fingerprint${prev.size === 1 ? "" : "s"}`
      : undefined;

  const summaryParts = [
    `Gate ${gate}`,
    introducedDebt.length > 0
      ? `+${introducedDebt.length} introduced`
      : null,
    eliminatedDebt.length > 0
      ? `−${eliminatedDebt.length} eliminated`
      : null,
    `integrity: ${afterLabel}`,
  ].filter(Boolean);

  return {
    summary: summaryParts.join(" · "),
    gate,
    structuralChanges,
    introducedDebt,
    eliminatedDebt,
    integrityDelta: {
      before: beforeLabel,
      after: afterLabel,
      note:
        prev.size === 0
          ? "No prior analysis fingerprints for this PR — introduced debt equals current findings"
          : `Delta vs ${prev.size} prior fingerprint(s)`,
    },
    evidence,
    confidence,
    affectedModules,
    recommendations,
    findings,
  };
}
