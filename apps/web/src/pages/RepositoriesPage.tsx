import { Link } from "react-router-dom";
import type { MemoryRepository } from "@devrefract/shared";
import { ButtonLink } from "../components/ui/Button";
import { Icon } from "../components/ui/Icon";
import type { Session } from "../lib/session";

function attentionRank(repo: MemoryRepository): number {
  if (repo.attention === "corrections_ready") return 0;
  if (repo.attention === "needs_judgment") return 1;
  return 2;
}

function attentionLabel(repo: MemoryRepository): string | null {
  if (repo.attention === "corrections_ready") return "Fix ready";
  if (repo.attention === "needs_judgment") return "Needs judgment";
  return null;
}

function sortRepos(repos: MemoryRepository[]): MemoryRepository[] {
  return [...repos].sort((a, b) => {
    const byAttention = attentionRank(a) - attentionRank(b);
    if (byAttention !== 0) return byAttention;
    const aName = `${a.ownerLogin}/${a.name}`;
    const bName = `${b.ownerLogin}/${b.name}`;
    return aName.localeCompare(bName);
  });
}

export function RepositoriesPage({
  repositories,
  session: _session,
  connected,
}: {
  repositories: MemoryRepository[];
  session: Session;
  connected: boolean;
}) {
  if (!connected) {
    return (
      <section className="page repos-page">
        <article className="repos-hero">
          <div className="repos-hero-body">
            <div className="repos-toolbar">
              <div>
                <h1 className="repos-title">Repositories</h1>
                <p className="repos-sub">None connected yet</p>
              </div>
              <ButtonLink variant="primary" to="/install">
                <Icon name="github" size={15} /> Connect GitHub
              </ButtonLink>
            </div>
            <p className="repos-lede">
              Connect GitHub and choose repositories so DevRefract can review
              pull requests. Accept stays on GitHub.
            </p>
          </div>
        </article>
      </section>
    );
  }

  const sorted = sortRepos(repositories);
  const needsAttention = repositories.filter((r) => r.attention !== "none")
    .length;
  const enforced = repositories.filter((r) => r.installState === "enforced")
    .length;

  const meta =
    repositories.length === 0
      ? "No repositories yet"
      : needsAttention > 0
        ? `${repositories.length} connected · ${needsAttention} need${needsAttention === 1 ? "s" : ""} attention`
        : `${repositories.length} connected · ${enforced} protected`;

  return (
    <section className="page repos-page">
      <div className="repos-toolbar">
        <div>
          <h1 className="repos-title">Repositories</h1>
          <p className="repos-sub">{meta}</p>
        </div>
        <ButtonLink variant="primary" to="/install/repos">
          Add repositories
        </ButtonLink>
      </div>

      {repositories.length === 0 ? (
        <article className="repos-surface repos-empty">
          <p className="repos-empty-title">No repository data yet</p>
          <p className="repos-empty-desc">
            Choose repositories so DevRefract can start reviewing pull requests.
          </p>
          <ButtonLink variant="default" to="/install/repos">
            Add repositories
          </ButtonLink>
        </article>
      ) : (
        <div className="repos-surface">
          <div className="repos-table-head" aria-hidden>
            <span>Repository</span>
            <span>Open PRs</span>
            <span>Attention</span>
            <span>Protection</span>
            <span />
          </div>
          <ul className="repos-table">
            {sorted.map((repo) => {
              const attention = attentionLabel(repo);
              return (
                <li key={repo.id}>
                  <Link
                    className="repos-row"
                    to={`/repositories/${repo.id}`}
                  >
                    <span className="repos-cell-name mono">
                      {repo.ownerLogin}/{repo.name}
                    </span>
                    <span className="repos-cell-prs">
                      {repo.openPrCount}
                    </span>
                    <span className="repos-cell-attention">
                      {attention ? (
                        <span
                          className={
                            repo.attention === "corrections_ready"
                              ? "chip success"
                              : "chip attention"
                          }
                        >
                          {attention}
                        </span>
                      ) : (
                        <span className="repos-dash">—</span>
                      )}
                    </span>
                    <span className="repos-cell-protection">
                      <span
                        className={
                          repo.installState === "enforced"
                            ? "repos-prot ok"
                            : "repos-prot"
                        }
                      >
                        <span className="repos-prot-dot" aria-hidden />
                        {repo.installState === "enforced"
                          ? "Protected"
                          : "Installed"}
                      </span>
                    </span>
                    <span className="repos-cell-trail">
                      <Icon name="chevron" size={14} />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
