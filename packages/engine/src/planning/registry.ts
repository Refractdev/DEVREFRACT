/**
 * In-process ImprovementPlan registry for getImprovementPlan().
 * Analysis attaches the plan to AnalyzeHeadResult; this enables lookup by id.
 */

import type { ImprovementPlan } from "@devrefract/shared";

const plans = new Map<string, ImprovementPlan>();

export function rememberPlan(plan: ImprovementPlan): void {
  plans.set(plan.id, plan);
}

/** Lookup a previously generated ImprovementPlan by id. */
export function getImprovementPlan(planId: string): ImprovementPlan | undefined {
  return plans.get(planId);
}

/** Test helper — clear registry between suites. */
export function clearImprovementPlanRegistry(): void {
  plans.clear();
}
