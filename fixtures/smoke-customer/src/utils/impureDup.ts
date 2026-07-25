/**
 * R01 — impure duplicate: should DETECT but NOT Correct (side effects).
 */
export function logAndFormat(cents: number): string {
  console.log("formatting", cents);
  const dollars = (cents / 100).toFixed(2);
  return `$${dollars}`;
}

export function logAndFormatCopy(cents: number): string {
  console.log("formatting", cents);
  const dollars = (cents / 100).toFixed(2);
  return `$${dollars}`;
}
