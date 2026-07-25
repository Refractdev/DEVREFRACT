/**
 * Path helpers for multi-file Correct (deterministic shared module placement).
 */

import type { FileMap } from "../types.js";

/** Longest common directory prefix of two POSIX paths (no trailing slash). */
export function commonDirPrefix(a: string, b: string): string {
  const pa = a.replace(/\\/g, "/").split("/");
  const pb = b.replace(/\\/g, "/").split("/");
  const out: string[] = [];
  const n = Math.min(pa.length - 1, pb.length - 1); // drop filename
  for (let i = 0; i < n; i++) {
    if (pa[i] !== pb[i]) break;
    out.push(pa[i]!);
  }
  return out.join("/");
}

/** Relative import specifier from `fromFile` to `toFile` (no extension). */
export function relativeImportPath(fromFile: string, toFile: string): string {
  const fromParts = fromFile.replace(/\\/g, "/").split("/");
  const toParts = toFile.replace(/\\/g, "/").split("/");
  fromParts.pop();
  const toName = toParts.pop()!.replace(/\.(tsx?|jsx?)$/, "");
  let i = 0;
  while (
    i < fromParts.length &&
    i < toParts.length &&
    fromParts[i] === toParts[i]
  ) {
    i++;
  }
  const ups = fromParts.length - i;
  const down = [...toParts.slice(i), toName];
  const rel =
    (ups === 0 ? "./" : "../".repeat(ups)) + down.join("/");
  return rel.startsWith(".") ? rel : `./${rel}`;
}

/** Deterministic shared utility path for cross-file duplicate extract. */
export function sharedUtilityPath(
  fileA: string,
  fileB: string,
  exportName: string,
): string {
  const common = commonDirPrefix(fileA, fileB);
  const safe = exportName.replace(/[^A-Za-z0-9_]/g, "_");
  if (common) return `${common}/_shared/${safe}.ts`;
  return `src/_shared/${safe}.ts`;
}

/**
 * Prefer `preferred`; if occupied, append _2, _3… before the extension.
 * Widens packaging success when AI repos already have the default path.
 */
export function uniqueUnusedPath(files: FileMap, preferred: string): string {
  if (files[preferred] === undefined) return preferred;
  const m = preferred.match(/^(.*?)(\.[^./]+)?$/);
  const base = m?.[1] ?? preferred;
  const ext = m?.[2] ?? "";
  for (let n = 2; n < 50; n++) {
    const candidate = `${base}_${n}${ext}`;
    if (files[candidate] === undefined) return candidate;
  }
  return `${base}_${Date.now()}${ext}`;
}
