import type { Octokit } from "@octokit/rest";

export interface BotCommitFile {
  path: string;
  /** Blob contents; omitted/empty for `kind: "delete"` */
  content?: string;
  kind?: "create" | "modify" | "delete";
}

export interface BotCommitInput {
  owner: string;
  repo: string;
  /** Branch name to update (PR head ref) */
  branch: string;
  baseSha: string;
  /** Single-file (legacy) — used when `files` omitted */
  filePath?: string;
  newContent?: string;
  /** Phase D — atomic multi-file commit, including deletes */
  files?: BotCommitFile[];
  message: string;
}

export interface BotCommitResult {
  commitSha: string;
  applied: true;
}

export type GitTreeLeaf = {
  path: string;
  mode: "100644";
  type: "blob";
  sha: string | null;
};

/**
 * Git Data API tree entries. Deletes use `sha: null` so the blob is removed.
 */
export function buildBotCommitTreeEntries(
  files: BotCommitFile[],
  blobShas: Map<string, string>,
): GitTreeLeaf[] {
  return files.map((f) => {
    if (f.kind === "delete") {
      return {
        path: f.path,
        mode: "100644" as const,
        type: "blob" as const,
        sha: null,
      };
    }
    const sha = blobShas.get(f.path);
    if (!sha) {
      throw new Error(`missing blob sha for ${f.path}`);
    }
    return {
      path: f.path,
      mode: "100644" as const,
      type: "blob" as const,
      sha,
    };
  });
}

function resolveFiles(input: BotCommitInput): BotCommitFile[] {
  if (input.files && input.files.length > 0) {
    return input.files;
  }
  if (input.filePath !== undefined && input.newContent !== undefined) {
    return [{ path: input.filePath, content: input.newContent, kind: "modify" }];
  }
  throw new Error("BotCommitInput requires filePath/newContent or files[]");
}

/**
 * Bot commit via Git Data API (create / modify / delete). Never force-pushes.
 * Caller must narrate failure — never claim applied on throw.
 */
export async function createBotCommit(
  octokit: Octokit,
  input: BotCommitInput,
): Promise<BotCommitResult> {
  const files = resolveFiles(input);

  const blobShas = new Map<string, string>();
  await Promise.all(
    files.map(async (f) => {
      if (f.kind === "delete") return;
      const blob = await octokit.git.createBlob({
        owner: input.owner,
        repo: input.repo,
        content: Buffer.from(f.content ?? "", "utf8").toString("base64"),
        encoding: "base64",
      });
      blobShas.set(f.path, blob.data.sha);
    }),
  );

  const baseCommit = await octokit.git.getCommit({
    owner: input.owner,
    repo: input.repo,
    commit_sha: input.baseSha,
  });

  const tree = await octokit.git.createTree({
    owner: input.owner,
    repo: input.repo,
    base_tree: baseCommit.data.tree.sha,
    tree: buildBotCommitTreeEntries(files, blobShas),
  });

  const commit = await octokit.git.createCommit({
    owner: input.owner,
    repo: input.repo,
    message: input.message,
    tree: tree.data.sha,
    parents: [input.baseSha],
  });

  await octokit.git.updateRef({
    owner: input.owner,
    repo: input.repo,
    ref: `heads/${input.branch}`,
    sha: commit.data.sha,
    force: false,
  });

  return { commitSha: commit.data.sha, applied: true };
}
