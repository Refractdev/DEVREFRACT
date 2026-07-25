import { parseFileMap } from "./parsing/index.js";
import { buildStructuralModel } from "./structural/index.js";
import { buildCodeGraph } from "./graph/index.js";
import { buildUnderstanding } from "./understanding/index.js";
import { runDetectors } from "./detection/index.js";
import { createInstancesAndCorrections } from "./instances/index.js";
import { generateImprovementPlan } from "./planning/index.js";
import { rememberPlan } from "./planning/registry.js";
import { generateRestructurePlans } from "./restructure/index.js";
import { packageBackedRestructureCorrections } from "./restructure/packageMoves.js";
import { CATALOG_VERSION } from "./signatures/catalog.js";
import { recordAnalyzeHead } from "./perf/counters.js";
import type { AnalyzeHeadInput, AnalyzeHeadResult } from "./types.js";
import { ENGINE_VERSION } from "./version.js";
import {
  generateArchitectureContract,
  parseArchitectureContract,
  validateAgainstContract,
  violationsToDetectorCandidates,
} from "./contract/index.js";
import type { ArchitectureContract, ContractViolation } from "@devrefract/shared";

export { ENGINE_VERSION } from "./version.js";

/**
 * Analyze an in-memory repository HEAD.
 * Pure intelligence — no GitHub, DB, network, or LLM.
 *
 * Pipeline: parse → structural → graph → understanding → contract →
 * detectors → instances/corrections → ImprovementPlan → RestructurePlans
 */
export function analyzeHead(input: AnalyzeHeadInput): AnalyzeHeadResult {
  recordAnalyzeHead(Boolean(input.context.skipSandboxValidation));
  const parsed = parseFileMap(input.files);
  const structural = buildStructuralModel(parsed.files);
  const graph = buildCodeGraph(parsed.files, structural);
  const understanding = buildUnderstanding({
    files: input.files,
    parsedFiles: parsed.files,
    structural,
    codeGraph: graph,
  });

  const proposedContract = generateArchitectureContract({
    understanding,
    graph,
    posture: input.context.posture,
    repositoryId: input.context.repositoryId,
  });

  const parsedContract = parseArchitectureContract(input.files);
  let contractViolations: ContractViolation[] = [...parsedContract.violations];
  if (parsedContract.contract) {
    contractViolations = [
      ...contractViolations,
      ...validateAgainstContract({
        contract: parsedContract.contract,
        graph,
        understanding,
      }),
    ];
  }

  const architectureContract: ArchitectureContract =
    parsedContract.contract ?? proposedContract;

  const candidates = [
    ...runDetectors(parsed.files, structural, graph, understanding),
    ...violationsToDetectorCandidates(contractViolations),
  ];
  const { instances, corrections: baseCorrections } = createInstancesAndCorrections(
    candidates,
    input.context,
    input.files,
  );
  let corrections = baseCorrections;
  let improvementPlan = generateImprovementPlan({
    repositoryId: input.context.repositoryId,
    understanding,
    instances,
    corrections,
    analysisRunId: input.context.analysisRunId,
  });

  const restructurePlans = generateRestructurePlans({
    repositoryId: input.context.repositoryId,
    understanding,
    improvementPlan,
    instances,
    corrections,
    files: input.files,
  });

  if (restructurePlans.length > 0) {
    const byStep = new Map(
      restructurePlans
        .filter((p) => p.planStepId)
        .map((p) => [p.planStepId!, p.id]),
    );
    improvementPlan = {
      ...improvementPlan,
      planSteps: improvementPlan.planSteps.map((s) => {
        const rid = byStep.get(s.id);
        return rid ? { ...s, restructurePlanId: rid } : s;
      }),
    };

    const packaged = packageBackedRestructureCorrections({
      restructurePlans,
      improvementPlan,
      files: input.files,
      understanding,
      context: input.context,
      corrections,
    });
    if (packaged.corrections.length > 0) {
      corrections = [...corrections, ...packaged.corrections];
      improvementPlan = packaged.improvementPlan;
    } else if (packaged.improvementPlan !== improvementPlan) {
      improvementPlan = packaged.improvementPlan;
    }
    rememberPlan(improvementPlan);
  }

  return {
    engineVersion: ENGINE_VERSION,
    catalogVersion: CATALOG_VERSION,
    instances,
    corrections,
    graph,
    understanding,
    improvementPlan,
    restructurePlans,
    architectureContract,
    contractViolations,
  };
}
