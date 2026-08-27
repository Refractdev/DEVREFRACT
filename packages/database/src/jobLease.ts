/** How long a worker may hold a leased job before it is treated as crashed. */
export const DEFAULT_JOB_LEASE_MS = 180_000;

export function jobLeaseMs(): number {
  const n = Number(process.env.JOB_LEASE_MS ?? DEFAULT_JOB_LEASE_MS);
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_JOB_LEASE_MS;
}
