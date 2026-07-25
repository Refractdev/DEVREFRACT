import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Button, ButtonLink } from "../../components/ui/Button";
import { INSTALL_CANDIDATE_REPOS } from "../../lib/session";
import { useSession } from "../../lib/SessionContext";
import { memoryApi } from "../../lib/memoryApi";

/** Safe in-app return path after managing repos from Settings (etc.). */
function safeReturnTo(raw: string | null): string | null {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return null;
  if (raw.startsWith("/install")) return null;
  return raw;
}

/** Choose repositories — onboarding finish or Settings manage (returnTo). */
export function InstallPickPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = safeReturnTo(searchParams.get("returnTo"));
  const fromSettings = Boolean(returnTo?.startsWith("/settings"));
  const { session, setSession } = useSession();

  const initialSelected = useMemo(() => {
    const existing = session?.selectedRepos ?? [];
    if (existing.length > 0) return existing;
    return [INSTALL_CANDIDATE_REPOS[0].fullName];
  }, [session?.selectedRepos]);

  const [selected, setSelected] = useState<string[]>(initialSelected);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggle(fullName: string) {
    setSelected((prev) =>
      prev.includes(fullName)
        ? prev.filter((x) => x !== fullName)
        : [...prev, fullName],
    );
  }

  async function continuePick() {
    if (!session) {
      navigate("/login");
      return;
    }
    if (selected.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const repositories = selected.map((fullName) => {
        const [ownerLogin, repoName] = fullName.split("/");
        return {
          ownerLogin: ownerLogin ?? "unknown",
          repoName: repoName ?? fullName,
        };
      });
      const result = await memoryApi.connectRepositories({
        githubInstallationId: 1,
        accountLogin: session.user.login,
        repositories,
      });
      setSession({
        ...session,
        githubAppInstalled: true,
        selectedRepos: selected,
        connectedRepositoryIds: result.repositories.map((r) => r.repositoryId),
        connectNote: result.note,
      });
      navigate(returnTo ?? "/install/done");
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
    <div className="gate">
      <div className="gate-card">
        {fromSettings ? (
          <Link className="gate-back" to={returnTo!}>
            ← Settings
          </Link>
        ) : (
          <p className="gate-brand">GITHUB</p>
        )}
        <h1>{fromSettings ? "Manage repositories" : "Choose repositories"}</h1>
        <p className="lede">
          {fromSettings
            ? "Update which repositories DevRefract can review. Changes save to the analysis store."
            : "Pick which repositories DevRefract should review. Selected repos are stored in the analysis store (not session-only)."}
        </p>
        <ul className="check-list">
          {INSTALL_CANDIDATE_REPOS.map((r) => (
            <li key={r.id}>
              <input
                id={r.id}
                type="checkbox"
                checked={selected.includes(r.fullName)}
                onChange={() => toggle(r.fullName)}
              />
              <label htmlFor={r.id}>
                <span className="repo-name">{r.fullName}</span>
              </label>
            </li>
          ))}
        </ul>
        {error ? <p className="muted support-line">{error}</p> : null}
        <div className="btn-row">
          <Button
            variant="primary"
            disabled={selected.length === 0 || busy}
            onClick={() => void continuePick()}
          >
            {busy
              ? "Saving…"
              : fromSettings
                ? "Save"
                : "Continue"}
          </Button>
          {fromSettings ? (
            <ButtonLink variant="ghost" to={returnTo!}>
              Cancel
            </ButtonLink>
          ) : null}
        </div>
      </div>
    </div>
  );
}
