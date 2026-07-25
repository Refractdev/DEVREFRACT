export {
  generateRestructurePlans,
  getRestructurePlanFromList,
} from "./generateRestructurePlans.js";
export type { GenerateRestructurePlansInput } from "./generateRestructurePlans.js";
export {
  getRestructurePlan,
  clearRestructurePlanRegistry,
  rememberRestructurePlan,
} from "./registry.js";
export {
  materializeRestructurePlan,
  materializeMoveModule,
  applyRestructureWithValidation,
} from "./materialize.js";
export { packageMoveRestructureCorrections, packageBackedRestructureCorrections } from "./packageMoves.js";
