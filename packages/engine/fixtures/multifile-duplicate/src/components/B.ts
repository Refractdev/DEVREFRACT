/** Duplicate of calculatePrice — pure, cross-file */
export function calculatePrice(cents: number, currency = "USD"): string {
  return `${currency} ${(cents / 100).toFixed(2)}`;
}
