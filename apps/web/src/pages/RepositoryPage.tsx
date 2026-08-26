import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import type {
  MemoryChangeSetPreview,
  MemoryMergeChecks,
  MemoryOverview,
  MemoryRepository,
  MemoryRepositoryEvent,
  MemoryRepositoryIntegrity,
} from "@devrefract/shared";
import { ConfidenceLine } from "../components/ConfidenceLine";
import { VerdictRow } from "../components/VerdictRow";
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
import { Button, ButtonLink } from "../components/ui/Button";
import { Icon } from "../components/ui/Icon";
import {
  domainLabel,
  patternDomain,
  type PatternDomain,
} from "../lib/composeInsights";
import {
  composeOverviewStream,
  type ActivityItem,
  type OverviewCompose,
} from "../lib/composeOverview";
import { memoryApi } from "../lib/memoryApi";
import { useToast } from "../lib/ToastContext";

function domainTone(domain: PatternDomain | string): string {
  if (domain === "security") return "ins-domain-tone warn";
  if (domain === "architecture") return "ins-domain-tone";
  if (domain === "maintenance") return "ins-domain-tone muted";
  return "ins-domain-tone muted";
}

function attentionLabel(attention: MemoryRepository["attention"]): string | null {
  if (attention === "corrections_ready") return "Fix ready";
  if (attention === "needs_judgment") return "Needs judgment";
  return null;
}

