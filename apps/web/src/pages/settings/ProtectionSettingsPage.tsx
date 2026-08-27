import { useState } from "react";
import { Link } from "react-router-dom";
import type {
  InstallState,
  MemoryRepository,
  Posture,
} from "@devrefract/shared";
import { Button, ButtonLink } from "../../components/ui/Button";
import { Icon } from "../../components/ui/Icon";
import { memoryApi } from "../../lib/memoryApi";
import { useToast } from "../../lib/ToastContext";
import { postureLabel } from "./shared";

const POSTURES: Posture[] = ["relaxed", "balanced", "strict"];

const MANAGE_SCOPE =
  "/install/repos?returnTo=/settings/scope";

function postureHint(posture: Posture): string {
  if (posture === "relaxed") return "Fewer blocks — more Advise.";
  if (posture === "strict") return "Stricter gates on structural debt.";
  return "Default balance of Correct / Advise / Refuse.";
}

export function ProtectionSettingsPage({
  repositories,
  connected,
  canEdit = true,
  onRepositoryUpdated,
}: {
  repositories: MemoryRepository[];
  connected: boolean;
  canEdit?: boolean;
  onRepositoryUpdated: (repository: MemoryRepository) => void;
}) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  async function patch(
    repoId: string,
    next: { posture?: Posture; installState?: InstallState },
  ) {
    const current = repositories.find((r) => r.id === repoId);
    if (!current) return;

    const optimistic = {
      ...current,
      posture: next.posture ?? current.posture,
      installState: next.installState ?? current.installState,
    };
    onRepositoryUpdated(optimistic);

    setBusyId(repoId);
    setError(null);
    try {
      const result = await memoryApi.updateRepositorySettings(repoId, next);
      onRepositoryUpdated(result.repository);
      toast({ tone: "success", message: "Settings saved" });
    } catch (e) {
      onRepositoryUpdated(current);
      const message =
        e instanceof Error ? e.message : "Could not save settings.";
      setError(message);
      toast({ tone: "error", message });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="settings-group">
      <header className="settings-group-head">
        <h2>Protection</h2>
        <p>
          How strictly DevRefract judges each repository — and whether you claim
          a required GitHub check. Accept still stays on GitHub.
          {!canEdit ? " Only an Owner can change Protection and Scope." : ""}
        </p>
      </header>

      {!connected || repositories.length === 0 ? (
        <div className="settings-surface">
          <div className="settings-row">
            <div>
              <div className="settings-row-label">Nothing to protect yet</div>
              <p className="settings-row-desc">
                Add repositories to Scope, then set posture and protection here.
              </p>
            </div>
            <ButtonLink
              to={connected && canEdit ? MANAGE_SCOPE : "/install"}
              className="btn-sm"
              onClick={(e) => {
                if (!canEdit) e.preventDefault();
              }}
            >
              {connected ? "Manage scope" : "Connect GitHub"}
            </ButtonLink>
          </div>
        </div>
      ) : (
        <div className="settings-protection-stack">
          {error ? (
            <p className="settings-inline-error" role="alert">
              {error}
            </p>
          ) : null}
          {repositories.map((repo) => {
            const protectedRepo = repo.installState === "enforced";
            const busy = busyId === repo.id;
            const ghBranches = `https://github.com/${repo.ownerLogin}/${repo.name}/settings/branches`;
            return (
              <article key={repo.id} className="settings-surface settings-repo-card">
                <header className="settings-repo-card-head">
                  <div>
                    <Link
                      className="settings-repo-card-title mono"
                      to={`/repositories/${repo.id}`}
                    >
                      {repo.ownerLogin}/{repo.name}
                    </Link>
                    <p className="settings-repo-card-sub">
                      {protectedRepo
                        ? "Required check claimed"
                        : "Installed — not claiming merge protection"}
                    </p>
                  </div>
                  <span
                    className={
                      protectedRepo ? "settings-status ok" : "settings-status"
                    }
                  >
                    <span className="settings-status-dot" aria-hidden />
                    {protectedRepo ? "Protected" : "Installed"}
                  </span>
                </header>

                <div className="settings-lever">
                  <div className="settings-lever-copy">
                    <p className="settings-lever-label">Posture</p>
                    <p className="settings-lever-desc">
                      {postureHint(repo.posture)}
                    </p>
                  </div>
                  <div
                    className="settings-segment"
                    role="group"
                    aria-label={`Posture for ${repo.ownerLogin}/${repo.name}`}
                  >
                    {POSTURES.map((p) => (
                      <button
                        key={p}
                        type="button"
                        className={
                          repo.posture === p
                            ? "settings-segment-btn active"
                            : "settings-segment-btn"
                        }
                        disabled={busy || !canEdit}
                        onClick={() => {
                          if (repo.posture === p) return;
                          void patch(repo.id, { posture: p });
                        }}
                      >
                        {postureLabel(p)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="settings-lever">
                  <div className="settings-lever-copy">
                    <p className="settings-lever-label">Required check</p>
                    <p className="settings-lever-desc">
                      Web does not change GitHub branch protection. Require the
                      DevRefract check on GitHub, then mark it here.
                    </p>
                  </div>
                  <div className="settings-lever-actions">
                    <Button
                      variant={protectedRepo ? "default" : "primary"}
                      className="btn-sm"
                      disabled={busy || !canEdit}
                      onClick={() =>
                        void patch(repo.id, {
                          installState: protectedRepo ? "installed" : "enforced",
                        })
                      }
                    >
                      {busy
                        ? "Saving…"
                        : protectedRepo
                          ? "Clear protected claim"
                          : "Mark as protected"}
                    </Button>
                    <a
                      className="settings-ext-link"
                      href={ghBranches}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      GitHub branches <Icon name="arrow-up-right" size={12} />
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
