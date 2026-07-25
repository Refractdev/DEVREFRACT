import type {
  CorrectionLifecycle,
  EvidenceClaim,
  EvidenceGrade,
} from "@devrefract/shared";

/** One file in a multi-file Correct / ChangeSet payload */
export interface CorrectionFileEntry {
  path: string;
  newContent: string;
  previousContent?: string;
  kind: "create" | "modify" | "delete";
}

/** Engine-local packaged Correction with apply payload */
export interface PackagedCorrection {
  id: string;
  instanceId: string;
  analysisRunId: string;
  pullRequestId: string;
  ready: boolean;
  lifecycle: CorrectionLifecycle;
  patchUnified: string;
  /** Full replacement content for the primary target file after Correct */
  newFileContent: string;
  /** Recoverable pre-Correct content (mutation snapshot / rollback) */
  previousFileContent: string;
  filePath: string;
  /**
   * Phase D — all files in the coordinated change (length ≥ 1).
   * When omitted, treat as single-file via filePath/newFileContent.
   */
  files?: CorrectionFileEntry[];
  /** Phase D ChangeSet id when this Correction is multi-file */
  changeSetId?: string;
  commitSha: string;
  evidence: EvidenceClaim[];
  /** Trust */
  trustTier?: "A" | "B" | "C";
  confidence?: number;
  riskFactors?: string[];
  whySafe?: string;
  originalSnippet?: string;
  /** Production trust layer audit */
  audit?: {
    signatureId: string;
    confidenceBefore: number;
    confidenceAfter: number;
    tierBefore: "A" | "B" | "C";
    tierAfter: "A" | "B" | "C";
    validationNotes: string[];
    typecheckOk: boolean;
    signatureImproved: boolean;
    exportsPreserved: boolean;
    testsExecuted: boolean;
    multiFile?: boolean;
  };
}

/** Multi-file transform output (Phase D) */
export interface MultiFileTransformResult {
  kind: "extract_shared_utility" | "extract_service_boundary" | "multi_file_correct";
  primaryPath: string;
  newContent: string;
  patchUnified: string;
  files: CorrectionFileEntry[];
  summary: string;
}

export function weakestGrade(grades: EvidenceGrade[]): EvidenceGrade {
  const order: EvidenceGrade[] = [
    "contradicted",
    "unknown",
    "qualified",
    "proven",
  ];
  for (const g of order) {
    if (grades.includes(g)) return g;
  }
  return "unknown";
}

/** Normalize PackagedCorrection to file entries for apply/rollback */
export function correctionFileEntries(
  correction: PackagedCorrection,
): CorrectionFileEntry[] {
  if (correction.files && correction.files.length > 0) {
    return correction.files;
  }
  return [
    {
      path: correction.filePath,
      newContent: correction.newFileContent,
      previousContent: correction.previousFileContent,
      kind: "modify",
    },
  ];
}
