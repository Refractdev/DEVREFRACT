/** Shared pricing — also duplicated inline patterns elsewhere for detectors */
export function formatPrice(n: number): string {
  return `$${n.toFixed(2)}`;
}

export function calcDiscount(amount: number, rate: number): number {
  return amount * (1 - rate);
}

/** Near-duplicate of calcDiscount for duplicate_logic Signature */
export function applyPromo(amount: number, rate: number): number {
  return amount * (1 - rate);
}
