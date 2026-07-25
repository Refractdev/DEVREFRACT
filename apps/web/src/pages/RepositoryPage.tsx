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
  const highlightInstanceId = searchParams.get("instance");
  const planSectionRef = useRef<HTMLElement | null>(null);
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
    const el = planSectionRef.current;
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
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
      } else {
        setPrepareNote(
          result.reason ??
            "Refract can explain this improvement but cannot safely apply it yet.",
        );
      }
      const ev = await memoryApi.events(repoId).catch(() => ({ events: [] }));
      setEvents(ev.events);
    } catch (e) {
      setPrepareNote(
        e instanceof Error ? e.message : "Prepare failed — try again.",
      );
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

  const metaParts: string[] = [
    protectedRepo ? "Protected" : "Installed",
  ];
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

  return (
    <section className="page repository-page">
      <div className="repository-toolbar">
        <div className="repository-toolbar-main">
          <Link className="repository-back" to="/repositories">
            <Icon
              name="chevron"
              size={13}
              style={{ transform: "rotate(180deg)" }}
            />
            Repositories
          </Link>
          <h1 className="repository-title mono">{fullName}</h1>
          <p className="repository-sub">{metaParts.join(" · ")}</p>
        </div>
        <div className="repository-toolbar-actions">
          <p className="repository-hint">Accept on GitHub</p>
          <ButtonLink variant="default" to="/settings/protection" className="btn-sm">
            <Icon name="settings" size={14} /> Settings
          </ButtonLink>
        </div>
      </div>

      <article className="repository-surface repository-lead">
        <p className="repository-lead-text">
          {integrity?.leadSentence ??
            "Repository integrity and improvement plan. Accepting fixes stays on GitHub."}
        </p>
        {integrity ? (
          <dl className="repository-counts">
            <div>
              <dt>Open findings</dt>
              <dd>{integrity.openFindingCount}</dd>
            </div>
            <div>
              <dt>Correct-ready</dt>
              <dd className={integrity.correctReadyCount > 0 ? "ok" : undefined}>
                {integrity.correctReadyCount}
              </dd>
            </div>
            <div>
              <dt>Security</dt>
              <dd
                className={
                  integrity.securityFindingCount > 0 ? "warn" : undefined
                }
              >
                {integrity.securityFindingCount}
              </dd>
            </div>
            {integrity.analyzedAt ? (
              <div>
                <dt>Plan from</dt>
                <dd className="date">
                  {new Date(integrity.analyzedAt).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                  })}
                </dd>
              </div>
            ) : null}
          </dl>
        ) : (
          <p className="repository-empty-inline">
            Integrity summary unavailable — analysis may not have persisted a
            plan yet.
          </p>
        )}
        {integrity && integrity.unknowns.length > 0 ? (
          <p className="repository-unknowns">
            Unknown: {integrity.unknowns.join("; ")}
          </p>
        ) : null}
      </article>

      <article className="repository-surface">
        <header className="repository-block-head">
          <h2 className="repository-block-title">Attention areas</h2>
          {integrity && integrity.attentionAreas.length > 0 ? (
            <span className="repository-block-badge">
              {integrity.attentionAreas.length}
            </span>
          ) : null}
        </header>
        {!integrity || integrity.attentionAreas.length === 0 ? (
          <div className="repository-empty quiet">
            <p>
              {integrity
                ? "No open attention areas from stored instances."
                : "Attention areas appear after analysis persists integrity."}
            </p>
          </div>
        ) : (
          <ul className="repository-list" aria-label="Attention areas">
            {integrity.attentionAreas.map((area) => (
              <li key={area.kind} className="repository-attention">
                <div className="repository-attention-top">
                  <span className="repository-attention-title">{area.title}</span>
                  <span className={domainTone(area.kind)}>
                    {domainLabel(area.kind)}
                  </span>
                </div>
                <p className="repository-attention-detail">{area.detail}</p>
                <p className="repository-attention-meta">
                  {area.requiresManualAction
                    ? "Manual / Advise"
                    : "May include Correct-ready"}
                  {typeof area.confidence === "number"
                    ? ` · min confidence ${area.confidence}%`
                    : ""}
                </p>
                {area.uncertainties.length > 0 ? (
                  <p className="repository-attention-meta">
                    Uncertainty: {area.uncertainties.join("; ")}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </article>

      <article className="repository-surface" ref={planSectionRef}>
        <header className="repository-block-head">
          <h2 className="repository-block-title">Improvement plan</h2>
          {plan ? (
            <span className="repository-block-meta">
              risk {plan.overallRisk} · {plan.overallConfidence}%
            </span>
          ) : null}
        </header>
        {highlightInstanceId ? (
          <p className="repository-plan-meta" data-instance-deep-link={highlightInstanceId}>
            Deep link: highlighting steps for instance{" "}
            <code>{highlightInstanceId}</code>
            {highlightedStepIds.size === 0
              ? " (no matching plan step yet — open after analysis)."
              : "."}
          </p>
        ) : null}
        {!plan ? (
          <div className="repository-empty quiet">
            <p>
              No improvement plan stored yet. After the next PR analysis,
              ordered steps will appear here.
            </p>
          </div>
        ) : (
          <div className="repository-plan">
            <p className="repository-plan-summary">{plan.summary}</p>
            {plan.domains.length > 0 ? (
              <p className="repository-plan-meta">
                Domains: {plan.domains.join(", ")}
              </p>
            ) : null}
            {plan.evidence.uncertainties.length > 0 ? (
              <p className="repository-plan-meta">
                Uncertainties: {plan.evidence.uncertainties.join("; ")}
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
                  data-instance-ids={step.instanceIds.join(",")}
                >
                  <div className="repository-step-top">
                    <span className="repository-step-title">
                      {step.order}. {step.title}
                    </span>
                    <span className="repository-step-badges">
                      <span className="repository-step-act">{step.act}</span>
                      <span className="repository-step-risk">
                        risk {step.risk}
                      </span>
                    </span>
                  </div>
                  <p className="repository-step-desc">{step.description}</p>
                  <p className="repository-step-meta">{step.recommendedAction}</p>
                  {step.affectedFiles.length > 0 ? (
                    <p className="repository-step-meta mono">
                      {step.affectedFiles.slice(0, 6).join(", ")}
                      {step.affectedFiles.length > 6 ? "…" : ""}
                    </p>
                  ) : null}
                  {step.evidence.supportingEvidence.length > 0 ? (
                    <p className="repository-step-meta">
                      Evidence:{" "}
                      {step.evidence.supportingEvidence.slice(0, 2).join("; ")}
                    </p>
                  ) : null}
                  {step.cannotPrepareReason ? (
                    <p className="repository-step-meta">{step.cannotPrepareReason}</p>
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
                <p className="repository-step-meta mono">
                  Modified:{" "}
                  {preview.files
                    .filter((f) => f.kind === "modify")
                    .map((f) => f.path)
                    .join(", ") || "—"}
                </p>
                <p className="repository-step-meta mono">
                  Created:{" "}
                  {preview.files
                    .filter((f) => f.kind === "create")
                    .map((f) => f.path)
                    .join(", ") || "—"}
                </p>
                {preview.validationRequirements.length > 0 ? (
                  <p className="repository-step-meta">
                    Validation: {preview.validationRequirements.join(", ")}
                  </p>
                ) : null}
                <p className="repository-step-meta">{preview.acceptHint}</p>
              </div>
            ) : null}

            <p className="repository-foot-hint">
              Approval and apply stay on GitHub Checks — this page explains and
              prepares.
            </p>
          </div>
        )}
      </article>

      <div className="repository-grid">
        <article className="repository-surface">
          <header className="repository-block-head">
            <h2 className="repository-block-title">Activity</h2>
            <Link className="repository-block-link" to="/pull-requests">
              Pull requests <Icon name="arrow-right" size={12} />
            </Link>
          </header>
          {compose.stream.length === 0 && overview?.coldStart !== false ? (
            <div className="repository-empty quiet">
              <p>
                No confidence outcomes yet for this repository. Open PRs are
                reviewed on GitHub Checks.
              </p>
            </div>
          ) : (
            <>
              <div className="repository-trust-chart">
                <ConfidenceLine
                  stream={compose.stream}
                  coldStart={overview?.coldStart ?? compose.stream.length < 3}
                  height={110}
                  period={
                    compose.stream.length === 0
                      ? undefined
                      : `${compose.stream.length} · ${caught} caught · ${shipped} shipped`
                  }
                />
              </div>
              {compose.stream.length > 0 ? (
                <ul className="repository-outcomes" aria-label="Outcomes">
                  {compose.stream.slice(0, 8).map((item) => (
                    <VerdictRow key={item.id} item={item} />
                  ))}
                </ul>
              ) : null}
            </>
          )}
          {events.length > 0 ? (
            <div className="repository-events">
              <p className="repository-events-label">Recent events</p>
              <ul className="repository-list">
                {events.slice(0, 8).map((ev) => (
                  <li key={ev.id} className="repository-event">
                    <span className="repository-event-summary">{ev.summary}</span>
                    <span className="repository-event-date mono">
                      {new Date(ev.createdAt).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </article>

        <div className="repository-side">
          <article className="repository-surface">
            <header className="repository-block-head">
              <h2 className="repository-block-title">Patterns</h2>
              {patterns.length > 0 ? (
                <span className="repository-block-badge">{patterns.length}</span>
              ) : null}
            </header>
            {patterns.length === 0 ? (
              <div className="repository-empty quiet">
                <p>No caught or shipped patterns yet for this repository.</p>
              </div>
            ) : (
              <ul className="repository-patterns" aria-label="Patterns">
                {patterns.map((p) => (
                  <li key={p.signatureId} className="repository-pattern">
                    <span
                      className="repository-pattern-sig mono"
                      title={p.signatureId}
                    >
                      {p.signatureId}
                    </span>
                    <span className={domainTone(p.domain)}>
                      {domainLabel(p.domain)}
                    </span>
                    <span className="repository-pattern-count mono">
                      {p.count}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </article>

          <article className="repository-surface">
            <header className="repository-block-head">
              <h2 className="repository-block-title">Protection</h2>
              <Link className="repository-block-link" to="/settings/protection">
                Settings <Icon name="arrow-right" size={12} />
              </Link>
            </header>
            <dl className="repository-protection">
              <div>
                <dt>Status</dt>
                <dd className={protectedRepo ? "ok" : undefined}>
                  {protectedRepo ? "Required check enabled" : "Installed"}
                </dd>
              </div>
              <div>
                <dt>Strictness</dt>
                <dd className="mono">{mergeChecks?.posture ?? repo.posture}</dd>
              </div>
            </dl>
            {mergeChecks ? (
              <p className="repository-protection-hint">
                {mergeChecks.requireCheckHint}
              </p>
            ) : null}
          </article>
        </div>
      </div>
    </section>
  );
}
