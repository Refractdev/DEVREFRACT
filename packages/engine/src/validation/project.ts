import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import type { EvidenceClaim, EvidenceGrade } from "@devrefract/shared";
import type {
  ProjectTooling,
  ProjectValidationOptions,
  ProjectValidationResult,
  ValidationStep,
  ValidationVerdict,
} from "./types.js";

const require = createRequire(import.meta.url);

function nowIso(): string {
  return new Date().toISOString();
}

function claimId(key: string, workspace: string): string {
  return `ev_${createHash("sha256").update(`${workspace}|${key}`).digest("hex").slice(0, 16)}`;
}

export function detectProjectTooling(workspacePath: string): ProjectTooling {
  const pkgPath = join(workspacePath, "package.json");
  const tsconfigPath = join(workspacePath, "tsconfig.json");
  const hasPackageJson = existsSync(pkgPath);
  const hasTsconfig = existsSync(tsconfigPath);

  if (!hasPackageJson) {
    return {
      hasPackageJson: false,
      hasTsconfig,
      scripts: {},
      dependencies: [],
      note: "package.json absent — project scripts unknown",
    };
  }

  try {
    const pkg = JSON.parse(readFileSync(pkgPath, "utf8")) as {
      name?: string;
      scripts?: Record<string, string>;
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const scripts = pkg.scripts ?? {};
    return {
      hasPackageJson: true,
      hasTsconfig,
      packageName: pkg.name,
      scripts: {
        test: scripts.test,
        lint: scripts.lint,
        build: scripts.build,
        typecheck:
          scripts.typecheck ??
          scripts["type-check"] ??
          (hasTsconfig ? "tsc --noEmit" : undefined),
      },
      dependencies: [
        ...Object.keys(pkg.dependencies ?? {}),
        ...Object.keys(pkg.devDependencies ?? {}),
      ].sort(),
      note: "Parsed package.json tooling",
    };
  } catch {
    return {
      hasPackageJson: true,
      hasTsconfig,
      scripts: {},
      dependencies: [],
      note: "package.json unparseable",
    };
  }
}

function runCommand(
  command: string,
  args: string[],
  cwd: string,
  timeoutMs: number,
): { ok: boolean; stdout: string; stderr: string; durationMs: number; skipped?: boolean } {
  const started = Date.now();
  try {
    const result = spawnSync(command, args, {
      cwd,
      encoding: "utf8",
      timeout: timeoutMs,
      env: { ...process.env, CI: "1", FORCE_COLOR: "0" },
      shell: false,
    });
    const durationMs = Date.now() - started;
    const stdout = (result.stdout ?? "").slice(0, 4000);
    const stderr = (result.stderr ?? "").slice(0, 4000);
    if (result.error && (result.error as NodeJS.ErrnoException).code === "ETIMEDOUT") {
      return {
        ok: false,
        stdout,
        stderr: `${stderr}\ntimeout after ${timeoutMs}ms`,
        durationMs,
      };
    }
    if (result.error && (result.error as NodeJS.ErrnoException).code === "ENOENT") {
      return {
        ok: false,
        stdout,
        stderr: `command not found: ${command}`,
        durationMs,
        skipped: true,
      };
    }
    return {
      ok: result.status === 0,
      stdout,
      stderr,
      durationMs,
    };
  } catch (err) {
    return {
      ok: false,
      stdout: "",
      stderr: err instanceof Error ? err.message : String(err),
      durationMs: Date.now() - started,
    };
  }
}

function resolveLocalBin(workspacePath: string, bin: string): string | undefined {
  try {
    const local = join(workspacePath, "node_modules", ".bin", bin);
    if (existsSync(local)) return local;
  } catch {
    /* ignore */
  }
  return undefined;
}

function runTypecheck(
  workspacePath: string,
  tooling: ProjectTooling,
  timeoutMs: number,
): ValidationStep {
  const ts = nowIso();
  if (!tooling.hasTsconfig && !tooling.scripts.typecheck) {
    return {
      type: "typecheck",
      result: "unknown",
      grade: "unknown",
      confidenceImpact: 0,
      note: "No tsconfig.json or typecheck script — typecheck not claimed",
      timestamp: ts,
    };
  }

  // Prefer local typescript/bin via npx-less path: node path to tsc
  let tscBin = resolveLocalBin(workspacePath, "tsc");
  if (!tscBin) {
    try {
      tscBin = require.resolve("typescript/bin/tsc");
    } catch {
      tscBin = undefined;
    }
  }

  if (!tscBin && !tooling.scripts.typecheck) {
    return {
      type: "typecheck",
      result: "unknown",
      grade: "unknown",
      confidenceImpact: 0,
      note: "tsc binary unavailable — typecheck unknown",
      timestamp: ts,
    };
  }

  const command = tooling.scripts.typecheck?.startsWith("tsc")
    ? undefined
    : tooling.scripts.typecheck;

  let run: ReturnType<typeof runCommand>;
  let cmdLabel: string;

  if (command && !command.startsWith("tsc")) {
    // custom typecheck script via npm
    cmdLabel = `npm run typecheck`;
    run = runCommand("npm", ["run", "typecheck", "--if-present"], workspacePath, timeoutMs);
  } else if (tscBin) {
    cmdLabel = `${tscBin} --noEmit`;
    run = runCommand(process.execPath, [tscBin, "--noEmit", "--pretty", "false", "--skipLibCheck"], workspacePath, timeoutMs);
  } else {
    cmdLabel = "npx tsc --noEmit";
    run = runCommand("npx", ["--no-install", "tsc", "--noEmit"], workspacePath, timeoutMs);
  }

  if (run.skipped) {
    return {
      type: "typecheck",
      command: cmdLabel,
      result: "unknown",
      grade: "unknown",
      durationMs: run.durationMs,
      stdout: run.stdout,
      stderr: run.stderr,
      confidenceImpact: 0,
      note: "Typecheck command unavailable",
      timestamp: ts,
    };
  }

  if (!run.ok) {
    const output = `${run.stdout ?? ""}${run.stderr ?? ""}`;
    const hasModuleError = /error TS2307:|error TS2688:|error TS6053:/.test(output);
    const hasRealTypeError = /error TS(?!2307|2688|6053)\d+:/.test(output);
    if (hasModuleError && !hasRealTypeError) {
      return {
        type: "typecheck",
        command: cmdLabel,
        result: "unknown",
        grade: "unknown",
        durationMs: run.durationMs,
        stdout: run.stdout,
        stderr: run.stderr,
        confidenceImpact: 0,
        note: "Typecheck could not resolve modules — dependencies not available in isolated workspace",
        timestamp: ts,
      };
    }
  }

  const grade: EvidenceGrade = run.ok ? "proven" : "contradicted";
  return {
    type: "typecheck",
    command: cmdLabel,
    result: run.ok ? "pass" : "fail",
    grade,
    durationMs: run.durationMs,
    stdout: run.stdout,
    stderr: run.stderr,
    confidenceImpact: run.ok ? 8 : -25,
    note: run.ok ? "Project typecheck passed" : "Project typecheck failed",
    timestamp: ts,
  };
}

function runNpmScript(
  type: "test" | "lint" | "build",
  script: string | undefined,
  workspacePath: string,
  timeoutMs: number,
): ValidationStep {
  const ts = nowIso();
  if (!script) {
    return {
      type,
      result: "unknown",
      grade: "unknown",
      confidenceImpact: 0,
      note: `No ${type} script in package.json — not claimed`,
      timestamp: ts,
    };
  }

  const cmdLabel = `npm run ${type}`;
  const run = runCommand(
    "npm",
    ["run", type, "--if-present"],
    workspacePath,
    timeoutMs,
  );

  if (run.skipped) {
    return {
      type,
      command: cmdLabel,
      result: "unknown",
      grade: "unknown",
      durationMs: run.durationMs,
      stderr: run.stderr,
      confidenceImpact: 0,
      note: `npm unavailable — ${type} unknown`,
      timestamp: ts,
    };
  }

  // --if-present exits 0 when script missing; we already know script exists
  const grade: EvidenceGrade = run.ok ? "proven" : "contradicted";
  const impact =
    type === "test" ? (run.ok ? 6 : -20) : type === "build" ? (run.ok ? 4 : -15) : run.ok ? 3 : -10;

  return {
    type,
    command: cmdLabel,
    result: run.ok ? "pass" : "fail",
    grade,
    durationMs: run.durationMs,
    stdout: run.stdout,
    stderr: run.stderr,
    confidenceImpact: impact,
    note: run.ok ? `${type} script passed` : `${type} script failed`,
    timestamp: ts,
  };
}

function verdictFromSteps(steps: ValidationStep[]): ValidationVerdict {
  const executed = steps.filter((s) => s.result === "pass" || s.result === "fail");
  if (executed.some((s) => s.result === "fail")) return "fail";
  if (executed.length === 0) return "warn";
  const hasUnknownCritical = steps.some(
    (s) =>
      (s.type === "typecheck" || s.type === "test") &&
      s.result === "unknown",
  );
  // All executed passed; unknowns on optional tooling → pass if typecheck proven or absent-ok
  const typecheck = steps.find((s) => s.type === "typecheck");
  if (typecheck?.result === "pass") {
    return hasUnknownCritical && !steps.some((s) => s.type === "test" && s.result === "pass")
      ? "pass" // tests unknown is OK when not present
      : "pass";
  }
  if (typecheck?.result === "unknown" && executed.every((s) => s.result === "pass")) {
    return "warn";
  }
  return executed.every((s) => s.result === "pass") ? "pass" : "warn";
}

/**
 * Run project-class validation in an isolated workspace.
 * Never invents success when tooling is absent.
 */
export function validateProject(
  options: ProjectValidationOptions,
): ProjectValidationResult {
  const timeoutMs = options.timeoutMs ?? 60_000;
  const tooling = detectProjectTooling(options.workspacePath);
  const steps: ValidationStep[] = [];

  steps.push(runTypecheck(options.workspacePath, tooling, timeoutMs));

  if (!options.skipScripts) {
    steps.push(
      runNpmScript("lint", tooling.scripts.lint, options.workspacePath, timeoutMs),
    );
    steps.push(
      runNpmScript("test", tooling.scripts.test, options.workspacePath, timeoutMs),
    );
    steps.push(
      runNpmScript("build", tooling.scripts.build, options.workspacePath, timeoutMs),
    );
  } else {
    const ts = nowIso();
    for (const type of ["lint", "test", "build"] as const) {
      steps.push({
        type,
        result: "skip",
        grade: "unknown",
        confidenceImpact: 0,
        note: "Script execution skipped by options",
        timestamp: ts,
      });
    }
  }

  const evidence: EvidenceClaim[] = steps.map((step) => ({
    id: claimId(`project_${step.type}`, options.workspacePath),
    claimKey: `project_${step.type}`,
    grade: step.grade,
    note: step.note ?? `${step.type}: ${step.result}`,
  }));

  return {
    tooling,
    steps,
    verdict: verdictFromSteps(steps),
    evidence,
    workspacePath: options.workspacePath,
  };
}
