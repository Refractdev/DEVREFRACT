import { useEffect, useMemo, useState } from "react";
import type { MemoryRepository } from "@devrefract/shared";
import { Card, CardBody, CardEmpty, CardHeader } from "../components/ui/Card";
import {
  DataList,
  DataRow,
  DataRowMain,
  DataRowMeta,
  DataRowTitle,
  DataRowTrail,
} from "../components/ui/DataRow";
import { ButtonLink } from "../components/ui/Button";
import { Icon } from "../components/ui/Icon";
import { LoadingState } from "../components/StateBlock";
import {
  composeOverviewStream,
  polarityLabel,
  type ActivityItem,
} from "../lib/composeOverview";

type Filter = "all" | "avoided" | "shipped" | "neutral";

const FILTERS: ReadonlyArray<{ id: Filter; label: string }> = [
  { id: "all", label: "All" },
  { id: "avoided", label: "Caught" },
  { id: "shipped", label: "Shipped" },
  { id: "neutral", label: "Skipped" },
];

function prNumber(pullRequestId: string): string {
  const hash = pullRequestId.replace(/^.*\//, "");
  return hash.startsWith("#") ? hash : `#${hash}`;
}

function outcomeTone(polarity: string): string {
  if (polarity === "avoided") return "prs-outcome ok";
  if (polarity === "shipped") return "prs-outcome warn";
  return "prs-outcome muted";
}

export function PullRequestsPage({
  repositories,
  connected,
}: {
  repositories: MemoryRepository[];
  connected: boolean;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const [stream, setStream] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(connected);

  useEffect(() => {
    if (!connected) {
      setStream([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const data = await composeOverviewStream(repositories);
        if (!cancelled) setStream(data.stream);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [connected, repositories]);

  const counts = useMemo(() => {
    let caught = 0;
    let shipped = 0;
    let skipped = 0;
    for (const row of stream) {
      if (row.polarity === "avoided") caught += 1;
      else if (row.polarity === "shipped") shipped += 1;
      else skipped += 1;
    }
    return { caught, shipped, skipped, total: stream.length };
  }, [stream]);

  const rows = useMemo(() => {
    if (filter === "all") return stream;
    return stream.filter((r) => r.polarity === filter);
  }, [filter, stream]);

  if (loading) return <LoadingState label="Loading pull requests…" />;

  const meta = !connected
    ? "No reviews yet"
    : counts.total === 0
      ? "No reviews yet"
      : `${counts.total} review${counts.total === 1 ? "" : "s"} · ${counts.caught} caught · ${counts.shipped} shipped`;

  return (
    <section className="page prs-page">
      <header className="page-toolbar">
        <div>
          <h1 className="page-title">Pull requests</h1>
          <p className="page-sub">{meta}</p>
        </div>
        {connected ? (
          <p className="page-hint">Accept & dismiss on GitHub</p>
        ) : (
          <ButtonLink variant="primary" to="/install">
            <Icon name="github" size={15} /> Connect GitHub
          </ButtonLink>
        )}
      </header>

      {connected ? (
        <div className="prs-filters" role="tablist" aria-label="Filter by outcome">
          {FILTERS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={filter === id}
              className={filter === id ? "prs-filter active" : "prs-filter"}
              onClick={() => setFilter(id)}
            >
              {label}
            </button>
          ))}
        </div>
      ) : null}

      {!connected || rows.length === 0 ? (
        <Card>
          <CardHeader title="Reviews" />
          <CardEmpty
            action={
              !connected ? (
                <ButtonLink variant="primary" to="/install">
                  Connect GitHub
                </ButtonLink>
              ) : undefined
            }
          >
            {!connected
              ? "Connect GitHub to see pull requests Refract has reviewed."
              : stream.length === 0
                ? "After merges with complete analysis, reviews appear here."
                : "No reviews for this filter."}
          </CardEmpty>
        </Card>
      ) : (
        <Card>
          <CardHeader title="Reviews" meta={rows.length} />
          <CardBody className="flush">
            <DataList>
              {rows.map((row) => (
                <DataRow
                  key={row.id}
                  to={`/repositories/${row.repositoryId}`}
                >
                  <DataRowMain>
                    <DataRowTitle mono>{row.repoLabel}</DataRowTitle>
                    <DataRowMeta>
                      {prNumber(row.pullRequestId)}
                      {row.signatureId ? ` · ${row.signatureId}` : ""}
                    </DataRowMeta>
                  </DataRowMain>
                  <DataRowTrail>
                    <span className={outcomeTone(row.polarity)}>
                      <span className="prs-outcome-dot" aria-hidden />
                      {polarityLabel(row.polarity)}
                    </span>
                    <span className="mono">
                      {new Date(row.mergedAt).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                    <Icon name="chevron" size={14} />
                  </DataRowTrail>
                </DataRow>
              ))}
            </DataList>
          </CardBody>
        </Card>
      )}
    </section>
  );
}
