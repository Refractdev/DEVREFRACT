import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { MemoryOverview, MemoryRepository } from "@devrefract/shared";
import { ConfidenceLine } from "../components/ConfidenceLine";
import { ErrorState, LoadingState } from "../components/StateBlock";
import { ButtonLink } from "../components/ui/Button";
import { Icon } from "../components/ui/Icon";
import {
  composeInsights,
  domainLabel,
  type InsightsCompose,
  type PatternDomain,
} from "../lib/composeInsights";
import { supportCountsLine } from "../lib/composeOverview";

type Props = {
  overview: MemoryOverview | null;
  repositories: MemoryRepository[];
  connected: boolean;
};

function domainTone(domain: PatternDomain | string): string {
  if (domain === "security") return "ins-domain-tone warn";
  if (domain === "architecture") return "ins-domain-tone";
  if (domain === "maintenance") return "ins-domain-tone muted";
  return "ins-domain-tone muted";
}

export function InsightsPage({
  overview,
  repositories,
  connected,
}: Props) {
  const [compose, setCompose] = useState<InsightsCompose | null>(null);
  const [loading, setLoading] = useState(connected);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!connected || !overview) {
      setCompose(null);
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await composeInsights(repositories, overview);
        if (!cancelled) setCompose(data);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Failed to load insights");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [connected, overview, repositories]);

  if (!connected) {
    return (
      <section className="page insights-page">
        <article className="insights-hero">
          <div className="insights-hero-body">
            <div className="insights-toolbar">
              <div>
                <h1 className="insights-title">Insights</h1>
                <p className="insights-sub">No trends yet</p>
              </div>
              <ButtonLink variant="primary" to="/install">
                <Icon name="github" size={15} /> Connect GitHub
              </ButtonLink>
            </div>
            <p className="insights-lede">
              Connect GitHub so DevRefract can build trust history, security
              posture, and recurring pattern signals across repositories.
            </p>
          </div>
        </article>
      </section>
    );
  }

  if (loading) return <LoadingState label="Loading insights…" />;
  if (error || !overview || !compose) {
    return (
      <ErrorState
        title="Couldn't load insights"
        message={error ?? "Unknown error"}
        onRetry={() => window.location.reload()}
      />
    );
  }

  const { coverage, domains, attention, patterns } = compose;
  const domainTotal =
    domains.security +
    domains.architecture +
    domains.maintenance +
    domains.other;

  const meta = overview.coldStart
    ? `${overview.outcomeCount}/${overview.coldStartN} merges · waiting for honest trends`
    : `${overview.outcomeCount} outcomes · ${supportCountsLine(overview)}`;

  return (
    <section className="page insights-page">
      <div className="insights-toolbar">
        <div>
          <h1 className="insights-title">Insights</h1>
          <p className="insights-sub">{meta}</p>
        </div>
        <p className="insights-hint">No vanity scores — counts and narratives</p>
      </div>

      <article className="insights-surface insights-trust">
        <header className="insights-block-head">
          <h2 className="insights-block-title">Trust over time</h2>
          {!overview.coldStart ? (
            <p className="insights-block-meta mono">{supportCountsLine(overview)}</p>
          ) : null}
        </header>
        {overview.coldStart ? (
          <div className="insights-empty">
            <p className="insights-empty-title">Not enough data yet</p>
            <p className="insights-empty-desc">
              DevRefract needs {overview.coldStartN} complete analyzed merges
              before the confidence line can be honest. You have{" "}
              {overview.outcomeCount}.
            </p>
          </div>
        ) : (
          <div className="insights-trust-chart">
            <ConfidenceLine
              stream={compose.stream}
              coldStart={false}
              height={140}
              period={`${overview.outcomeCount} outcomes`}
            />
          </div>
        )}
      </article>

      <div className="insights-domains" aria-label="Domains">
        {(
          [
            ["security", domains.security, "Security"],
            ["architecture", domains.architecture, "Architecture"],
            ["maintenance", domains.maintenance, "Maintenance"],
          ] as const
        ).map(([key, count, label]) => (
          <article key={key} className="insights-domain">
            <p className="insights-domain-label">{label}</p>
            <p className={`insights-domain-value ${key === "security" && count > 0 ? "warn" : ""}`}>
              {count}
            </p>
            <p className="insights-domain-cap">
              {key === "security"
                ? count === 1
                  ? "attention area"
                  : "attention areas"
                : count === 1
                  ? "area"
                  : "areas"}
            </p>
          </article>
        ))}
      </div>

      <div className="insights-grid">
        <article className="insights-surface">
          <header className="insights-block-head">
            <h2 className="insights-block-title">Attention areas</h2>
            {attention.length > 0 ? (
              <span className="insights-block-badge">{attention.length}</span>
            ) : null}
          </header>
          {attention.length === 0 ? (
            <div className="insights-empty quiet">
              <p>
                {domainTotal === 0
                  ? "No attention areas yet — integrity builds after reviews."
                  : "No open attention narratives across repositories."}
              </p>
            </div>
          ) : (
            <ul className="insights-list" aria-label="Attention areas">
              {attention.slice(0, 12).map((item) => (
                <li key={`${item.repositoryId}-${item.kind}-${item.title}`}>
                  <Link
                    className="insights-row"
                    to={`/repositories/${item.repositoryId}`}
                  >
                    <span className="insights-row-main">
                      <span className="insights-row-title">{item.title}</span>
                      <span className="insights-row-sub">
                        <span className="mono">{item.repoLabel}</span>
                        <span aria-hidden>·</span>
                        <span className="insights-row-detail">{item.detail}</span>
                      </span>
                    </span>
                    <span className="insights-row-end">
                      <span className={domainTone(item.kind)}>
                        {domainLabel(item.kind)}
                      </span>
                      <Icon name="arrow-right" size={12} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </article>

        <article className="insights-surface">
          <header className="insights-block-head">
            <h2 className="insights-block-title">Coverage</h2>
            <Link className="insights-block-link" to="/repositories">
              Repositories <Icon name="arrow-right" size={12} />
            </Link>
          </header>
          <dl className="insights-coverage">
            <div>
              <dt>Repositories</dt>
              <dd>{coverage.repos}</dd>
            </div>
            <div>
              <dt>Protected</dt>
              <dd>{coverage.protected}</dd>
            </div>
            <div>
              <dt>Need attention</dt>
              <dd className={coverage.needsAttention > 0 ? "warn" : undefined}>
                {coverage.needsAttention}
              </dd>
            </div>
            <div>
              <dt>Open findings</dt>
              <dd>{coverage.openFindings}</dd>
            </div>
            <div>
              <dt>Security findings</dt>
              <dd className={coverage.securityFindings > 0 ? "warn" : undefined}>
                {coverage.securityFindings}
              </dd>
            </div>
            <div>
              <dt>Correct-ready</dt>
              <dd className={coverage.correctReady > 0 ? "ok" : undefined}>
                {coverage.correctReady}
              </dd>
            </div>
          </dl>
        </article>
      </div>

      <article className="insights-surface">
        <header className="insights-block-head">
          <h2 className="insights-block-title">Recurring patterns</h2>
          {patterns.length > 0 ? (
            <span className="insights-block-badge">{patterns.length}</span>
          ) : null}
        </header>
        {patterns.length === 0 ? (
          <div className="insights-empty quiet">
            <p>No recurring AI code patterns yet.</p>
          </div>
        ) : (
          <>
            <div className="insights-table-head" aria-hidden>
              <span>Pattern</span>
              <span>Domain</span>
              <span>Count</span>
            </div>
            <ul className="insights-table" aria-label="Recurring patterns">
              {patterns.map((p) => (
                <li key={p.signatureId} className="insights-pattern-row">
                  <span className="insights-pattern-sig mono" title={p.signatureId}>
                    {p.signatureId}
                  </span>
                  <span className={domainTone(p.domain)}>
                    {domainLabel(p.domain)}
                  </span>
                  <span className="insights-pattern-count mono">{p.count}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </article>
    </section>
  );
}
