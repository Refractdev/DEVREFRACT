import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import type { MemoryRepository } from "@devrefract/shared";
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

  if (!connected) {
    return (
      <section className="page prs-page">
        <article className="prs-hero">
          <div className="prs-hero-body">
            <div className="prs-toolbar">
              <div>
                <h1 className="prs-title">Pull requests</h1>
                <p className="prs-sub">No reviews yet</p>
              </div>
              <ButtonLink variant="primary" to="/install">
                <Icon name="github" size={15} /> Connect GitHub
              </ButtonLink>
            </div>
            <p className="prs-lede">
              Connect GitHub to see pull requests DevRefract has reviewed.
              Accept and dismiss always happen on GitHub.
            </p>
          </div>
        </article>
      </section>
    );
  }

  if (loading) return <LoadingState label="Loading pull requests…" />;

  const meta =
    counts.total === 0
      ? "No reviews yet"
      : `${counts.total} review${counts.total === 1 ? "" : "s"} · ${counts.caught} caught · ${counts.shipped} shipped`;

  return (
    <section className="page prs-page">
      <div className="prs-toolbar">
        <div>
          <h1 className="prs-title">Pull requests</h1>
          <p className="prs-sub">{meta}</p>
        </div>
        <p className="prs-hint">Accept & dismiss on GitHub</p>
      </div>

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

      {rows.length === 0 ? (
        <article className="prs-surface prs-empty">
          <p className="prs-empty-title">
            {stream.length === 0
              ? "No reviewed pull requests yet"
              : "No reviews for this filter"}
          </p>
          <p className="prs-empty-desc">
            {stream.length === 0
              ? "After merges with complete analysis, reviewed pull requests appear here."
              : "Try another outcome filter."}
          </p>
        </article>
      ) : (
        <div className="prs-surface">
          <div className="prs-table-head" aria-hidden>
            <span>Pull request</span>
            <span>Pattern</span>
            <span>Outcome</span>
            <span>Date</span>
            <span />
          </div>
          <ul className="prs-table">
            {rows.map((row) => (
              <li key={row.id}>
                <Link
                  className="prs-row"
                  to={`/repositories/${row.repositoryId}`}
                >
                  <span className="prs-cell-pr">
                    <span className="prs-cell-repo mono">{row.repoLabel}</span>
                    <span className="prs-cell-num mono">
                      {prNumber(row.pullRequestId)}
                    </span>
                  </span>
                  <span className="prs-cell-pattern mono" title={row.signatureId}>
                    {row.signatureId}
                  </span>
                  <span className="prs-cell-outcome">
                    <span className={outcomeTone(row.polarity)}>
                      <span className="prs-outcome-dot" aria-hidden />
                      {polarityLabel(row.polarity)}
                    </span>
                  </span>
                  <span className="prs-cell-date">
                    {new Date(row.mergedAt).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                  <span className="prs-cell-trail">
                    <Icon name="chevron" size={14} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
