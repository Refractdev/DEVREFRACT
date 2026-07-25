import { useEffect, useState } from "react";
import type { MemoryOverview, MemoryRepository } from "@devrefract/shared";
import { LoadingState, ErrorState } from "../../components/StateBlock";
import { ButtonLink } from "../../components/ui/Button";
import { memoryApi } from "../../lib/memoryApi";
import { useSession } from "../../lib/SessionContext";

/** First meaningful screen after connecting repos. */
export function InstallDemoPage() {
  const { session } = useSession();
  const [overview, setOverview] = useState<MemoryOverview | null>(null);
  const [repos, setRepos] = useState<MemoryRepository[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [ov, r] = await Promise.all([
          memoryApi.overview(),
          memoryApi.repositories(),
        ]);
        if (!cancelled) {
          setOverview(ov);
          setRepos(r.repositories);
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Couldn't load your data");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const watched =
    session?.selectedRepos[0] ??
    (repos[0] ? `${repos[0].ownerLogin}/${repos[0].name}` : null);

  const attentionRepo = repos.find(
    (r) =>
      r.attention === "corrections_ready" || r.attention === "needs_judgment",
  );

  return (
    <div className="gate">
      <div className="gate-card" style={{ width: "min(100%, 32rem)" }}>
        <p className="gate-brand">READY</p>
        <h1>
          {watched
            ? `DevRefract is now watching ${watched}`
            : "You're set up"}
        </h1>
        <p className="lede">
          Open a pull request and DevRefract will publish a check within seconds.
          Accept fixes on GitHub — not here.
        </p>

        {loading ? <LoadingState label="Checking status…" /> : null}
        {error ? <ErrorState title="Couldn't load status" message={error} /> : null}

        {!loading && !error && overview ? (
          <div className="demo-verdict settle">
            {attentionRepo ? (
              <p className="muted">
                <span className="mono">
                  {attentionRepo.ownerLogin}/{attentionRepo.name}
                </span>{" "}
                currently has{" "}
                {attentionRepo.attention === "corrections_ready"
                  ? "a fix ready"
                  : "items that need judgment"}{" "}
                — open the pull request on GitHub.
              </p>
            ) : overview.coldStart ? (
              <p className="muted">
                First analysis will appear on your next open pull request. Trends
                unlock after {overview.coldStartN} complete merges (
                {overview.outcomeCount} so far).
              </p>
            ) : (
              <p className="muted">{overview.leadSentence}</p>
            )}
          </div>
        ) : null}

        <div className="gate-actions" style={{ marginTop: "1.5rem" }}>
          <ButtonLink variant="primary" to="/">
            Go to Overview
          </ButtonLink>
          <ButtonLink variant="ghost" to="/install/repos">
            Add repositories
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
