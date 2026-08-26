import { Link } from "react-router-dom";
import type { MemoryRepository } from "@devrefract/shared";
import { ButtonLink } from "../../components/ui/Button";
import { Icon } from "../../components/ui/Icon";
import { postureLabel } from "./shared";

const MANAGE_SCOPE =
  "/install/repos?returnTo=/settings/scope";

/** Which repositories DevRefract can review — the scope lever. */
export function ScopeSettingsPage({
  repositories,
  connected,
  canEdit = true,
}: {
  repositories: MemoryRepository[];
  connected: boolean;
  canEdit?: boolean;
}) {
  return (
    <div className="settings-group">
      <header className="settings-group-head">
        <h2>Scope</h2>
        <p>
          Repositories DevRefract is allowed to review.
          {!canEdit ? " Only an Owner can change Scope." : ""}
        </p>
      </header>
      <div className="settings-surface">
        {!connected || repositories.length === 0 ? (
          <div className="settings-row">
            <div>
              <div className="settings-row-label">
                {canEdit
                  ? "No repositories in scope"
                  : "Repositories in scope"}
              </div>
              <p className="settings-row-desc">
                {canEdit
                  ? "Connect GitHub and choose repositories to watch."
                  : "Only an Owner can change which repositories are in scope."}
              </p>
            </div>
            {canEdit ? (
              <ButtonLink
                to={connected ? MANAGE_SCOPE : "/install"}
                className="btn-sm"
              >
                {connected ? "Choose repositories" : "Connect GitHub"}
              </ButtonLink>
            ) : null}
          </div>
        ) : (
          <>
            {repositories.map((repo) => {
              const protectedRepo = repo.installState === "enforced";
              return (
                <Link
                  key={repo.id}
                  className="settings-row settings-row-link"
                  to={`/repositories/${repo.id}`}
                >
                  <div>
                    <div className="settings-row-label mono">
                      {repo.ownerLogin}/{repo.name}
                    </div>
                    <p className="settings-row-desc">
                      {postureLabel(repo.posture)}
                      {repo.attention === "corrections_ready"
                        ? " · Fix ready"
                        : repo.attention === "needs_judgment"
                          ? " · Needs judgment"
                          : ""}
                    </p>
                  </div>
                  <span className="settings-row-trail">
                    <span
                      className={
                        protectedRepo ? "settings-status ok" : "settings-status"
                      }
                    >
                      <span className="settings-status-dot" aria-hidden />
                      {protectedRepo ? "Protected" : "In scope"}
                    </span>
                    <Icon name="chevron" size={14} className="trail-arrow" />
                  </span>
                </Link>
              );
            })}
            {canEdit ? (
              <div className="settings-row">
                <div>
                  <div className="settings-row-label">Add or remove</div>
                  <p className="settings-row-desc">
                    Change which repositories DevRefract can review.
                  </p>
                </div>
                <ButtonLink to={MANAGE_SCOPE} className="btn-sm">
                  Manage scope
                </ButtonLink>
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
