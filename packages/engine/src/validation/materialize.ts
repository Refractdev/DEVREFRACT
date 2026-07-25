import { mkdirSync, writeFileSync, rmSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";
import { createHash, randomBytes } from "node:crypto";
import type { FileMap } from "../types.js";

/**
 * Materialize a FileMap into an isolated workspace directory.
 * Engine-owned isolation — not git checkout.
 */
export function materializeFileMap(
  files: FileMap,
  options: { root?: string; prefix?: string } = {},
): string {
  const id = randomBytes(8).toString("hex");
  const root =
    options.root ??
    join(tmpdir(), options.prefix ?? "refract-validate", id);
  mkdirSync(root, { recursive: true });

  for (const [rel, content] of Object.entries(files)) {
    const full = join(root, rel);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, content, "utf8");
  }
  return root;
}

export function removeWorkspace(path: string): void {
  try {
    if (existsSync(path)) {
      rmSync(path, { recursive: true, force: true });
    }
  } catch {
    // best-effort cleanup
  }
}

export function fingerprintDependencyManifest(files: FileMap): string | undefined {
  const pkg =
    files["package.json"] ??
    Object.entries(files).find(([p]) => p.endsWith("/package.json"))?.[1];
  if (!pkg) return undefined;
  return createHash("sha256").update(pkg).digest("hex").slice(0, 16);
}
