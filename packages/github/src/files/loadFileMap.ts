import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import type { Octokit } from "@octokit/rest";

/** Path → source (same shape as engine FileMap; kept local to avoid engine import) */
export type RepoFileMap = Record<string, string>;

const CODE_EXT = /\.(tsx?|jsx?)$/;
const CONFIG_FILE =
  /(^|\/)(package\.json|tsconfig(\.[^/]+)?\.json|jsconfig\.json|next\.config\.(js|mjs|ts)|vite\.config\.(ts|js|mjs)|biome\.json|eslint\.config\.(js|mjs))$/;

/** Soft caps — overridable via LoadFileMapOptions */
export const DEFAULT_TREE_CAP = 500;
export const SCOPED_CAP = 120;
export const CONFIG_TREE_EXTRA = 40;

function isCodePath(path: string): boolean {
  return CODE_EXT.test(path);
}

function isConfigPath(path: string): boolean {
  return CONFIG_FILE.test(path);
}

function isLoadablePath(path: string): boolean {
  return isCodePath(path) || isConfigPath(path);
}

export function loadFileMapFromDirectory(root: string): RepoFileMap {
  const files: RepoFileMap = {};

  function walk(dir: string) {
    for (const entry of readdirSync(dir)) {
      if (entry === "node_modules" || entry === ".git") continue;
      const full = join(dir, entry);
      const st = statSync(full);
      if (st.isDirectory()) {
        walk(full);
      } else {
        const rel = relative(root, full).replace(/\\/g, "/");
        if (isLoadablePath(rel)) {
          files[rel] = readFileSync(full, "utf8");
        }
      }
    }
  }

  walk(root);
  return files;
}

export interface LoadFileMapOptions {
  /** When set, prefer PR-changed files via compare (medium-repo performance) */
  baseSha?: string;
  /** Soft cap for tree fallback (code files). Default DEFAULT_TREE_CAP. */
  treeCap?: number;
  /**
   * When true (default), include package.json / tsconfig / framework configs
   * for Understanding Layer signals. Scoped PR loads fetch root configs if absent.
   */
  includeConfigs?: boolean;
}

/**
 * Load TS/TSX/JS (+ configs) from a commit.
 * Prefers scoped PR diff when baseSha is provided.
 * Incomplete loads must surface as analysis Error upstream — never fake Healthy.
 */
export async function loadFileMapFromGitHub(
  octokit: Octokit,
  owner: string,
  repo: string,
  commitSha: string,
  options: LoadFileMapOptions = {},
): Promise<RepoFileMap> {
  const includeConfigs = options.includeConfigs !== false;

  if (options.baseSha) {
    const scoped = await loadChangedFiles(
      octokit,
      owner,
      repo,
      options.baseSha,
      commitSha,
    );
    if (Object.keys(scoped).length > 0) {
      if (includeConfigs) {
        await mergeRootConfigs(octokit, owner, repo, commitSha, scoped);
      }
      return scoped;
    }
  }

  return loadTreeFiles(
    octokit,
    owner,
    repo,
    commitSha,
    options.treeCap ?? DEFAULT_TREE_CAP,
    includeConfigs,
  );
}

async function fetchFileContent(
  octokit: Octokit,
  owner: string,
  repo: string,
  path: string,
  ref: string,
): Promise<string | undefined> {
  try {
    const res = await octokit.repos.getContent({ owner, repo, path, ref });
    if (Array.isArray(res.data) || res.data.type !== "file") return undefined;
    const encoding = res.data.encoding as BufferEncoding | "base64";
    return encoding === "base64"
      ? Buffer.from(res.data.content, "base64").toString("utf8")
      : String(res.data.content ?? "");
  } catch {
    return undefined;
  }
}

async function mergeRootConfigs(
  octokit: Octokit,
  owner: string,
  repo: string,
  commitSha: string,
  files: RepoFileMap,
): Promise<void> {
  const candidates = [
    "package.json",
    "tsconfig.json",
    "jsconfig.json",
    "next.config.js",
    "next.config.mjs",
    "next.config.ts",
    "vite.config.ts",
    "vite.config.js",
  ];
  await Promise.all(
    candidates.map(async (path) => {
      if (files[path]) return;
      const content = await fetchFileContent(
        octokit,
        owner,
        repo,
        path,
        commitSha,
      );
      if (content !== undefined) files[path] = content;
    }),
  );
}

async function loadChangedFiles(
  octokit: Octokit,
  owner: string,
  repo: string,
  baseSha: string,
  headSha: string,
): Promise<RepoFileMap> {
  try {
    const compare = await octokit.repos.compareCommits({
      owner,
      repo,
      base: baseSha,
      head: headSha,
    });
    const paths = (compare.data.files ?? [])
      .map((f) => f.filename)
      .filter((p): p is string => Boolean(p) && isLoadablePath(p))
      .slice(0, SCOPED_CAP);

    const files: RepoFileMap = {};
    await Promise.all(
      paths.map(async (path) => {
        const content = await fetchFileContent(
          octokit,
          owner,
          repo,
          path,
          headSha,
        );
        if (content !== undefined) files[path] = content;
      }),
    );
    return files;
  } catch (cause) {
    const err = new Error(
      `GitHub compare failed for ${owner}/${repo} ${baseSha}...${headSha}`,
    );
    err.name = "IncompleteFileMapError";
    err.cause = cause;
    throw err;
  }
}

async function loadTreeFiles(
  octokit: Octokit,
  owner: string,
  repo: string,
  commitSha: string,
  codeCap: number,
  includeConfigs: boolean,
): Promise<RepoFileMap> {
  const commit = await octokit.git.getCommit({
    owner,
    repo,
    commit_sha: commitSha,
  });
  const treeSha = commit.data.tree.sha;
  const tree = await octokit.git.getTree({
    owner,
    repo,
    tree_sha: treeSha,
    recursive: "true",
  });

  const files: RepoFileMap = {};
  const blobs = (tree.data.tree ?? []).filter(
    (t) => t.type === "blob" && t.path && (t.size ?? 0) < 512_000,
  );

  const codeEntries = blobs
    .filter((t) => t.path && isCodePath(t.path))
    .slice(0, codeCap);
  const configEntries = includeConfigs
    ? blobs
        .filter((t) => t.path && isConfigPath(t.path))
        .slice(0, CONFIG_TREE_EXTRA)
    : [];

  const capped = [...codeEntries, ...configEntries];

  await Promise.all(
    capped.map(async (entry) => {
      if (!entry.sha || !entry.path) return;
      const blob = await octokit.git.getBlob({
        owner,
        repo,
        file_sha: entry.sha,
      });
      const encoding = blob.data.encoding as BufferEncoding | "base64";
      const content =
        encoding === "base64"
          ? Buffer.from(blob.data.content, "base64").toString("utf8")
          : String(blob.data.content);
      files[entry.path] = content;
    }),
  );

  return files;
}
