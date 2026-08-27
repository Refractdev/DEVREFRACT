import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AuthLayout } from "../../components/AuthLayout";
import { Button, ButtonLink } from "../../components/ui/Button";
import { useToast } from "../../lib/ToastContext";
import { ErrorState, LoadingState } from "../../components/StateBlock";
import { useSession } from "../../lib/SessionContext";
import {
  memoryApi,
  type GithubInstallationRepo,
  type GithubInstallationSummary,
} from "../../lib/memoryApi";

/** Safe in-app return path after managing repos from Settings (etc.). */
function safeReturnTo(raw: string | null): string | null {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return null;
  if (raw.startsWith("/install")) return null;
  return raw;
}

/** Choose repositories from the real GitHub App installation. */
export function InstallPickPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = safeReturnTo(searchParams.get("returnTo"));
  const fromSettings = Boolean(returnTo?.startsWith("/settings"));
  const { session, setSession } = useSession();
  const { toast } = useToast();

  const [installations, setInstallations] = useState<
    GithubInstallationSummary[]
  >([]);
  const [installationId, setInstallationId] = useState<number | null>(
    session?.githubInstallationId ?? null,
  );
  const [repos, setRepos] = useState<GithubInstallationRepo[]>([]);
  const [selected, setSelected] = useState<string[]>(
    session?.selectedRepos ?? [],
  );
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!session) {
      navigate("/login");
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const listed = await memoryApi.listInstallations();
        if (cancelled) return;
        if (listed.installations.length === 0) {
          navigate("/install/error");
          return;
        }
        setInstallations(listed.installations);
        const preferred =
          listed.installations.find(
            (row) => row.githubInstallationId === session.githubInstallationId,
          ) ?? listed.installations[0]!;
        setInstallationId(preferred.githubInstallationId);
      } catch (e) {
        if (!cancelled) {
          setError(
            e instanceof Error ? e.message : "Could not load GitHub installations.",
          );
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [navigate, session]);

  useEffect(() => {
    if (!installationId) return;
    let cancelled = false;
    setLoading(true);
    void (async () => {
      try {
        const detail = await memoryApi.getInstallation(installationId);
        if (cancelled) return;
        setRepos(detail.repositories);
        setSelected((prev) => {
          const names = new Set(detail.repositories.map((r) => r.fullName));
          const kept = prev.filter((name) => names.has(name));
          return kept.length > 0
            ? kept
            : detail.repositories[0]
              ? [detail.repositories[0].fullName]
              : [];
        });
        setError(null);
      } catch (e) {
        if (!cancelled) {
          setError(
            e instanceof Error ? e.message : "Could not load repositories.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [installationId]);

  const selectedRepos = useMemo(
    () => repos.filter((r) => selected.includes(r.fullName)),
    [repos, selected],
  );

  function toggle(fullName: string) {
    setSelected((prev) =>
      prev.includes(fullName)
        ? prev.filter((x) => x !== fullName)
        : [...prev, fullName],
    );
  }

  async function continuePick() {
    if (!session || !installationId || selectedRepos.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const installation = installations.find(
        (row) => row.githubInstallationId === installationId,
      );
      const result = await memoryApi.connectRepositories({
        githubInstallationId: installationId,
        accountLogin: installation?.accountLogin ?? session.user.login,
        repositories: selectedRepos.map((r) => ({
          githubRepoId: r.githubRepoId,
          ownerLogin: r.ownerLogin,
          repoName: r.repoName,
        })),
      });
      setSession({
        ...session,
        githubAppInstalled: true,
        githubInstallationId: installationId,
        githubAccountLogin: installation?.accountLogin,
        selectedRepos: selectedRepos.map((r) => r.fullName),
        connectedRepositoryIds: result.repositories.map((r) => r.repositoryId),
        connectNote: result.note,
      });
      toast({ tone: "success", message: "Repositories connected" });
      navigate(returnTo ?? "/", { replace: true });
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Could not store repositories. Is the API running?",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title={fromSettings ? "Manage repositories" : "Choose repositories"}
      lede={
        fromSettings
          ? "Repositories on your GitHub App installation."
          : "Pick which repositories Refract should review."
      }
    >
      {fromSettings ? (
        <Link className="gate-back" to={returnTo!}>
          ← Settings
        </Link>
      ) : null}
        {installations.length > 1 ? (
          <label className="field">
            <span className="field-label">Installation</span>
            <select
              className="settings-select"
              value={installationId ?? ""}
              onChange={(e) => setInstallationId(Number(e.target.value))}
            >
              {installations.map((row) => (
                <option
                  key={row.githubInstallationId}
                  value={row.githubInstallationId}
                >
                  {row.accountLogin}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        {loading ? <LoadingState label="Loading repositories from GitHub…" /> : null}
        {error ? <ErrorState title="Could not load repositories" message={error} /> : null}
        {!loading && !error && repos.length === 0 ? (
          <p className="muted support-line">
            This installation has no repositories yet. Add them on GitHub, then
            refresh.
          </p>
        ) : null}
        {!loading && repos.length > 0 ? (
          <ul className="check-list">
            {repos.map((r) => (
              <li key={r.githubRepoId}>
                <input
                  id={`repo_${r.githubRepoId}`}
                  type="checkbox"
                  checked={selected.includes(r.fullName)}
                  onChange={() => toggle(r.fullName)}
                />
                <label htmlFor={`repo_${r.githubRepoId}`}>
                  <span className="repo-name">{r.fullName}</span>
                </label>
              </li>
            ))}
          </ul>
        ) : null}
      <div className="btn-row">
        <Button
          variant="primary"
          disabled={selectedRepos.length === 0 || busy || loading}
          onClick={() => void continuePick()}
        >
          {busy ? "Saving…" : fromSettings ? "Save" : "Continue"}
        </Button>
        {fromSettings ? (
          <ButtonLink variant="ghost" to={returnTo!}>
            Cancel
          </ButtonLink>
        ) : (
          <ButtonLink variant="ghost" to="/install">
            Back
          </ButtonLink>
        )}
      </div>
    </AuthLayout>
  );
}
