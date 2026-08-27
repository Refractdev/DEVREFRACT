import type { MemoryRepository } from "@devrefract/shared";
import { Card, CardBody, CardEmpty, CardHeader } from "../components/ui/Card";
import {
  DataList,
  DataRow,
  DataRowMain,
  DataRowTitle,
  DataRowTrail,
} from "../components/ui/DataRow";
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
  const sorted = sortRepos(repositories);
  const needsAttention = repositories.filter((r) => r.attention !== "none")
    .length;
  const enforced = repositories.filter((r) => r.installState === "enforced")
    .length;

  const meta = !connected
    ? "None connected yet"
    : repositories.length === 0
      ? "No repositories yet"
      : needsAttention > 0
        ? `${repositories.length} connected · ${needsAttention} need${needsAttention === 1 ? "s" : ""} attention`
        : `${repositories.length} connected · ${enforced} protected`;

  return (
    <section className="page repos-page">
      <header className="page-toolbar">
        <div>
          <h1 className="page-title">Repositories</h1>
          <p className="page-sub">{meta}</p>
        </div>
        <ButtonLink
          variant="primary"
          to={connected ? "/install/repos" : "/install"}
        >
          {connected ? (
            "Add repositories"
          ) : (
            <>
              <Icon name="github" size={15} /> Connect GitHub
            </>
          )}
        </ButtonLink>
      </header>

      {!connected || repositories.length === 0 ? (
        <Card>
          <CardHeader title="Repositories" />
          <CardEmpty
            action={
              <ButtonLink
                variant="primary"
                to={connected ? "/install/repos" : "/install"}
              >
                {connected ? "Add repositories" : "Connect GitHub"}
              </ButtonLink>
            }
          >
            {connected
              ? "Choose repositories so Refract can start reviewing pull requests."
              : "Connect GitHub and choose repositories. Accept stays on GitHub."}
          </CardEmpty>
        </Card>
      ) : (
        <Card>
          <CardHeader title="In scope" meta={repositories.length} />
          <CardBody className="flush">
            <DataList>
              {sorted.map((repo) => {
                const attention = attentionLabel(repo);
                return (
                  <DataRow key={repo.id} to={`/repositories/${repo.id}`}>
                    <DataRowMain>
                      <DataRowTitle mono>
                        {repo.ownerLogin}/{repo.name}
                      </DataRowTitle>
                    </DataRowMain>
                    <DataRowTrail>
                      <span className="mono">{repo.openPrCount}</span>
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
                      ) : null}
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
                      <Icon name="chevron" size={14} />
                    </DataRowTrail>
                  </DataRow>
                );
              })}
            </DataList>
          </CardBody>
        </Card>
      )}
    </section>
  );
}
