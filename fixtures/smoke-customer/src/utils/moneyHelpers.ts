/**
 * P06 duplicate_logic — copy-pasted currency formatting under a different name.
 * Body intentionally identical to formatMoney (including param names) for hash match.
 */
export function formatCurrencyDisplay(cents: number, currency = "USD"): string {
  const dollars = (cents / 100).toFixed(2);
  if (currency === "USD") return `$${dollars}`;
  return `${dollars} ${currency}`;
}

export function moneyLabel(cents: number): string {
  return `Amount: ${formatCurrencyDisplay(cents)}`;
}
