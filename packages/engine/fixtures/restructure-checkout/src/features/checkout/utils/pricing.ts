/** Pure pricing utility — candidate for MOVE_MODULE */
export function formatMoney(cents: number, currency = "USD"): string {
  return `${currency} ${(cents / 100).toFixed(2)}`;
}

export function calcTotal(cents: number, taxRate: number): number {
  return Math.round(cents * (1 + taxRate));
}
