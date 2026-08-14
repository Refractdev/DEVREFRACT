import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { MemoryOverview, MemoryRepository } from "@devrefract/shared";
import { ConfidenceLine } from "../components/ConfidenceLine";
import { ErrorState, LoadingState } from "../components/StateBlock";
import { ButtonLink } from "../components/ui/Button";
import { Icon } from "../components/ui/Icon";
import {
  composeOverviewStream,
  polarityLabel,
  type OverviewCompose,
} from "../lib/composeOverview";
import type { Session } from "../lib/session";

type Props = {
  overview: MemoryOverview | null;
  repositories: MemoryRepository[];
  session: Session;
  connected: boolean;
};

function polarityTone(p: string): string {
  if (p === "avoided") return "ov-tone-ok";
  if (p === "shipped") return "ov-tone-warn";
  return "ov-tone-muted";
}

export function OverviewPage({
  overview,
  repositories,
  session,
  connected,
}: Props) {
  const [compose, setCompose] = useState<OverviewCompose | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(connected);

  useEffect(() => {
    if (!connected) {
      setCompose(null);
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await composeOverviewStream(repositories);
        if (!cancelled) setCompose(data);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Failed to load overview");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [connected, repositories]);

  if (!connected) {
    const handle = session.user.login || session.user.displayName;
    return (
      <section className="page overview">
        <article className="ov-hero">
          <div className="ov-hero-body">
            <div className="ov-hero-toolbar">
              <p className="ov-eyebrow">Signed in as {handle}</p>
              <div className="ov-hero-actions">
                <ButtonLink variant="primary" to="/install">
                  <Icon name="github" size={15} /> Connect GitHub
                </ButtonLink>
              </div>
            </div>
            <h1 className="ov-hero-title">
              Connect GitHub so Refract can refactor AI-generated code in your
              repositories.
            </h1>
            <dl className="ov-hero-meta">
              <div>
                <dt>Next</dt>
                <dd>Connect GitHub and pick repositories</dd>
              </div>
              <div>
                <dt>Approve</dt>
                <dd>You approve every refactor — not here</dd>
              </div>
            </dl>
          </div>
        </article>
      </section>
    );
  }

  if (loading) return <LoadingState label="Loading overview…" />;
  if (error || !overview || !compose) {
    return (
      <ErrorState
        title="Couldn't load your data"
        message={error ?? "Unknown error"}
        onRetry={() => window.location.reload()}
      />
    );
  }

  const attention = [...compose.correctionsReady, ...compose.needsJudgment];
  const recent = compose.stream.slice(0, 6);
  const enforced = repositories.filter((r) => r.installState === "enforced");
  const healthy = attention.length === 0;

  return (
    <section className="page overview">
      <article className="ov-hero">
        <div className="ov-hero-body">
          <div className="ov-hero-toolbar">
            <span
              className={
                healthy ? "ov-status ov-status-ok" : "ov-status ov-status-warn"
              }
            >
              <span className="ov-status-dot" aria-hidden />
              {healthy ? "Ready" : "Needs attention"}
            </span>
            <div className="ov-hero-actions">
              <ButtonLink variant="default" to="/repositories">
                Repositories
              </ButtonLink>
              <ButtonLink variant="primary" to="/pull-requests">
                Pull requests
              </ButtonLink>
            </div>
          </div>

          <h1 className="ov-hero-title">{overview.leadSentence}</h1>

          <dl className="ov-hero-meta">
            <div>
              <dt>Repositories</dt>
              <dd>
                <Link to="/repositories">
                  {repositories.length} connected
                </Link>
              </dd>
            </div>
            <div>
              <dt>Protection</dt>
              <dd>
                {enforced.length}/{repositories.length} required checks
              </dd>
            </div>
            <div>
              <dt>History</dt>
              <dd>
                {overview.coldStart
                  ? `${overview.outcomeCount} of ${overview.coldStartN} reviews`
                  : `${overview.outcomeCount} outcomes`}
              </dd>
            </div>
          </dl>
        </div>

        <p className="ov-hero-hint">
          {healthy
            ? "Silence means DevRefract has nothing urgent. Accept fixes on GitHub when they appear."
            : "Open a repository below, then Accept or dismiss on GitHub."}
          <Link className="ov-hero-hint-link" to="/insights">
            Insights
          </Link>
        </p>
      </article>

      <div className="ov-grid">
        <article className="ov-card">
          <header className="ov-card-head">
            <h2 className="ov-card-title">
              Needs attention
              {attention.length > 0 ? (
                <span className="ov-card-badge">{attention.length}</span>
              ) : null}
            </h2>
          </header>
          {attention.length === 0 ? (
            <div className="ov-card-empty ov-card-empty-ok">
              <Icon name="check" size={16} />
              <p>Nothing needs you right now.</p>
            </div>
          ) : (
            <ul className="ov-card-list">
              {attention.map((repo) => (
                <li key={repo.id}>
                  <Link className="ov-card-row" to={`/repositories/${repo.id}`}>
                    <span className="ov-card-row-main">
                      <span className="ov-card-row-title mono">
                        {repo.ownerLogin}/{repo.name}
                      </span>
                      <span className="ov-card-row-sub">
                        {repo.openPrCount > 0
                          ? `${repo.openPrCount} open PR${repo.openPrCount === 1 ? "" : "s"}`
                          : "No open PRs"}
                      </span>
                    </span>
                    <span
                      className={
                        repo.attention === "corrections_ready"
                          ? "chip success"
                          : "chip attention"
                      }
                    >
                      {repo.attention === "corrections_ready"
                        ? "Fix ready"
                        : "Needs judgment"}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <footer className="ov-card-foot">
            <Link className="ov-card-link" to="/repositories">
              All repositories <Icon name="arrow-right" size={12} />
            </Link>
          </footer>
        </article>

        <article className="ov-card">
          <header className="ov-card-head">
            <h2 className="ov-card-title">Recent</h2>
            <Link className="ov-card-link" to="/pull-requests">
              View all <Icon name="arrow-right" size={12} />
            </Link>
          </header>
          {recent.length === 0 ? (
            <div className="ov-card-empty">
              <p>No review history yet.</p>
            </div>
          ) : (
            <ul className="ov-card-list" aria-label="Recent">
              {recent.map((item) => {
                const date = new Date(item.mergedAt).toLocaleDateString(
                  undefined,
                  { month: "short", day: "numeric" },
                );
                return (
                  <li key={item.id}>
                    <Link className="ov-card-row" to="/pull-requests">
                      <span className="ov-card-row-main">
                        <span className="ov-card-row-title mono">
                          {item.repoLabel}
                        </span>
                        <span className="ov-card-row-sub" title={item.signatureId}>
                          {item.signatureId}
                        </span>
                      </span>
                      <span className="ov-card-row-end">
                        <span className={polarityTone(item.polarity)}>
                          {polarityLabel(item.polarity)}
                        </span>
                        <span className="ov-card-row-date">{date}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </article>

        <article className="ov-card">
          <header className="ov-card-head">
            <h2 className="ov-card-title">Trust</h2>
            <Link className="ov-card-link" to="/insights">
              Insights <Icon name="arrow-right" size={12} />
            </Link>
          </header>
          {overview.coldStart ? (
            <div className="ov-card-empty">
              <p>
                {overview.outcomeCount}/{overview.coldStartN} merges — quiet
                until trends can be honest.
              </p>
            </div>
          ) : (
            <div className="ov-card-trust">
              <ConfidenceLine
                stream={compose.stream}
                coldStart={false}
                period={`${overview.outcomeCount} outcomes`}
                height={96}
              />
            </div>
          )}
        </article>
      </div>
    </section>
  );
}
