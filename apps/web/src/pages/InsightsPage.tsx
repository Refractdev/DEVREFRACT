import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { MemoryOverview, MemoryRepository } from "@devrefract/shared";
import { ConfidenceLine } from "../components/ConfidenceLine";
import { ErrorState, LoadingState } from "../components/StateBlock";
import {
  Card,
  CardBody,
  CardEmpty,
  CardHeader,
} from "../components/ui/Card";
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
      <section className="page insights-stack">
        <header className="page-toolbar">
          <div>
            <h1 className="page-title">Insights</h1>
            <p className="page-sub">No trends yet</p>
          </div>
          <ButtonLink variant="primary" to="/install">
            <Icon name="github" size={15} /> Connect GitHub
          </ButtonLink>
        </header>
        <Card>
          <CardHeader title="Trust" />
          <CardEmpty
            action={
              <ButtonLink variant="primary" to="/install">
                Connect GitHub
              </ButtonLink>
            }
          >
            Connect GitHub to build review history, security posture, and
            recurring patterns.
          </CardEmpty>
        </Card>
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
  const meta = overview.coldStart
    ? `${overview.outcomeCount}/${overview.coldStartN} merges · waiting for honest trends`
    : `${overview.outcomeCount} outcomes · ${supportCountsLine(overview)}`;

  return (
    <section className="page insights-stack">
      <header className="page-toolbar">
        <div>
          <h1 className="page-title">Insights</h1>
          <p className="page-sub">{meta}</p>
        </div>
      </header>

      <Card>
        <CardHeader
          title="Trust over time"
          meta={
            overview.coldStart
              ? `${overview.outcomeCount}/${overview.coldStartN}`
              : supportCountsLine(overview)
          }
        />
        {overview.coldStart ? (
          <CardEmpty>
            Needs {overview.coldStartN} complete analyzed merges before the
            chart can be honest. You have {overview.outcomeCount}.
          </CardEmpty>
        ) : (
          <CardBody>
            <div className="ui-stat">
              <p className="ui-stat-value">{overview.avoided}</p>
              <p className="ui-stat-cap">
                caught · {overview.shipped} shipped
                {overview.neutral > 0 ? ` · ${overview.neutral} skipped` : ""}
              </p>
            </div>
            <div className="chart-in-card">
              <ConfidenceLine
                stream={compose.stream}
                coldStart={false}
                height={140}
                period={`${overview.outcomeCount} outcomes`}
              />
            </div>
          </CardBody>
        )}
      </Card>

      <div className="insights-metrics">
        {(
          [
            ["security", domains.security, "Security", "attention areas"],
            ["architecture", domains.architecture, "Architecture", "areas"],
            ["maintenance", domains.maintenance, "Maintenance", "areas"],
          ] as const
        ).map(([key, count, label, cap]) => (
          <Card key={key}>
            <CardHeader title={label} />
            <CardBody>
              <div className="ui-stat">
                <p
                  className={
                    key === "security" && count > 0
                      ? "ui-stat-value warn"
                      : "ui-stat-value"
                  }
                >
                  {count}
                </p>
                <p className="ui-stat-cap">{cap}</p>
              </div>
            </CardBody>
          </Card>
        ))}
      </div>

      <div className="overview-grid">
        <Card>
          <CardHeader
            title="Attention areas"
            meta={attention.length > 0 ? attention.length : undefined}
          />
          {attention.length === 0 ? (
            <CardEmpty>
              No open attention narratives across repositories.
            </CardEmpty>
          ) : (
            <CardBody className="flush">
              <DataList>
                {attention.slice(0, 12).map((item) => (
                  <DataRow
                    key={`${item.repositoryId}-${item.kind}-${item.title}`}
                    to={`/repositories/${item.repositoryId}`}
                  >
                    <DataRowMain>
                      <DataRowTitle>{item.title}</DataRowTitle>
                      <DataRowMeta>
                        <span className="mono">{item.repoLabel}</span>
                        {item.detail ? ` · ${item.detail}` : ""}
                      </DataRowMeta>
                    </DataRowMain>
                    <DataRowTrail>
                      <span className={domainTone(item.kind)}>
                        {domainLabel(item.kind)}
                      </span>
                    </DataRowTrail>
                  </DataRow>
                ))}
              </DataList>
            </CardBody>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Coverage"
            action={
              <Link className="ui-card-link" to="/repositories">
                Repos <Icon name="arrow-right" size={12} />
              </Link>
            }
          />
          <CardBody className="flush">
            <DataList>
              <DataRow>
                <DataRowTitle>Repositories</DataRowTitle>
                <DataRowTrail>
                  <span className="mono">{coverage.repos}</span>
                </DataRowTrail>
              </DataRow>
              <DataRow>
                <DataRowTitle>Protected</DataRowTitle>
                <DataRowTrail>
                  <span className="mono">{coverage.protected}</span>
                </DataRowTrail>
              </DataRow>
              <DataRow>
                <DataRowTitle>Need attention</DataRowTitle>
                <DataRowTrail>
                  <span className="mono">{coverage.needsAttention}</span>
                </DataRowTrail>
              </DataRow>
              <DataRow>
                <DataRowTitle>Open findings</DataRowTitle>
                <DataRowTrail>
                  <span className="mono">{coverage.openFindings}</span>
                </DataRowTrail>
              </DataRow>
              <DataRow>
                <DataRowTitle>Security findings</DataRowTitle>
                <DataRowTrail>
                  <span className="mono">{coverage.securityFindings}</span>
                </DataRowTrail>
              </DataRow>
              <DataRow>
                <DataRowTitle>Correct-ready</DataRowTitle>
                <DataRowTrail>
                  <span className="mono">{coverage.correctReady}</span>
                </DataRowTrail>
              </DataRow>
            </DataList>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Recurring patterns"
          meta={patterns.length > 0 ? patterns.length : undefined}
        />
        {patterns.length === 0 ? (
          <CardEmpty>No recurring patterns yet.</CardEmpty>
        ) : (
          <CardBody className="flush">
            <DataList>
              {patterns.map((p) => (
                <DataRow key={p.signatureId}>
                  <DataRowMain>
                    <DataRowTitle mono>{p.signatureId}</DataRowTitle>
                    <DataRowMeta>{domainLabel(p.domain)}</DataRowMeta>
                  </DataRowMain>
                  <DataRowTrail>
                    <span className="mono">{p.count}</span>
                  </DataRowTrail>
                </DataRow>
              ))}
            </DataList>
          </CardBody>
        )}
      </Card>
    </section>
  );
}
