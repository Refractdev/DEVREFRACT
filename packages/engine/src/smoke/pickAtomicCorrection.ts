import { getChangeSet } from "../changeset/index.js";
import type { PackagedCorrection } from "../transforms/types.js";

function createsUiLocalService(c: PackagedCorrection): boolean {
  return (c.files ?? []).some(
    (f) =>
      f.kind === "create" &&
      /\/(pages|components|features)\/.*\/(services|domain)\//.test(f.path),
  );
}

/**
 * One atomic Accept payload: prefer MOVE (deletes), then restructure ChangeSet,
 * then a backed extract that does not plant a local services/ folder under UI.
 * Never a bag of last-write-wins patches.
 */
export function pickReadyAtomicCorrection(
  corrections: PackagedCorrection[],
): PackagedCorrection | undefined {
  const ready = corrections.filter((c) => c.ready);
  const withDelete = ready.find((c) => c.files?.some((f) => f.kind === "delete"));
  if (withDelete) return withDelete;

  const restructure = ready.find((c) => {
    if (!c.changeSetId) return false;
    const cs = getChangeSet(c.changeSetId);
    return Boolean(cs?.kind.startsWith("restructure_"));
  });
  if (restructure) return restructure;

  const shared = ready.find((c) =>
    c.files?.some((f) => f.path.includes("/_shared/")),
  );
  if (shared) return shared;

  const safeMulti = ready.find(
    (c) =>
      Boolean(c.files && c.files.length > 1) && !createsUiLocalService(c),
  );
  if (safeMulti) return safeMulti;

  const singleFile = ready.find(
    (c) =>
      !c.files ||
      c.files.every((f) => f.kind === "modify"),
  );
  if (singleFile) return singleFile;

  return ready.find((c) => !createsUiLocalService(c)) ?? ready[0];
}
