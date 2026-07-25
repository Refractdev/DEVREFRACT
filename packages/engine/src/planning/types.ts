/**
 * Planning Layer types (Phase C).
 * Ontology lives in @devrefract/shared; engine adds generation input/output helpers.
 */

import type { ImprovementPlan, Instance } from "@devrefract/shared";
import type { PackagedCorrection } from "../transforms/types.js";
import type { RepositoryUnderstanding } from "../understanding/types.js";

export type {
  ImprovementPlan,
  PlanStep,
  PlanEvidence,
  ImprovementPlanStatus,
  PlanRisk,
} from "@devrefract/shared";

export interface GenerateImprovementPlanInput {
  repositoryId: string;
  understanding: RepositoryUnderstanding;
  instances: Instance[];
  corrections: PackagedCorrection[];
  /** Fixed timestamp for deterministic tests; defaults to now */
  createdAt?: string;
  /** Optional analysis run binding for evidence notes */
  analysisRunId?: string;
}

export interface GenerateImprovementPlanResult {
  plan: ImprovementPlan;
}
