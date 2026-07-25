/**
 * Lightweight engine perf counters for smoke / diagnostics.
 * Always accumulate; callers snapshot + reset around a measured region.
 */

export type EnginePerfSnapshot = {
  analyzeHeadCalls: number;
  analyzeHeadSkipSandbox: number;
  analyzeHeadSandboxOn: number;
  parseFileMapCalls: number;
  sandboxValidationCalls: number;
  sandboxBeforeReuse: number;
  sandboxBeforeComputed: number;
};

const counters: EnginePerfSnapshot = {
  analyzeHeadCalls: 0,
  analyzeHeadSkipSandbox: 0,
  analyzeHeadSandboxOn: 0,
  parseFileMapCalls: 0,
  sandboxValidationCalls: 0,
  sandboxBeforeReuse: 0,
  sandboxBeforeComputed: 0,
};

export function resetEnginePerf(): void {
  counters.analyzeHeadCalls = 0;
  counters.analyzeHeadSkipSandbox = 0;
  counters.analyzeHeadSandboxOn = 0;
  counters.parseFileMapCalls = 0;
  counters.sandboxValidationCalls = 0;
  counters.sandboxBeforeReuse = 0;
  counters.sandboxBeforeComputed = 0;
}

export function snapshotEnginePerf(): EnginePerfSnapshot {
  return { ...counters };
}

export function recordAnalyzeHead(skipSandbox: boolean): void {
  counters.analyzeHeadCalls += 1;
  if (skipSandbox) counters.analyzeHeadSkipSandbox += 1;
  else counters.analyzeHeadSandboxOn += 1;
}

export function recordParseFileMap(): void {
  counters.parseFileMapCalls += 1;
}

export function recordSandboxValidation(): void {
  counters.sandboxValidationCalls += 1;
}

export function recordSandboxBeforeReuse(): void {
  counters.sandboxBeforeReuse += 1;
}

export function recordSandboxBeforeComputed(): void {
  counters.sandboxBeforeComputed += 1;
}
