/**
 * In-process RestructurePlan registry.
 */

import type { RestructurePlan } from "@devrefract/shared";

const plans = new Map<string, RestructurePlan>();

export function rememberRestructurePlan(plan: RestructurePlan): void {
  plans.set(plan.id, plan);
}

export function getRestructurePlan(id: string): RestructurePlan | undefined {
  return plans.get(id);
}

export function clearRestructurePlanRegistry(): void {
  plans.clear();
}
