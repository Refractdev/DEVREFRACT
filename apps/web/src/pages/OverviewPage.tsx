import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { MemoryOverview, MemoryRepository } from "@devrefract/shared";
import { ConfidenceLine } from "../components/ConfidenceLine";
import { ErrorState, LoadingState } from "../components/StateBlock";
import {
  Card,
  CardBody,
  CardEmpty,
  CardFooter,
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
        <header className="page-toolbar">
          <div>
            <h1 className="page-title">Overview</h1>
            <p className="page-sub">Signed in as {handle}</p>
          </div>
          <ButtonLink variant="primary" to="/install">
            <Icon name="github" size={15} /> Connect GitHub
          </ButtonLink>
        </header>
        <Card>
          <CardHeader title="Get started" />
          <CardEmpty
            action={
              <ButtonLink variant="primary" to="/install">
                Install GitHub App
              </ButtonLink>
            }
          >
            Install the GitHub App and pick repositories so Refract can review
            pull requests. Accept stays on GitHub.
          </CardEmpty>
        </Card>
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
  const recent = compose.stream.slice(0, 8);
  const enforced = repositories.filter((r) => r.installState === "enforced");
  const firstAttention = attention[0];

  const status =
    attention.length > 0
      ? `${attention.length} repositor${attention.length === 1 ? "y" : "ies"} need attention`
      : overview.coldStart
        ? `${overview.outcomeCount}/${overview.coldStartN} reviews — waiting on honest trends`
        : `${repositories.length} connected · ${enforced.length} protected`;

  return (
    <section className="page overview">
      <header className="page-toolbar">
        <div>
          <h1 className="page-title">Overview</h1>
          <p className="page-sub">{status}</p>
        </div>
        {attention.length > 0 && firstAttention ? (
          <ButtonLink
            variant="primary"
            to={`/repositories/${firstAttention.id}`}
          >
            View findings
          </ButtonLink>
        ) : (
          <ButtonLink variant="default" to="/pull-requests">
            Pull requests
          </ButtonLink>
        )}
      </header>

      <div className="overview-grid">
        <Card>
          <CardHeader
            title="Needs attention"
            meta={attention.length > 0 ? attention.length : undefined}
            action={
              <Link className="ui-card-link" to="/repositories">
                Repos <Icon name="arrow-right" size={12} />
              </Link>
            }
          />
          {attention.length === 0 ? (
            <CardEmpty>Nothing needs you right now.</CardEmpty>
          ) : (
            <CardBody className="flush">
              <DataList>
                {attention.map((repo) => (
                  <DataRow key={repo.id} to={`/repositories/${repo.id}`}>
                    <DataRowMain>
                      <DataRowTitle mono>
                        {repo.ownerLogin}/{repo.name}
                      </DataRowTitle>
                      <DataRowMeta>
                        {repo.openPrCount > 0
                          ? `${repo.openPrCount} open PR${repo.openPrCount === 1 ? "" : "s"}`
                          : "No open PRs"}
                      </DataRowMeta>
                    </DataRowMain>
                    <DataRowTrail>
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
                    </DataRowTrail>
                  </DataRow>
                ))}
              </DataList>
            </CardBody>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Recent"
            action={
              <Link className="ui-card-link" to="/pull-requests">
                View all <Icon name="arrow-right" size={12} />
              </Link>
            }
          />
          {recent.length === 0 ? (
            <CardEmpty>
              No review history yet. Open a pull request to start.
            </CardEmpty>
          ) : (
            <CardBody className="flush">
              <DataList aria-label="Recent">
                {recent.map((item) => {
                  const date = new Date(item.mergedAt).toLocaleDateString(
                    undefined,
                    { month: "short", day: "numeric" },
                  );
                  return (
                    <DataRow
                      key={item.id}
                      to={`/repositories/${item.repositoryId}`}
                    >
                      <DataRowMain>
                        <DataRowTitle mono>{item.repoLabel}</DataRowTitle>
                        <DataRowMeta>{item.signatureId}</DataRowMeta>
                      </DataRowMain>
                      <DataRowTrail>
                        <span className={polarityTone(item.polarity)}>
                          {polarityLabel(item.polarity)}
                        </span>
                        <span className="mono">{date}</span>
                      </DataRowTrail>
                    </DataRow>
                  );
                })}
              </DataList>
            </CardBody>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Trust"
            meta={
              overview.coldStart
                ? `${overview.outcomeCount}/${overview.coldStartN}`
                : `${overview.outcomeCount} outcomes`
            }
            action={
              <Link className="ui-card-link" to="/insights">
                Insights <Icon name="arrow-right" size={12} />
              </Link>
            }
          />
          {overview.coldStart ? (
            <CardEmpty>
              Quiet until {overview.coldStartN} complete merges can make the
              trend honest.
            </CardEmpty>
          ) : (
            <CardBody>
              <div className="ui-stat">
                <p className="ui-stat-value">{overview.avoided}</p>
                <p className="ui-stat-cap">
                  caught · {overview.shipped} shipped
                </p>
              </div>
              <div className="chart-in-card">
                <ConfidenceLine
                  stream={compose.stream}
                  coldStart={false}
                  showLegend
                  period={`${overview.outcomeCount} outcomes`}
                  height={88}
                />
              </div>
            </CardBody>
          )}
          <CardFooter>
            <p className="page-hint">
              {enforced.length}/{repositories.length} repos claim a required
              check.
            </p>
          </CardFooter>
        </Card>
      </div>
    </section>
  );
}
