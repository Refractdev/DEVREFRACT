/** P06 duplicate_logic — same-module duplicates for Correct plant */
export function formatMoney(cents: number, currency = "USD"): string {
  const dollars = (cents / 100).toFixed(2);
  if (currency === "USD") return `$${dollars}`;
  return `${dollars} ${currency}`;
}

/** Identical body — trust-expansion Correct should forward to formatMoney */
export function formatMoneyAlias(cents: number, currency = "USD"): string {
  const dollars = (cents / 100).toFixed(2);
  if (currency === "USD") return `$${dollars}`;
  return `${dollars} ${currency}`;
}

export function formatMoneyVerbose(cents: number): string {
  return `Amount: ${formatMoney(cents)}`;
}
