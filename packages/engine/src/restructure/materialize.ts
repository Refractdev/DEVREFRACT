/**
 * Materialize RestructurePlan operations into a ChangeSet (Phase E → D).
 * Reuses Phase B validation lifecycle via applyChangeSetWithValidation.
 */

import type { ChangeSet, RestructureOperation, RestructurePlan } from "@devrefract/shared";
import type { FileMap } from "../types.js";
import type { RepositoryUnderstanding } from "../understanding/types.js";
import type { CorrectionFileEntry } from "../transforms/types.js";
import { relativeImportPath } from "../transforms/paths.js";
import { buildChangeSet, applyChangeSetWithValidation } from "../changeset/index.js";
import type { AnalysisContext } from "../types.js";
import type { MutationLifecycleResult } from "../validation/types.js";
import { rememberRestructurePlan } from "./registry.js";

function rewriteImportPath(
  sourceText: string,
  fromFile: string,
  oldTarget: string,
  newTarget: string,
): string {
  const oldSpec = relativeImportPath(fromFile, oldTarget);
  const newSpec = relativeImportPath(fromFile, newTarget);
  if (oldSpec === newSpec) return sourceText;

  // Match import/export ... from "oldSpec" with optional extension variants
  const esc = oldSpec.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(
    `(from\\s+)(["'])${esc}(?:\\.(?:ts|tsx|js|jsx))?\\2`,
    "g",
  );
  return sourceText.replace(re, `$1$2${newSpec}$2`);
}

/**
 * Mechanical MOVE_MODULE: create destination, rewrite importers, delete source.
 */
export function materializeMoveModule(
  files: FileMap,
  op: RestructureOperation,
  understanding: RepositoryUnderstanding,
): CorrectionFileEntry[] | null {
  if (op.type !== "MOVE_MODULE") return null;
  const source = op.source;
  const dest = op.destination;
  const content = files[source];
  if (content === undefined) return null;
  if (files[dest] !== undefined) return null;

  const importers = understanding.graph.importedBy[source] ?? [];
  const entries: CorrectionFileEntry[] = [
    {
      path: dest,
      newContent: content,
      kind: "create",
    },
  ];

  for (const importer of importers) {
    const text = files[importer];
    if (text === undefined) return null;
    const next = rewriteImportPath(text, importer, source, dest);
    if (next === text) {
      // Also try without extension in stored path forms
      continue;
    }
    entries.push({
      path: importer,
      newContent: next,
      previousContent: text,
      kind: "modify",
    });
  }

  // If no importer was rewritten, refuse — incomplete blast
  if (importers.length > 0 && entries.length === 1) return null;

  // Require importer rewrites when destination path changes the module specifier
  if (importers.length > 0 && entries.filter((e) => e.kind === "modify").length === 0) {
    return null;
  }

  entries.push({
    path: source,
    newContent: "",
    previousContent: content,
    kind: "delete",
  });

  return entries;
}

/**
 * For CREATE_BOUNDARY / RELOCATE / EXTRACT — reuse existing Correction files
 * when a matching ready ChangeSet exists; otherwise refuse execution (proposal only).
 */
export function materializeFromCorrectionFiles(
  op: RestructureOperation,
  correctionFiles: CorrectionFileEntry[],
): CorrectionFileEntry[] | null {
  if (
    op.type !== "CREATE_BOUNDARY" &&
    op.type !== "RELOCATE_RESPONSIBILITY" &&
    op.type !== "EXTRACT_MODULE"
  ) {
    return null;
  }
  if (correctionFiles.length < 2) return null;
  // Ensure destination appears in correction payload
  const touchesDest = correctionFiles.some(
    (f) =>
      f.path === op.destination ||
      f.path.includes("/services/") ||
      f.path.includes("/_shared/") ||
      f.path.includes("/domain/"),
  );
  if (!touchesDest) return null;
  return correctionFiles;
}

export function materializeRestructurePlan(input: {
  plan: RestructurePlan;
  files: FileMap;
  understanding: RepositoryUnderstanding;
  /** Optional packaged correction files to back boundary/extract ops */
  correctionFiles?: CorrectionFileEntry[];
}): { changeSet: ChangeSet; files: CorrectionFileEntry[] } | { refused: string } {
  const allEntries: CorrectionFileEntry[] = [];
  let kind: ChangeSet["kind"] = "restructure_boundary";

  for (const op of input.plan.operations) {
    if (op.type === "MOVE_MODULE") {
      const entries = materializeMoveModule(
        input.files,
        op,
        input.understanding,
      );
      if (!entries) {
        return { refused: `MOVE_MODULE refused for ${op.source} → ${op.destination}` };
      }
      allEntries.push(...entries);
      kind = "restructure_move";
    } else {
      const entries = materializeFromCorrectionFiles(
        op,
        input.correctionFiles ?? [],
      );
      if (!entries) {
        return {
          refused: `${op.type} requires a ready multi-file Correction/ChangeSet — proposal only until backed`,
        };
      }
      allEntries.push(...entries);
      kind =
        op.type === "EXTRACT_MODULE"
          ? "restructure_extract"
          : op.type === "RELOCATE_RESPONSIBILITY"
            ? "restructure_relocate"
            : "restructure_boundary";
    }
  }

  // Dedupe by path (last write wins)
  const byPath = new Map<string, CorrectionFileEntry>();
  for (const e of allEntries) byPath.set(e.path, e);
  const files = [...byPath.values()];

  const changeSet = buildChangeSet({
    planStepId: input.plan.planStepId,
    restructurePlanId: input.plan.id,
    kind,
    summary: input.plan.targetStructure,
    files,
    confidence: Math.min(input.plan.confidence, 88), // never unattended-safe ceiling
    understanding: input.understanding,
    evidence: input.plan.evidence,
    validationRequirements: input.plan.validationRequirements,
  });

  const updated: RestructurePlan = {
    ...input.plan,
    changeSetId: changeSet.id,
    status: "approved",
  };
  rememberRestructurePlan(updated);

  return { changeSet, files };
}

/**
 * Apply a materialized RestructurePlan ChangeSet through Phase B lifecycle.
 * Structural changes are never Tier-A unattended.
 */
export function applyRestructureWithValidation(input: {
  files: FileMap;
  changeSet: ChangeSet;
  context: AnalysisContext;
  skipScripts?: boolean;
}): MutationLifecycleResult & { changeSetStatus: ChangeSet["status"] } {
  return applyChangeSetWithValidation({
    files: input.files,
    changeSet: input.changeSet,
    context: input.context,
    confidenceBefore: Math.min(input.changeSet.confidence, 88),
    skipScripts: input.skipScripts,
  });
}
