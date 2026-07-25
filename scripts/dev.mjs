#!/usr/bin/env node
/**
 * Local dev environment — API + worker + web in parallel.
 * Loads root .env when present. Defaults (only if unset):
 * memory store + GitHub recording when Supabase/GitHub secrets are missing.
 */

import { spawn } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function loadEnvFile(path) {
  if (!existsSync(path)) return;
  const text = readFileSync(path, "utf8");
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined || process.env[key] === "") {
      process.env[key] = value;
    }
  }
}

loadEnvFile(join(root, ".env"));

const hasSupabase =
  Boolean(process.env.SUPABASE_URL) &&
  Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
const hasGithubApp =
  Boolean(process.env.GITHUB_APP_ID) &&
  Boolean(process.env.GITHUB_APP_PRIVATE_KEY);

const defaults = {
  DEVREFRACT_STORE: hasSupabase ? "supabase" : "memory",
  DEVREFRACT_GITHUB_MODE: hasGithubApp ? "live" : "recording",
  PORT: "3001",
  DEVREFRACT_STORE_PATH: join(root, ".devrefract", "local-store.json"),
};

for (const [key, value] of Object.entries(defaults)) {
  if (process.env[key] === undefined || process.env[key] === "") {
    process.env[key] = value;
  }
}

const env = { ...process.env };

const children = [
  { name: "api", color: "36", filter: "@devrefract/api" },
  { name: "worker", color: "33", filter: "@devrefract/worker" },
  { name: "web", color: "35", filter: "@devrefract/web" },
];

/** @type {import("node:child_process").ChildProcess[]} */
const procs = [];

function prefix(name, color, chunk) {
  const lines = chunk.toString().split(/\r?\n/);
  for (const line of lines) {
    if (!line) continue;
    process.stdout.write(`\x1b[${color}m[${name}]\x1b[0m ${line}\n`);
  }
}

console.log(
  [
    "DevRefract local env",
    `  STORE=${env.DEVREFRACT_STORE}`,
    `  GITHUB_MODE=${env.DEVREFRACT_GITHUB_MODE}`,
    `  MEMORY_DEMO=${env.DEVREFRACT_MEMORY_DEMO ?? "(unset — store-backed)"}`,
    `  STORE_PATH=${env.DEVREFRACT_STORE_PATH ?? ".devrefract/local-store.json"}`,
    `  API http://127.0.0.1:${env.PORT}`,
    `  WEB http://127.0.0.1:5173`,
    "",
  ].join("\n"),
);

for (const app of children) {
  const child = spawn(
    "pnpm",
    ["--filter", app.filter, "run", "dev"],
    {
      cwd: root,
      env,
      stdio: ["ignore", "pipe", "pipe"],
      shell: process.platform === "win32",
    },
  );
  procs.push(child);
  child.stdout?.on("data", (d) => prefix(app.name, app.color, d));
  child.stderr?.on("data", (d) => prefix(app.name, app.color, d));
  child.on("exit", (code, signal) => {
    if (signal) {
      console.error(`[${app.name}] killed (${signal})`);
    } else if (code !== 0 && code !== null) {
      console.error(`[${app.name}] exited ${code}`);
      shutdown(code);
    }
  });
}

function shutdown(code = 0) {
  for (const p of procs) {
    if (!p.killed) p.kill("SIGTERM");
  }
  process.exit(code);
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));
