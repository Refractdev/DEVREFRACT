#!/usr/bin/env node
/**
 * Production process: API + worker in one container (Railway free plan).
 * Jobs share the file store on the local disk.
 */

import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const children = [
  { name: "api", filter: "@devrefract/api" },
  { name: "worker", filter: "@devrefract/worker" },
];

/** @type {Map<string, import("node:child_process").ChildProcess>} */
const procs = new Map();
let shuttingDown = false;

function prefix(name, chunk) {
  const lines = chunk.toString().split(/\r?\n/);
  for (const line of lines) {
    if (!line) continue;
    process.stdout.write(`[${name}] ${line}\n`);
  }
}

function spawnApp(app) {
  const child = spawn("pnpm", ["--filter", app.filter, "start"], {
    cwd: root,
    env: process.env,
    stdio: ["ignore", "pipe", "pipe"],
  });
  procs.set(app.name, child);
  child.stdout?.on("data", (d) => prefix(app.name, d));
  child.stderr?.on("data", (d) => prefix(app.name, d));
  child.on("exit", (code, signal) => {
    procs.delete(app.name);
    if (shuttingDown) return;
    const reason = signal ? `killed (${signal})` : `exited ${code}`;
    console.error(`[${app.name}] ${reason}; restarting in 1s`);
    setTimeout(() => spawnApp(app), 1000);
  });
}

function shutdown(code = 0) {
  shuttingDown = true;
  for (const p of procs.values()) {
    if (!p.killed) p.kill("SIGTERM");
  }
  process.exit(code);
}

for (const app of children) spawnApp(app);

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));
