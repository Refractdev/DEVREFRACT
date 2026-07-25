/** Minimal unified diff for Correct patches. */
export function unifiedDiff(
  filePath: string,
  before: string,
  after: string,
): string {
  const a = before.split("\n");
  const b = after.split("\n");
  const lines = [`--- a/${filePath}`, `+++ b/${filePath}`, `@@`];
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  let aEnd = a.length - 1;
  let bEnd = b.length - 1;
  while (aEnd >= i && bEnd >= i && a[aEnd] === b[bEnd]) {
    aEnd--;
    bEnd--;
  }
  for (let j = i; j <= aEnd; j++) lines.push(`-${a[j] ?? ""}`);
  for (let j = i; j <= bEnd; j++) lines.push(`+${b[j] ?? ""}`);
  return lines.join("\n") + "\n";
}
