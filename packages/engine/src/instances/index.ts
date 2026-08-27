import { createHash } from "node:crypto";
import type { Act, Instance } from "@devrefract/shared";
import type { AnalysisContext, DetectorCandidate, FileMap } from "../types.js";
import {
  DETECTOR_TO_SIGNATURE,
  descendAct,
  getSignature,
} from "../signatures/catalog.js";
import { runSignatureTransform } from "../transforms/index.js";
import { gradeCorrectionEvidence } from "../validation/evidence.js";
import {
  applySandboxConfidenceBoost,
  runSandboxValidation,
} from "../validation/sandbox.js";
import type { PackagedCorrection } from "../transforms/types.js";
import { presentFinding } from "../findings/present.js";
import {
  assessCorrectionTrust,
  tierAllowsReadyCorrect,
} from "../trust/assess.js";
import { changeSetFromMultiTransform } from "../changeset/index.js";

function fingerprintOf(
  signatureId: string,
  filePath: string,
  startLine: number,
  endLine: number,
  localKey: string,
): string {
  const raw = `${signatureId}|${filePath}|${startLine}|${endLine}|${localKey}`;
  return createHash("sha256").update(raw).digest("hex").slice(0, 32);
}

/**
 * Create Instances + scarce Corrections.
 * Pipeline: Detect → transform → Evidence → sandbox validate → trust tier → Deliver.
 */