function patternsFromStream(stream: ActivityItem[]) {
  const counts = new Map<string, number>();
  for (const row of stream) {
    if (row.polarity === "neutral") continue;
    counts.set(row.signatureId, (counts.get(row.signatureId) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([signatureId, count]) => ({
      signatureId,
      count,
      domain: patternDomain(signatureId),
    }));
}

export function RepositoryPage({
  repositories,
  overview,
}: {
  repositories: MemoryRepository[];
  overview: MemoryOverview | null;
}) {
  const { repoId = "" } = useParams();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const highlightInstanceId = searchParams.get("instance");
  const planSectionRef = useRef<HTMLDivElement | null>(null);
  const repo = repositories.find((r) => r.id === repoId) ?? null;
  const [compose, setCompose] = useState<OverviewCompose | null>(null);
  const [mergeChecks, setMergeChecks] = useState<MemoryMergeChecks | null>(null);
  const [integrity, setIntegrity] = useState<MemoryRepositoryIntegrity | null>(
    null,
  );
  const [events, setEvents] = useState<MemoryRepositoryEvent[]>([]);
  const [preview, setPreview] = useState<MemoryChangeSetPreview | null>(null);
  const [prepareNote, setPrepareNote] = useState<string | null>(null);
  const [preparingStepId, setPreparingStepId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!repoId) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      setPreview(null);
      setPrepareNote(null);
      try {
        const [data, checks, integ, ev] = await Promise.all([
          composeOverviewStream(repositories, repoId),
          memoryApi.mergeChecks(repoId).catch(() => null),
          memoryApi.integrity(repoId).catch(() => null),
          memoryApi.events(repoId).catch(() => ({ events: [] })),
        ]);
        if (!cancelled) {
          setCompose(data);
          setMergeChecks(checks);
          setIntegrity(integ);
          setEvents(ev.events);
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Failed to load repository");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [repoId, repositories]);

  const patterns = useMemo(
    () => (compose ? patternsFromStream(compose.stream) : []),
    [compose],
  );

  const highlightedStepIds = useMemo(() => {
    if (!highlightInstanceId || !integrity?.latestPlan) return new Set<string>();
    return new Set(
      integrity.latestPlan.steps
        .filter((s) => s.instanceIds.includes(highlightInstanceId))
        .map((s) => s.id),
    );
  }, [highlightInstanceId, integrity]);

  useEffect(() => {
    if (!highlightInstanceId || loading) return;
    planSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [highlightInstanceId, loading, highlightedStepIds]);

  async function prepareStep(stepId: string) {
    setPreparingStepId(stepId);
    setPrepareNote(null);
    setPreview(null);
    try {
      const result = await memoryApi.preparePlanStep(repoId, stepId);
      if (result.prepared && result.preview) {
        setPreview(result.preview);
        setPrepareNote(
          "ChangeSet prepared for GitHub Accept. Web does not apply code.",
        );
        toast({ tone: "success", message: "ChangeSet prepared" });
      } else {
        const reason =
          result.reason ??
          "Refract can explain this improvement but cannot safely apply it yet.";
        setPrepareNote(reason);
        toast({ tone: "warning", message: reason });
      }
      const ev = await memoryApi.events(repoId).catch(() => ({ events: [] }));
      setEvents(ev.events);
    } catch (e) {
      const message =
        e instanceof Error ? e.message : "Prepare failed — try again.";
      setPrepareNote(message);
      toast({ tone: "error", message });
    } finally {
      setPreparingStepId(null);
    }
  }

  if (!repo) {
    return (
      <ErrorState
        title="Repository not found"
        message="This repository is not in your connected set."
        hint="Return to Repositories or connect GitHub."
      />
    );
  }

  if (loading) return <LoadingState label="Loading repository…" />;
  if (error || !compose) {
    return (
      <ErrorState
        title="Couldn't load repository"
        message={error ?? "Unknown error"}
        onRetry={() => window.location.reload()}
      />
    );
  }

  const protectedRepo =
    mergeChecks?.installState === "enforced" ||
    repo.installState === "enforced";
  const attention = attentionLabel(repo.attention);
  const plan = integrity?.latestPlan ?? null;
  const fullName = `${repo.ownerLogin}/${repo.name}`;

  const metaParts: string[] = [protectedRepo ? "Protected" : "Installed"];
  if (attention) metaParts.push(attention);
  metaParts.push(
    `${repo.openPrCount} open PR${repo.openPrCount === 1 ? "" : "s"}`,
  );
  if (integrity && integrity.securityFindingCount > 0) {
    metaParts.push(
      `${integrity.securityFindingCount} security finding${
        integrity.securityFindingCount === 1 ? "" : "s"
      }`,
    );
  }

  const caught = compose.stream.filter((r) => r.polarity === "avoided").length;
  const shipped = compose.stream.filter((r) => r.polarity === "shipped").length;
  const analyzed =
    integrity?.analyzedAt &&
    new Date(integrity.analyzedAt).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });

  return (
    <section className="page repository-page">
      <header className="page-toolbar">
        <div>
          <Link className="repository-back" to="/repositories">
            <Icon
              name="chevron"
              size={13}
              style={{ transform: "rotate(180deg)" }}
            />
            Repositories
          </Link>
          <h1 className="page-title mono">{fullName}</h1>
          <p className="page-sub">{metaParts.join(" · ")}</p>
        </div>
        <div className="repository-toolbar-actions">
          <p className="page-hint">Accept on GitHub</p>
          <ButtonLink
            variant="default"
            to="/settings/protection"
            className="btn-sm"
          >
            <Icon name="settings" size={14} /> Settings
          </ButtonLink>
        </div>
      </header>

      <Card>
        <CardHeader title="Integrity" meta={analyzed || undefined} />
        <CardBody>
          <p className="repository-lead-text">
            {integrity?.leadSentence ??
              "Integrity and improvement plan appear after analysis. Accept stays on GitHub."}
          </p>
          {integrity ? (
            <div className="insights-metrics">
              <div className="ui-stat">
                <p className="ui-stat-value">{integrity.openFindingCount}</p>
                <p className="ui-stat-cap">open findings</p>
              </div>
              <div className="ui-stat">
                <p className="ui-stat-value">{integrity.correctReadyCount}</p>
                <p className="ui-stat-cap">correct-ready</p>
              </div>
              <div className="ui-stat">
                <p
                  className={
                    integrity.securityFindingCount > 0
                      ? "ui-stat-value warn"
                      : "ui-stat-value"
                  }
                >
                  {integrity.securityFindingCount}
                </p>
                <p className="ui-stat-cap">security</p>
              </div>
            </div>
          ) : (
            <p className="page-sub">
              No integrity summary yet — waiting on analysis.
            </p>
          )}
          {integrity && integrity.unknowns.length > 0 ? (
            <p className="repository-unknowns">
              Unknown: {integrity.unknowns.join("; ")}
            </p>
          ) : null}
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Attention areas"
          meta={
            integrity && integrity.attentionAreas.length > 0
              ? integrity.attentionAreas.length
              : undefined
          }
        />
        {!integrity || integrity.attentionAreas.length === 0 ? (
          <CardEmpty>
            {integrity
              ? "No open attention areas."
              : "Attention areas appear after analysis."}
          </CardEmpty>
        ) : (
          <CardBody className="flush">
            <ul className="ui-list">
              {integrity.attentionAreas.map((area) => (
                <li key={area.kind} className="repo-attention">
                  <div className="repo-attention-top">
                    <span className="ui-row-title">{area.title}</span>
                    <span className={domainTone(area.kind)}>
                      {domainLabel(area.kind)}
                    </span>
                  </div>
                  <p className="repo-attention-detail">{area.detail}</p>
                  <p className="ui-row-meta">
                    {area.requiresManualAction
                      ? "Manual / Advise"
                      : "May include Correct-ready"}
                    {typeof area.confidence === "number"
                      ? ` · min confidence ${area.confidence}%`
                      : ""}
                  </p>
                </li>
              ))}
            </ul>
          </CardBody>
        )}
      </Card>

      <div ref={planSectionRef}>
        <Card>
          <CardHeader
            title="Improvement plan"
            meta={
              plan
                ? `risk ${plan.overallRisk} · ${plan.overallConfidence}%`
                : undefined
            }
          />
          {highlightInstanceId ? (
            <p className="repository-plan-meta repository-plan-banner">
              Highlighting steps for instance{" "}
              <code>{highlightInstanceId}</code>
              {highlightedStepIds.size === 0
                ? " — no matching step yet."
                : "."}
            </p>
          ) : null}
          {!plan ? (
            <CardEmpty>
              No plan yet. Ordered steps appear after the next PR analysis.
            </CardEmpty>
          ) : (
            <CardBody>
              <p className="repository-plan-summary">{plan.summary}</p>
              {plan.domains.length > 0 ? (
                <p className="repository-plan-meta">
                  Domains: {plan.domains.join(", ")}
                </p>
              ) : null}
              <ol className="repository-steps">
                {plan.steps.map((step) => (
                  <li
                    key={step.id}
                    id={`instance-step-${step.id}`}
                    className={
                      highlightedStepIds.has(step.id)
                        ? "repository-step repository-step-highlight"
                        : "repository-step"
                    }
                  >
                    <div className="repository-step-top">
                      <span className="repository-step-title">
                        {step.order}. {step.title}
                      </span>
                      <span className="repository-step-badges">
                        <span className="repository-step-act">{step.act}</span>
                        <span>risk {step.risk}</span>
                      </span>
                    </div>
                    <p className="repository-step-desc">{step.description}</p>
                    <p className="repository-step-meta">
                      {step.recommendedAction}
                    </p>
                    {step.affectedFiles.length > 0 ? (
                      <p className="repository-step-meta mono">
                        {step.affectedFiles.slice(0, 6).join(", ")}
                        {step.affectedFiles.length > 6 ? "…" : ""}
                      </p>
                    ) : null}
                    <div className="repository-step-actions">
                      {step.canPrepare ? (
                        <Button
                          variant="primary"
                          className="btn-sm"
                          disabled={preparingStepId === step.id}
                          onClick={() => void prepareStep(step.id)}
                        >
                          {preparingStepId === step.id
                            ? "Preparing…"
                            : "Prepare ChangeSet"}
                        </Button>
                      ) : (
                        <span className="repository-step-meta">
                          Explain-only — no safe packaged Correct yet.
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
              {prepareNote ? (
                <p className="repository-prepare-note">{prepareNote}</p>
              ) : null}
              {preview ? (
                <div className="repository-preview">
                  <h3 className="repository-preview-title">Prepared ChangeSet</h3>
                  <p className="repository-step-desc">{preview.summary}</p>
                  <p className="repository-step-meta">
                    Confidence {preview.confidence}% · {preview.riskNote}
                  </p>
                  <p className="repository-step-meta">{preview.acceptHint}</p>
                </div>
              ) : null}
            </CardBody>
          )}
          {plan ? (
            <CardFooter>
              <p className="page-hint">
                Approval and apply stay on GitHub Checks.
              </p>
            </CardFooter>
          ) : null}
        </Card>
      </div>

      <div className="overview-grid">
        <Card>
          <CardHeader
            title="Activity"
            action={
              <Link className="ui-card-link" to="/pull-requests">
                PRs <Icon name="arrow-right" size={12} />
              </Link>
            }
          />
          {compose.stream.length === 0 ? (
            <CardEmpty>
              No review outcomes yet. Open PRs are reviewed on GitHub Checks.
            </CardEmpty>
          ) : (
            <CardBody>
              <div className="chart-in-card">
                <ConfidenceLine
                  stream={compose.stream}
                  coldStart={overview?.coldStart ?? compose.stream.length < 3}
                  height={88}
                  period={`${caught} caught · ${shipped} shipped`}
                />
              </div>
              <ul className="repository-outcomes">
                {compose.stream.slice(0, 8).map((item) => (
                  <VerdictRow key={item.id} item={item} />
                ))}
              </ul>
            </CardBody>
          )}
          {events.length > 0 ? (
            <CardBody className="flush">
              <DataList>
                {events.slice(0, 8).map((ev) => (
                  <DataRow key={ev.id}>
                    <DataRowMain>
                      <DataRowTitle>{ev.summary}</DataRowTitle>
                    </DataRowMain>
                    <DataRowTrail>
                      <span className="mono">
                        {new Date(ev.createdAt).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                    </DataRowTrail>
                  </DataRow>
                ))}
              </DataList>
            </CardBody>
          ) : null}
        </Card>

        <div className="repository-side">
          <Card>
            <CardHeader
              title="Patterns"
              meta={patterns.length > 0 ? patterns.length : undefined}
            />
            {patterns.length === 0 ? (
              <CardEmpty>No caught or shipped patterns yet.</CardEmpty>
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

          <Card>
            <CardHeader
              title="Protection"
              action={
                <Link className="ui-card-link" to="/settings/protection">
                  Settings <Icon name="arrow-right" size={12} />
                </Link>
              }
            />
            <CardBody className="flush">
              <DataList>
                <DataRow>
                  <DataRowTitle>Status</DataRowTitle>
                  <DataRowTrail>
                    {protectedRepo ? "Required check" : "Installed"}
                  </DataRowTrail>
                </DataRow>
                <DataRow>
                  <DataRowTitle>Strictness</DataRowTitle>
                  <DataRowTrail>
                    <span className="mono">
                      {mergeChecks?.posture ?? repo.posture}
                    </span>
                  </DataRowTrail>
                </DataRow>
              </DataList>
            </CardBody>
            {mergeChecks ? (
              <CardFooter>
                <p className="page-hint">{mergeChecks.requireCheckHint}</p>
              </CardFooter>
            ) : null}
          </Card>
        </div>
      </div>
    </section>
  );
}
