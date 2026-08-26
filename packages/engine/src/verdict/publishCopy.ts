import type {
  GateEffect,
  ImprovementPlan,
  Instance,
  PRVerdictState,
} from "@devrefract/shared";
import { isSecuritySignature } from "@devrefract/shared";
import type { AiCodeReceipt } from "../receipt/buildAiCodeReceipt.js";
import {
  gateEffectToCheckConclusion,
  gateEffectToLabel,
} from "./computeGateEffect.js";

const SIGNATURE_LABELS: Record<string, string> = {
  fetch_in_component: "Fetch-in-Component",
  effect_deps_gap: "Effect-Deps-Gap",
  state_explosion: "State-Explosion",
  effect_leak: "Effect-Cleanup-Gap",
  prop_drilling: "Prop-Drilling",
  duplicate_logic: "Duplicate-Logic",
  dead_state: "Dead-State",
  business_logic_in_ui: "Logic-in-UI",
  layer_violation: "Layer-Violation",
  missing_timeout: "Missing-Timeout",
  missing_error_boundary: "Missing-Error-Boundary",
  // Phase F / G.1 — Security domain labels
  secret_in_source: "Secret-in-Source",
  dangerous_code_execution: "Dangerous-Code-Execution",
  unsafe_command_execution: "Unsafe-Command-Execution",
  sql_injection_risk: "SQL-Injection-Risk",
  weak_cryptography: "Weak-Cryptography",
  architecture_contract_violation: "Architecture-Contract-Violation",
};

export interface PublishCopyInput {
  state: PRVerdictState;
  instances: Pick<
    Instance,
    | "id"
    | "signatureId"
    | "filePath"
    | "act"
    | "title"
    | "severity"
    | "confidence"
    | "category"
  >[];
  installState: "installed" | "enforced";
  readyCorrectionCount?: number;
  /** When set, prefer timeout-honest Error copy */
  errorClass?: string;
  /** Phase G.1 — ImprovementPlan for PR explanation (not Accept) */
  improvementPlan?: Pick<
    ImprovementPlan,
    "summary" | "planSteps" | "overallRisk" | "domains" | "evidence"
  > | null;
  /** Gate effect from posture matrix — drives PASS/WARNING/FAIL */
  gateEffect?: GateEffect;
  /** AI Code Receipt for PR comment + check summary */
  receipt?: AiCodeReceipt;
  /** When a packaged RestructurePlan is the Accept payload */
  restructureAccept?: RestructureAcceptCopy | null;
}

export interface CheckAction {
  label: string;
  identifier: string;
  description?: string;
}

export interface RestructureAcceptCopy {
  source: string;
  destination: string;
  importRewriteCount: number;
  deletesSource: boolean;
}

export function describeRestructureAccept(input: {
  improvementPlan?: Pick<ImprovementPlan, "planSteps"> | null;
  corrections?: Array<{
    id: string;
    ready?: boolean;
    files?: Array<{ path: string; kind: string }>;
  }>;
}): RestructureAcceptCopy | undefined {
  const step = input.improvementPlan?.planSteps.find(
    (s) => s.restructurePlanId && s.correctionId,
  );
  const corr =
    (step?.correctionId
      ? input.corrections?.find((c) => c.id === step.correctionId)
      : undefined) ??
    input.corrections?.find(
      (c) => c.ready && c.files?.some((f) => f.kind === "delete"),
    );
  if (!corr?.files?.length) return undefined;
  const deleted = corr.files.filter((f) => f.kind === "delete");
  const created = corr.files.filter((f) => f.kind === "create");
  const modified = corr.files.filter((f) => f.kind === "modify");
  if (deleted.length === 0 && created.length === 0) return undefined;
  return {
    source: deleted[0]?.path ?? "",
    destination: created[0]?.path ?? "",
    importRewriteCount: modified.length,
    deletesSource: deleted.length > 0,
  };
}

export function formatRestructureAcceptLine(r: RestructureAcceptCopy): string {
  const bits: string[] = [];
  if (r.source && r.destination) {
    bits.push(`Move \`${r.source}\` → \`${r.destination}\``);
  }
  if (r.importRewriteCount > 0) {
    bits.push(
      `rewrite ${r.importRewriteCount} import${r.importRewriteCount === 1 ? "" : "s"}`,
    );
  }
  if (r.deletesSource) bits.push("delete source");
  return bits.join(" · ");
}

export interface CheckCopy {
  title: string;
  summary: string;
  conclusion: "neutral" | "success" | "action_required" | "failure" | null;
  status: "queued" | "in_progress" | "completed";
  /** GitHub Check Run actions — only for ready Correct */
  actions?: CheckAction[];
}

export interface CommentCopy {
  body: string;
}

