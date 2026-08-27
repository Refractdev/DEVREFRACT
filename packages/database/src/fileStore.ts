import {
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  renameSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import type { AnalysisStore } from "./analysisStore.js";
import {
  createMemoryAnalysisStore,
  emptySnapshot,
  type MemoryAnalysisStore,
  type MemoryStoreSnapshot,
} from "./memoryStore.js";

const MUTATING = new Set([
  "tryRecordDelivery",
  "ensureInstallation",
  "ensureRepository",
  "ensurePullRequest",
  "enqueueJob",
  "enqueueAnalysisJob",
  "claimJob",
  "reclaimExpiredLeases",
  "claimInstallation",
  "upsertUserProfile",
  "inviteMember",
  "acceptInvite",
  "revokeInvite",
  "setMemberRole",
  "removeMember",
  "completeJob",
  "failOrRetryJob",
  "createAnalysisRun",
  "finishAnalysisRun",
  "replaceInstances",
  "replaceCorrections",
  "replaceImprovementPlan",
  "replaceChangeSets",
  "setPreparedCorrection",
  "clearPreparedCorrection",
  "upsertVerdict",
  "upsertPublication",
  "updatePullRequestHead",
  "updateCorrectionLifecycle",
  "updateInstanceStatus",
  "updateRepositorySettings",
  "recordDecision",
  "writeOutcomes",
  "writeHistoryEvent",
]);

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function withFileLock<T>(
  lockPath: string,
  fn: () => Promise<T>,
): Promise<T> {
  const maxAttempts = 80;
  for (let i = 0; i < maxAttempts; i++) {
    try {
      const fd = openSync(lockPath, "wx");
      try {
        return await fn();
      } finally {
        closeSync(fd);
        try {
          unlinkSync(lockPath);
        } catch {
          /* ignore */
        }
      }
    } catch (e) {
      const err = e as NodeJS.ErrnoException;
      if (err.code !== "EEXIST") throw e;
      await sleep(25 + Math.floor(Math.random() * 25));
    }
  }
  throw new Error(`Could not acquire store lock: ${lockPath}`);
}

function loadSnapshot(filePath: string): MemoryStoreSnapshot {
  if (!existsSync(filePath)) return emptySnapshot();
  try {
    const raw = readFileSync(filePath, "utf8");
    if (!raw.trim()) return emptySnapshot();
    return JSON.parse(raw) as MemoryStoreSnapshot;
  } catch {
    return emptySnapshot();
  }
}

function saveSnapshot(filePath: string, snapshot: MemoryStoreSnapshot) {
  mkdirSync(dirname(filePath), { recursive: true });
  const tmp = `${filePath}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify(snapshot), "utf8");
  renameSync(tmp, filePath);
}

/**
 * File-backed AnalysisStore shared by API + worker processes.
 * Path via argument or DEVREFRACT_STORE_PATH.
 */
export function createFileAnalysisStore(
  filePath = defaultStorePath(),
): AnalysisStore {
  mkdirSync(dirname(filePath), { recursive: true });
  const lockPath = `${filePath}.lock`;
  const inner: MemoryAnalysisStore = createMemoryAnalysisStore(
    loadSnapshot(filePath),
  );

  const handler: ProxyHandler<MemoryAnalysisStore> = {
    get(target, prop, receiver) {
      const value = Reflect.get(target, prop, receiver);
      if (typeof value !== "function") return value;
      if (prop === "exportSnapshot" || prop === "importSnapshot") {
        return value.bind(target);
      }
      const name = String(prop);
      return async (...args: unknown[]) =>
        withFileLock(lockPath, async () => {
          target.importSnapshot(loadSnapshot(filePath));
          const result = await (
            value as (...a: unknown[]) => Promise<unknown>
          ).apply(target, args);
          if (MUTATING.has(name)) {
            saveSnapshot(filePath, target.exportSnapshot());
          }
          return result;
        });
    },
  };

  return new Proxy(inner, handler) as AnalysisStore;
}

function defaultStorePath(): string {
  if (process.env.DEVREFRACT_STORE_PATH) {
    return process.env.DEVREFRACT_STORE_PATH;
  }
  // Monorepo root when cwd is apps/* or packages/*
  if (existsSync(join(process.cwd(), "pnpm-workspace.yaml"))) {
    return join(process.cwd(), ".devrefract", "local-store.json");
  }
  return join(process.cwd(), "..", "..", ".devrefract", "local-store.json");
}

/** Resolve local store: file-backed when STORE=memory. */
export function createLocalAnalysisStore(): AnalysisStore {
  return createFileAnalysisStore(defaultStorePath());
}
