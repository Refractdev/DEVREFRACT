import type {
  MemoryOutcomeRow,
  MemoryOverview,
  MemoryRepository,
} from "@devrefract/shared";
import { memoryApi } from "./memoryApi";

export type ActivityItem = MemoryOutcomeRow & {
  repoLabel: string;
};

export type OverviewCompose = {
  stream: ActivityItem[];
  needsJudgment: MemoryRepository[];
  correctionsReady: MemoryRepository[];
};

/** Client-side compose: per-repo history merged into one stream. No new API. */
export async function composeOverviewStream(
  repositories: MemoryRepository[],
  scopeRepoId?: string,
): Promise<OverviewCompose> {
  const scoped = scopeRepoId
    ? repositories.filter((r) => r.id === scopeRepoId)
    : repositories;

  const histories = await Promise.all(
    scoped.map(async (repo) => {
      try {
        const history = await memoryApi.history(repo.id);
        return { repo, rows: history.rows };
      } catch {
        return { repo, rows: [] as MemoryOutcomeRow[] };
      }
    }),
  );

  const stream: ActivityItem[] = [];
  for (const { repo, rows } of histories) {
    const label = `${repo.ownerLogin}/${repo.name}`;
    for (const row of rows) {
      stream.push({ ...row, repoLabel: label });
    }
  }
  stream.sort(
    (a, b) => new Date(b.mergedAt).getTime() - new Date(a.mergedAt).getTime(),
  );

  const attentionSource = scopeRepoId ? scoped : repositories;
  return {
    stream,
    needsJudgment: attentionSource.filter((r) => r.attention === "needs_judgment"),
    correctionsReady: attentionSource.filter(
      (r) => r.attention === "corrections_ready",
    ),
  };
}

export function supportCountsLine(overview: MemoryOverview): string {
  const parts = [
    `${overview.avoided} caught`,
    `${overview.shipped} shipped`,
  ];
  if (overview.neutral > 0) parts.push(`${overview.neutral} skipped`);
  return parts.join(" · ");
}

export function polarityLabel(polarity: string): string {
  if (polarity === "avoided") return "Caught";
  if (polarity === "shipped") return "Shipped";
  return "Skipped";
}
