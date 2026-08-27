#!/usr/bin/env node
/**
 * Go-live smoke: tenant isolation, production fail-closed, job lease reaper,
 * live API honesty, engine product promise.
 *
 * Writes docs/qa/SMOKE_TEST_REPORT_GO_LIVE.md
 *
 * Usage: node scripts/smoke-go-live.mjs
 */

import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const startedAt = new Date();
const port = process.env.PORT ?? "3001";
const base = process.env.SMOKE_BASE ?? `http://127.0.0.1:${port}`;

/** @typedef {{ id: string; title: string; ok: boolean; detail: string; ms: number }} Check */

/** @type {Check[]} */
const checks = [];

function run(command, args, opts = {}) {
  const t0 = Date.now();
  return new Promise((resolve) => {
    const child = spawn(command, args, {
      cwd: root,
      env: { ...process.env, NODE_ENV: process.env.NODE_ENV ?? "test" },
      stdio: ["ignore", "pipe", "pipe"],
      ...opts,
    });
    let out = "";
    let err = "";
    child.stdout?.on("data", (d) => {
      out += d.toString();
    });
    child.stderr?.on("data", (d) => {
      err += d.toString();
    });
    child.on("close", (code) => {
      resolve({
        code: code ?? 1,
        out,
        err,
        ms: Date.now() - t0,
      });
    });
  });
}

function record(id, title, ok, detail, ms) {
  checks.push({ id, title, ok, detail, ms });
  const mark = ok ? "pass" : "FAIL";
  console.log(`[${mark}] ${title}${detail ? ` — ${detail}` : ""} (${ms}ms)`);
}

async function vitestCheck(id, title, filter, files) {
  const result = await run("pnpm", [
    "--filter",
    filter,
    "exec",
    "vitest",
    "run",
    ...files,
  ]);
  const tail = (result.out + result.err).trim().split("\n").slice(-8).join(" | ");
  record(
    id,
    title,
    result.code === 0,
    result.code === 0 ? "vitest exit 0" : tail.slice(0, 400),
    result.ms,
  );
}

async function httpJson(path, init = {}) {
  const t0 = Date.now();
  try {
    const res = await fetch(`${base}${path}`, init);
    const text = await res.text();
    let body = null;
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
    return { ok: res.ok, status: res.status, body, ms: Date.now() - t0 };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      body: err instanceof Error ? err.message : String(err),
      ms: Date.now() - t0,
    };
  }
}

async function main() {
  await vitestCheck(
    "tenant_store",
    "Store: first claimer owns installation; second is denied",
    "@devrefract/database",
    ["src/tenant.test.ts"],
  );

  await vitestCheck(
    "lease_reaper",
    "Store: expired leased jobs return to pending",
    "@devrefract/database",
    ["src/retry.test.ts"],
  );

  await vitestCheck(
    "prod_store",
    "Runtime: production refuses memory store / missing Supabase",
    "@devrefract/database",
    ["src/productionRuntime.test.ts"],
  );

  await vitestCheck(
    "tenant_api",
    "API: user B cannot see or steal user A repos",
    "@devrefract/api",
    ["src/memory/tenantIsolation.test.ts"],
  );

  await vitestCheck(
    "install_state",
    "API: GitHub install state HMAC round-trips",
    "@devrefract/api",
    ["src/install/state.test.ts"],
  );

  await vitestCheck(
    "prod_api",
    "Runtime: production refuses recording mode and AUTH=off",
    "@devrefract/api",
    ["src/runtime/production.test.ts"],
  );

  const product = await run("pnpm", [
    "--filter",
    "@devrefract/engine",
    "exec",
    "vitest",
    "run",
    "src/smoke/runProductSmoke.test.ts",
  ]);
  record(
    "engine_product",
    "Engine product smoke (Acme Checkout plants + Accept/validate/rollback)",
    product.code === 0,
    product.code === 0
      ? "product promise green"
      : (product.out + product.err).trim().split("\n").slice(-12).join(" | ").slice(0, 600),
    product.ms,
  );

  const health = await httpJson("/health");
  record(
    "http_health",
    `Live API GET /health (${base})`,
    health.status === 200 && health.body?.ok === true,
    health.status === 200
      ? `phase=${health.body?.phase ?? "?"}`
      : `status=${health.status} ${typeof health.body === "string" ? health.body : JSON.stringify(health.body)}`,
    health.ms,
  );

  const overview = await httpJson("/v1/memory/overview");
  record(
    "http_overview_unauth",
    "Live API GET /v1/memory/overview without bearer",
    overview.status === 401,
    `status=${overview.status} (401 expected when Supabase Auth is configured)`,
    overview.ms,
  );

  const installs = await httpJson("/v1/github/installations");
  record(
    "http_installs_unauth",
    "Live API GET /v1/github/installations without bearer",
    installs.status === 401,
    `status=${installs.status} (must not list all GitHub App installs)`,
    installs.ms,
  );

  const webhook = await httpJson("/webhooks/github", { method: "POST" });
  record(
    "http_webhook_guard",
    "Live API POST /webhooks/github without delivery id",
    webhook.status === 400,
    `status=${webhook.status}`,
    webhook.ms,
  );

  const failed = checks.filter((c) => !c.ok);
  const passed = checks.filter((c) => c.ok);
  const elapsedMs = Date.now() - startedAt.getTime();
  const verdict = failed.length === 0 ? "PASS" : "FAIL";

  const lines = [
    "# Smoke Test Report — Go-live (tenant + fail-closed + lease reaper)",
    "",
    `> **Date:** ${startedAt.toISOString()}`,
    `> **Engine:** 0.16.0`,
    `> **API:** ${base}`,
    `> **Duration:** ${(elapsedMs / 1000).toFixed(1)}s`,
    `> **Verdict:** **${verdict}** (${passed.length}/${checks.length} checks)`,
    "",
    "## What this smoke proves",
    "",
    "1. A second account cannot list, read, or claim another account's GitHub installation.",
    "2. Production process refuses memory store, demo fixtures, GitHub recording, and AUTH=off.",
    "3. A crashed worker lease returns to pending so Checks do not stay pending forever.",
    "4. Live API `/v1` is locked without a session; webhooks still require a delivery id.",
    "5. Engine product promise (detect → plan → Correct → validate/rollback) is still green.",
    "",
    "## Results",
    "",
    "| Check | Result | Detail | Time |",
    "|-------|--------|--------|------|",
    ...checks.map((c) => {
      const detail = c.detail.replace(/\|/g, "\\|").slice(0, 180);
      return `| ${c.title} | ${c.ok ? "**pass**" : "**FAIL**"} | ${detail} | ${(c.ms / 1000).toFixed(1)}s |`;
    }),
    "",
    "## Notes",
    "",
    "- Unauthenticated `/v1` returning **401** is correct with Supabase configured. That is not a regression of Overview itself.",
    "- GitHub App **Setup URL** must be `https://app.devrefract.com/install/callback` so claim runs after install.",
    "- After deploy, click **Install GitHub App** once to bind the existing installation to your account (first claimer owns it).",
    "- Stripe and CI were out of scope.",
    "",
  ];

  if (failed.length > 0) {
    lines.push("## Failures", "");
    for (const c of failed) {
      lines.push(`- **${c.title}:** ${c.detail}`);
    }
    lines.push("");
  }

  const reportPath = join(root, "docs/qa/SMOKE_TEST_REPORT_GO_LIVE.md");
  writeFileSync(reportPath, lines.join("\n"), "utf8");
  console.log(`\nWrote ${reportPath}`);
  console.log(`Verdict: ${verdict}`);

  if (failed.length > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