export function pendingCheckCopy(): CheckCopy {
  return {
    title: "DevRefract",
    summary:
      "Analyzing… Incomplete analysis is never Healthy. This check stays pending until the worker finishes.",
    conclusion: null,
    status: "in_progress",
  };
}

/** Terminal copy when analysis timed out or infra failed — fail closed */
export function timeoutErrorCopy(installState: "installed" | "enforced"): {
  check: CheckCopy;
  comment: CommentCopy;
} {
  return {
    check: {
      title: "DevRefract — Error",
      summary:
        "Analysis timed out or did not complete. Verdict is not Healthy.",
      conclusion: "failure",
      status: "completed",
    },
    comment: {
      body: commentShell(
        [
          "## Verdict: Error",
          "",
          "Analysis did **not** complete in time. DevRefract will **not** mark this pull request Healthy.",
          "",
          "_Timeout honesty: pending never becomes success. Failed apply is never narrated as applied._",
        ].join("\n"),
        installState,
      ),
    },
  };
}

export function buildPublishCopy(input: PublishCopyInput): {
  check: CheckCopy;
  comment: CommentCopy;
} {
  const { state, instances, installState } = input;
  const readyCount = input.readyCorrectionCount ?? 0;
  const bySig = countBySignature(instances);
  const planBlock = formatPlanSection(input.improvementPlan ?? null, instances);
  const securityBlock = formatSecuritySection(instances);
  const receiptBlock = input.receipt
    ? formatAiCodeReceiptSection(input.receipt)
    : "";
  const gateLabel = input.gateEffect
    ? gateEffectToLabel(input.gateEffect)
    : null;
  const gateConclusion = input.gateEffect
    ? gateEffectToCheckConclusion(input.gateEffect, installState)
    : null;

  if (state === "pending") {
    return {
      check: pendingCheckCopy(),
      comment: { body: commentShell("Analyzing this pull request…", installState) },
    };
  }

  if (state === "error") {
    if (input.errorClass === "timeout" || input.errorClass === "TimeoutError") {
      const base = timeoutErrorCopy(installState);
      if (gateLabel && gateConclusion) {
        return {
          check: {
            ...base.check,
            title: `DevRefract — ${gateLabel}`,
            conclusion: gateConclusion,
          },
          comment: base.comment,
        };
      }
      return base;
    }
    const incomplete =
      input.errorClass === "EmptyFileMapError" ||
      input.errorClass === "IncompleteFileMapError";
    return {
      check: {
        title: gateLabel ? `DevRefract — ${gateLabel}` : "DevRefract — Error",
        summary: incomplete
          ? "Could not load repository files for analysis. Verdict is not Healthy."
          : "Analysis did not complete. Verdict is not Healthy.",
        conclusion: gateConclusion ?? "failure",
        status: "completed",
      },
      comment: {
        body: commentShell(
          incomplete
            ? "## Verdict: Error\n\nRepository files could not be loaded (empty or incomplete map). DevRefract will **not** mark this pull request Healthy.\n\n_Incomplete analysis never becomes Healthy._"
            : "## Verdict: Error\n\nAnalysis did not complete. DevRefract will not mark this pull request Healthy.\n\n_Failed apply is never narrated as applied. Incomplete analysis never becomes Healthy._",
          installState,
        ),
      },
    };
  }

  if (state === "healthy") {
    return {
      check: {
        title: gateLabel ? `DevRefract — ${gateLabel}` : "DevRefract — Healthy",
        summary: input.receipt?.summary ?? "No Signature instances on this HEAD.",
        conclusion: gateConclusion ?? "success",
        status: "completed",
      },
      comment: {
        body: commentShell(
          [
            gateLabel ? `## Gate: ${gateLabel}` : "## Verdict: Healthy",
            "",
            "No Signature instances on this HEAD.",
            "",
            receiptBlock,
            securityBlock,
            planBlock,
            "_Quiet on the healthy path._",
          ]
            .filter(Boolean)
            .join("\n"),
          installState,
        ),
      },
    };
  }

  const lines = Object.entries(bySig).map(([id, n]) => {
    const label = SIGNATURE_LABELS[id] ?? id;
    const domain = isSecuritySignature(id) ? " · security" : "";
    return `- **${label}** (\`${id}\`${domain}) — ${n} instance${n === 1 ? "" : "s"}`;
  });

  const titled = instances
    .filter((i) => i.title)
    .slice(0, 8)
    .map((i) => {
      const sev = i.severity ? ` [${i.severity}]` : "";
      const conf =
        typeof i.confidence === "number" ? ` · confidence ${i.confidence}%` : "";
      const link =
        input.receipt?.findings.find((f) => f.instanceId === i.id)?.deepLink ??
        input.receipt?.findings.find((f) => f.title === i.title)?.deepLink;
      const linkBit = link ? ` — [open in Refract](${link})` : "";
      return `- ${i.title}${sev}${conf} — \`${i.filePath}\`${linkBit}`;
    });

  const findingsBlock =
    titled.length > 0
      ? ["", "Top findings:", "", ...titled, ""]
      : [""];

  if (state === "corrections_ready") {
    const enforcedNote =
      installState === "enforced"
        ? "\n\nThis repository has **Enforced** merge checks — merge may be blocked until addressed."
        : "";
    const blockNote =
      gateLabel === "FAIL" && installState === "enforced"
        ? "\n\n**Merge blocked** (Enforced)."
        : gateLabel === "FAIL"
          ? "\n\nFAIL signal — Installed mode does not claim merge protection."
          : "";
    const restructureLine = input.restructureAccept
      ? formatRestructureAcceptLine(input.restructureAccept)
      : "";
    const restructureActions: CheckAction[] = restructureLine
      ? [
          {
            label: "Accept Restructure",
            identifier: "accept_restructure",
            description: "Move, rewrite imports, delete source",
          },
        ]
      : [];

    return {
      check: {
        title: gateLabel
          ? `DevRefract — ${gateLabel}`
          : "DevRefract — Corrections ready",
        summary:
          restructureLine ||
          input.receipt?.summary ||
          `${readyCount} ready Correction${readyCount === 1 ? "" : "s"} available for Accept.`,
        conclusion: gateConclusion ?? "action_required",
        status: "completed",
        actions: [
          ...restructureActions,
          {
            label: "Accept Correction",
            identifier: "accept_correction",
            description: "Apply the ready Correct via bot commit",
          },
          {
            label: "Dismiss",
            identifier: "dismiss",
            description: "Dismiss for this PR (not sticky)",
          },
        ].slice(0, 3),
      },
      comment: {
        body: commentShell(
          [
            gateLabel
              ? `## Gate: ${gateLabel} · Verdict: Corrections ready`
              : "## Verdict: Corrections ready",
            "",
            restructureLine
              ? `A structural move is ready: **${restructureLine}**. Use **Accept Restructure** on the DevRefract check (bot commit + validate + rollback). This is not Healthy until the source delete is committed.`
              : "A deterministic Correct is ready. Use **Accept Correction** on the DevRefract check to apply (bot commit + revalidation).",
            "",
            receiptBlock,
            "Signature instances:",
            "",
            ...lines,
            ...findingsBlock,
            securityBlock,
            planBlock,
            "_Advise-only instances have no Accept CTA. Weak confidence never Blocks by default._",
            enforcedNote,
            blockNote,
          ].join("\n"),
          installState,
        ),
      },
    };
  }

  // needs_judgment / blocked
  const verdictLabel = state === "blocked" ? "Blocked" : "Needs judgment";
  const blockedCopy =
    (state === "blocked" || gateLabel === "FAIL") && installState === "enforced"
      ? "\n\n**Merge blocked** (Enforced)."
      : state === "blocked" || gateLabel === "FAIL"
        ? "\n\nBlocked signal — Installed mode does not claim merge protection."
        : "";

  return {
    check: {
      title: gateLabel
        ? `DevRefract — ${gateLabel}`
        : `DevRefract — ${verdictLabel}`,
      summary:
        input.receipt?.summary ??
        `${instances.length} Signature instance${instances.length === 1 ? "" : "s"} need review.`,
      conclusion:
        gateConclusion ??
        (state === "blocked" ? "failure" : "action_required"),
      status: "completed",
    },
    comment: {
      body: commentShell(
        [
          gateLabel
            ? `## Gate: ${gateLabel} · Verdict: ${verdictLabel}`
            : `## Verdict: ${verdictLabel}`,
          "",
          receiptBlock,
          "Signature instances on this HEAD:",
          "",
          ...lines,
          ...findingsBlock,
          securityBlock,
          planBlock,
          "_No Accept CTA — Act is Advise (or Correct is not ready). Weak confidence does not Block._",
          blockedCopy,
        ].join("\n"),
        installState,
      ),
    },
  };
}