export function createInstancesAndCorrections(
  candidates: DetectorCandidate[],
  context: AnalysisContext,
  files: FileMap,
): { instances: Instance[]; corrections: PackagedCorrection[] } {
  const byFp = new Map<string, Instance>();
  const corrections: PackagedCorrection[] = [];
  const readyPaths = new Set<string>();
  const commitSha = context.commitSha ?? "unknown";
  const skipSandbox = Boolean(context.skipSandboxValidation);

  // Pre-count Signatures per file for sandbox beforeSnapshot
  const beforeCounts = new Map<string, number>();
  for (const c of candidates) {
    const sig = DETECTOR_TO_SIGNATURE[c.detectorId];
    if (!sig) continue;
    const key = `${sig}|${c.filePath}`;
    beforeCounts.set(key, (beforeCounts.get(key) ?? 0) + 1);
  }

  for (const c of candidates) {
    const signatureId = DETECTOR_TO_SIGNATURE[c.detectorId];
    if (!signatureId) continue;
    const sig = getSignature(signatureId);
    if (!sig) continue;

    const fingerprint = fingerprintOf(
      signatureId,
      c.filePath,
      c.startLine,
      c.endLine,
      c.localKey,
    );
    if (byFp.has(fingerprint)) continue;

    const instanceId = `inst_${fingerprint}`;
    let correctionReady = false;
    let trust = assessCorrectionTrust({
      signatureId,
      candidateDetails: c.details,
      transformSucceeded: false,
      typecheckOk: true,
    });

    if (sig.defaultAct === "correct") {
      const transformed = runSignatureTransform(signatureId, files, c);
      if (transformed) {
        const correctionId = `corr_${fingerprint}`;
        const fileUpdates: Record<string, string> = {};
        if (transformed.files) {
          for (const f of transformed.files) {
            if (f.path !== c.filePath) {
              fileUpdates[f.path] = f.newContent;
            }
          }
        }
        const { evidence, ready: typeReady } = gradeCorrectionEvidence(
          files,
          c.filePath,
          transformed.newContent,
          correctionId,
          context.analysisRunId,
          {
            proposedDeps: c.details?.missingDeps,
            startLine: c.startLine,
            fileUpdates:
              Object.keys(fileUpdates).length > 0 ? fileUpdates : undefined,
          },
        );

        trust = assessCorrectionTrust({
          signatureId,
          candidateDetails: c.details,
          transformSucceeded: true,
          typecheckOk: typeReady,
        });

        const confidenceBefore = trust.confidence;
        const tierBefore = trust.tier;

        let confidenceAfter = confidenceBefore;
        let validationNotes: string[] = [];
        let typecheckOk = typeReady;
        let signatureImproved = false;
        let provenImprovement = false;
        let exportsPreserved = true;

        // Sandbox after-analyze only: beforeSignatureCount comes from this pass's
        // candidate counts (no second full HEAD analyze per transform).
        if (!skipSandbox && typeReady) {
          const sandbox = runSandboxValidation({
            files,
            filePath: c.filePath,
            newContent: transformed.newContent,
            signatureId,
            context,
            beforeSignatureCount:
              beforeCounts.get(`${signatureId}|${c.filePath}`) ?? 1,
            candidate: {
              startLine: c.startLine,
              endLine: c.endLine,
              localKey: c.localKey,
              details: c.details,
            },
            fileUpdates:
              Object.keys(fileUpdates).length > 0 ? fileUpdates : undefined,
          });
          typecheckOk = sandbox.typecheckOk;
          signatureImproved = sandbox.signatureImproved;
          provenImprovement = sandbox.provenImprovement;
          exportsPreserved = sandbox.exportsPreserved;
          validationNotes = sandbox.notes;
          confidenceAfter = applySandboxConfidenceBoost(
            confidenceBefore,
            sandbox,
          );

          evidence.push({
            id: `ev_${createHash("sha256").update(`${correctionId}|sandbox`).digest("hex").slice(0, 16)}`,
            correctionId,
            analysisRunId: context.analysisRunId,
            claimKey: "sandbox",
            grade:
              sandbox.typecheckOk && sandbox.provenImprovement
                ? "qualified"
                : "contradicted",
            note: sandbox.notes.join("; "),
          });

          trust = assessCorrectionTrust({
            signatureId,
            candidateDetails: c.details,
            transformSucceeded: true,
            typecheckOk: sandbox.typecheckOk,
            sandboxBoostedConfidence: confidenceAfter,
          });
        }

        evidence.push({
          id: `ev_${createHash("sha256").update(`${correctionId}|trust`).digest("hex").slice(0, 16)}`,
          correctionId,
          analysisRunId: context.analysisRunId,
          claimKey: "trust_tier",
          grade: trust.tier === "C" ? "contradicted" : "qualified",
          note: `Tier ${tierBefore}→${trust.tier} · confidence ${confidenceBefore}%→${trust.confidence}% · ${trust.whySafe}`,
          factors: trust.factors,
        });

        const ready =
          typeReady &&
          typecheckOk &&
          tierAllowsReadyCorrect(trust.tier) &&
          trust.confidence >= 80 &&
          (skipSandbox || provenImprovement);

        if (ready) {
          if (readyPaths.has(c.filePath)) {
            correctionReady = false;
          } else {
            readyPaths.add(c.filePath);
            correctionReady = true;
          }
        }

        if (correctionReady) {
          const src = files[c.filePath] ?? "";
          const lines = src.split(/\r?\n/);
          const originalSnippet = lines
            .slice(Math.max(0, c.startLine - 1), c.endLine)
            .join("\n")
            .slice(0, 500);

          const fileEntries =
            transformed.files ??
            ([
              {
                path: c.filePath,
                newContent: transformed.newContent,
                previousContent: files[c.filePath] ?? "",
                kind: "modify" as const,
              },
            ]);

          let changeSetId: string | undefined;
          if (transformed.files && transformed.files.length > 1) {
            const cs = changeSetFromMultiTransform({
              transform: {
                kind: transformed.multiFileKind ?? "multi_file_correct",
                primaryPath: c.filePath,
                newContent: transformed.newContent,
                patchUnified: transformed.patchUnified,
                files: transformed.files,
                summary:
                  transformed.summary ??
                  `Multi-file Correct for ${signatureId}`,
              },
              correctionId,
              confidence: trust.confidence,
            });
            changeSetId = cs.id;
          }

          corrections.push({
            id: correctionId,
            instanceId,
            analysisRunId: context.analysisRunId,
            pullRequestId: context.pullRequestId,
            ready: true,
            lifecycle: "available",
            patchUnified: transformed.patchUnified,
            newFileContent: transformed.newContent,
            previousFileContent: files[c.filePath] ?? "",
            filePath: c.filePath,
            files: fileEntries,
            changeSetId,
            commitSha,
            evidence,
            trustTier: trust.tier,
            confidence: trust.confidence,
            riskFactors: trust.riskFactors,
            whySafe: trust.whySafe,
            originalSnippet,
            audit: {
              signatureId,
              confidenceBefore,
              confidenceAfter: trust.confidence,
              tierBefore,
              tierAfter: trust.tier,
              validationNotes,
              typecheckOk,
              signatureImproved: skipSandbox ? true : provenImprovement || signatureImproved,
              exportsPreserved,
              testsExecuted: false,
              multiFile: Boolean(transformed.files && transformed.files.length > 1),
            },
          });
        }
      } else {
        trust = assessCorrectionTrust({
          signatureId,
          candidateDetails: c.details,
          transformSucceeded: false,
          typecheckOk: true,
        });
      }
    }

    const findingFactors = [...trust.factors];
    if (c.details?.missingTimeout) {
      findingFactors.push({
        kind: "positive",
        source: "ast",
        summary: `Lifecycle ${c.details.missingTimeout.lifecycle} fetch without AbortSignal`,
      });
    }
    if (c.details?.security) {
      findingFactors.push({
        kind: "positive",
        source: "ast",
        summary: c.details.security.evidenceSummary,
      });
      for (const note of c.details.security.contextNotes.slice(0, 3)) {
        findingFactors.push({
          kind: note.toLowerCase().includes("unknown")
            ? "uncertainty"
            : "positive",
          source: "static",
          summary: note,
        });
      }
    }

    const act: Act = descendAct(sig.defaultAct, correctionReady);
    const securityBoost = c.details?.security?.confidenceAdjust ?? 0;
    const presentation = presentFinding({
      signatureId,
      act,
      correctionReady,
      filePath: c.filePath,
      startLine: c.startLine,
      endLine: c.endLine,
      source: files[c.filePath],
      confidenceBoost: (correctionReady ? 2 : 0) + securityBoost,
    });

    const confidence =
      sig.defaultAct === "correct" || findingFactors.length > 0
        ? Math.max(
            0,
            Math.min(
              99,
              Math.max(presentation.confidence, Math.min(99, trust.confidence)),
            ),
          )
        : presentation.confidence;

    byFp.set(fingerprint, {
      id: instanceId,
      signatureId,
      analysisRunId: context.analysisRunId,
      repositoryId: context.repositoryId,
      pullRequestId: context.pullRequestId,
      act,
      filePath: c.filePath,
      startLine: c.startLine,
      endLine: c.endLine,
      status: "open",
      fingerprint,
      title: presentation.title,
      severity: presentation.severity,
      confidence,
      category: presentation.category,
      snippet: presentation.snippet,
      whyProblem: presentation.whyProblem,
      whyActionSafe: correctionReady
        ? trust.whySafe
        : presentation.whyActionSafe,
      trustTier: trust.tier,
      evidenceFactors: findingFactors,
      uncertaintyFactors: trust.riskFactors,
    });
  }

  const instances = [...byFp.values()].sort((a, b) =>
    a.fingerprint.localeCompare(b.fingerprint),
  );
  corrections.sort((a, b) => a.id.localeCompare(b.id));
  return { instances, corrections };
}
