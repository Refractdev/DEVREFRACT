#!/usr/bin/env node
/**
 * Phase 6 smoke — local API readiness (no GitHub secrets required).
 * Usage: pnpm smoke  (API must be running)
 *
 * With DEMO unset and empty store: repos=[] and overview cold.
 * After `pnpm seed:local`, overview is warm and repos non-empty.
 */

const port = process.env.PORT ?? "3001";
const base = process.env.SMOKE_BASE ?? `http://127.0.0.1:${port}`;

async function main() {
  const health = await fetch(`${base}/health`);
  if (!health.ok) {
    throw new Error(`GET /health → ${health.status}`);
  }
  const healthBody = await health.json();
  if (!healthBody.ok) {
    throw new Error("/health body not ok");
  }

  const overview = await fetch(`${base}/v1/memory/overview`);
  if (!overview.ok) {
    throw new Error(`GET /v1/memory/overview → ${overview.status}`);
  }
  const ov = await overview.json();
  if (typeof ov.coldStart !== "boolean" || typeof ov.coldStartN !== "number") {
    throw new Error("overview missing coldStart fields");
  }
  if (ov.coldStart && (ov.avoided !== 0 || ov.shipped !== 0)) {
    throw new Error("cold start must not expose Avoided/Shipped counts");
  }

  const reposRes = await fetch(`${base}/v1/memory/repositories`);
  if (!reposRes.ok) {
    throw new Error(`GET /v1/memory/repositories → ${reposRes.status}`);
  }
  const reposBody = await reposRes.json();
  const repos = reposBody.repositories ?? reposBody;
  if (!Array.isArray(repos)) {
    throw new Error("repositories response is not an array");
  }

  // When DEMO unset, never invent acme fixtures
  const demo = process.env.DEVREFRACT_MEMORY_DEMO;
  if (!demo) {
    const fake = repos.some(
      (r) => r.id === "repo_demo_1" || r.ownerLogin === "acme",
    );
    if (fake && ov.outcomeCount === 0) {
      throw new Error(
        "DEMO unset but fixture repos returned with empty outcomes",
      );
    }
    if (ov.coldStart && repos.length === 0) {
      // honest empty — ok
    }
    if (!ov.coldStart && repos.length === 0 && ov.outcomeCount > 0) {
      // outcomes without repos can happen if seeded oddly — warn only via log
    }
  }

  if (!ov.coldStart && ov.outcomeCount < ov.coldStartN) {
    throw new Error("warm overview claims non-cold with too few outcomes");
  }

  console.log(
    JSON.stringify({
      ok: true,
      smoke: "phase6",
      healthPhase: healthBody.phase,
      coldStart: ov.coldStart,
      coldStartN: ov.coldStartN,
      outcomeCount: ov.outcomeCount,
      repoCount: repos.length,
      demo: demo ?? null,
    }),
  );
}

main().catch((err) => {
  console.error(
    JSON.stringify({
      ok: false,
      error: err instanceof Error ? err.message : String(err),
      hint: "Start API first: pnpm dev:api (DEMO unset for store-backed reads)",
    }),
  );
  process.exit(1);
});