/** Format AI Code Receipt markdown section for the PR summary comment */
export function formatAiCodeReceiptSection(receipt: AiCodeReceipt): string {
  const introduced =
    receipt.introducedDebt.length > 0
      ? receipt.introducedDebt
          .slice(0, 5)
          .map((f) => `- ${f.title} — [\`${f.filePath}\`](${f.deepLink})`)
          .join("\n")
      : "_None_";
  const eliminated =
    receipt.eliminatedDebt.length > 0
      ? receipt.eliminatedDebt
          .slice(0, 5)
          .map((f) => `- ${f.title} — \`${f.filePath}\``)
          .join("\n")
      : "_None_";
  const recs = receipt.recommendations
    .slice(0, 5)
    .map((r) => `- ${r}`)
    .join("\n");
  const modules =
    receipt.affectedModules.length > 0
      ? receipt.affectedModules
          .slice(0, 12)
          .map((m) => `\`${m}\``)
          .join(", ")
      : "_None_";

  return [
    "### AI Code Receipt",
    "",
    receipt.summary,
    "",
    `**Confidence:** ${receipt.confidence}%`,
    "",
    "**Structural changes**",
    "",
    ...receipt.structuralChanges.map((c) => `- ${c}`),
    "",
    "**Introduced debt**",
    "",
    introduced,
    "",
    "**Eliminated debt**",
    "",
    eliminated,
    "",
    "**Integrity delta**",
    "",
    `- After: ${receipt.integrityDelta.after}`,
    receipt.integrityDelta.before
      ? `- Before: ${receipt.integrityDelta.before}`
      : null,
    `- ${receipt.integrityDelta.note}`,
    "",
    "**Affected modules**",
    "",
    modules,
    "",
    "**Recommendations**",
    "",
    recs,
    "",
  ]
    .filter((line) => line !== null)
    .join("\n");
}

function formatSecuritySection(
  instances: PublishCopyInput["instances"],
): string {
  const security = instances.filter((i) => isSecuritySignature(i.signatureId));
  if (security.length === 0) {
    return ["", "### Security", "", "No security concerns detected on this HEAD.", ""].join(
      "\n",
    );
  }
  const lines = security.slice(0, 6).map((i) => {
    const label = SIGNATURE_LABELS[i.signatureId] ?? i.signatureId;
    const conf =
      typeof i.confidence === "number" ? ` · confidence ${i.confidence}%` : "";
    return `- **${label}**${conf} — \`${i.filePath}\` (Advise — manual remediation)`;
  });
  return [
    "",
    "### Security",
    "",
    `${security.length} security integrity concern${security.length === 1 ? "" : "s"} (Advise-first; never auto-rotate secrets).`,
    "",
    ...lines,
    "",
  ].join("\n");
}

function formatPlanSection(
  plan: PublishCopyInput["improvementPlan"],
  instances: PublishCopyInput["instances"],
): string {
  if (!plan || plan.planSteps.length === 0) {
    if (instances.length === 0) return "";
    return [
      "",
      "### Improvement plan",
      "",
      "_No ImprovementPlan steps stored for this analysis._",
      "",
    ].join("\n");
  }

  const domains =
    plan.domains.length > 0
      ? plan.domains.join(", ")
      : "Cross-cutting / unknown domains";
  const steps = [...plan.planSteps]
    .sort((a, b) => a.order - b.order)
    .slice(0, 5)
    .map((s, idx) => {
      const action =
        s.act === "correct" && s.correctionId
          ? "Accept on GitHub when ready"
          : "Manual / judgment";
      const unc =
        s.evidence.uncertainties.length > 0
          ? `\n  - Uncertainty: ${s.evidence.uncertainties[0]}`
          : "";
      return [
        `${idx + 1}. **${s.title}** (risk ${s.risk} · confidence ${s.confidence}% · ${s.act})`,
        `   - ${s.description.slice(0, 220)}`,
        `   - Recommended: ${action}${unc}`,
      ].join("\n");
    });

  const planUnc =
    plan.evidence.uncertainties.length > 0
      ? `\n\n_Plan uncertainties: ${plan.evidence.uncertainties.slice(0, 2).join("; ")}_`
      : "";

  return [
    "",
    "### Improvement plan",
    "",
    plan.summary,
    "",
    `Affects: ${domains} · overall risk **${plan.overallRisk}**`,
    "",
    "Recommended steps (ordered):",
    "",
    ...steps,
    planUnc,
    "",
  ].join("\n");
}

function countBySignature(
  instances: Pick<Instance, "signatureId">[],
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const i of instances) {
    out[i.signatureId] = (out[i.signatureId] ?? 0) + 1;
  }
  return out;
}

function commentShell(body: string, installState: "installed" | "enforced"): string {
  const footer =
    installState === "enforced"
      ? "\n\n---\nDevRefract · **Enforced** check on this repository."
      : "\n\n---\nDevRefract · Installed (analyzes and reports — not claiming merge protection).";

  return `${PR_SUMMARY_MARKER}\n${body}${footer}\n`;
}

/** Marker used to find/update the single summary comment — keep in sync with packages/github */
export const PR_SUMMARY_MARKER = "<!-- devrefract:pr-summary -->";
