import { Navigate, useParams } from "react-router-dom";
import { useMemoryData } from "../lib/MemoryDataContext";
import { OverviewPage } from "./OverviewPage";
import { RepositoriesPage } from "./RepositoriesPage";
import { RepositoryPage } from "./RepositoryPage";
import { PullRequestsPage } from "./PullRequestsPage";
import { InsightsPage } from "./InsightsPage";
import { SettingsLayout } from "./settings/SettingsLayout";
import { AccountSettingsPage } from "./settings/AccountSettingsPage";
import { ScopeSettingsPage } from "./settings/ScopeSettingsPage";
import { ProtectionSettingsPage } from "./settings/ProtectionSettingsPage";

export function OverviewRoute() {
  const { overview, repositories, session } = useMemoryData();
  const connected =
    session.githubAppInstalled && session.selectedRepos.length > 0;
  return (
    <OverviewPage
      overview={overview}
      repositories={repositories}
      session={session}
      connected={connected}
    />
  );
}

export function RepositoriesRoute() {
  const { repositories, session } = useMemoryData();
  const connected =
    session.githubAppInstalled && session.selectedRepos.length > 0;
  return (
    <RepositoriesPage
      repositories={repositories}
      session={session}
      connected={connected}
    />
  );
}

export function RepositoryRoute() {
  const { repositories, overview } = useMemoryData();
  return <RepositoryPage repositories={repositories} overview={overview} />;
}

export function PullRequestsRoute() {
  const { repositories, session } = useMemoryData();
  const connected =
    session.githubAppInstalled && session.selectedRepos.length > 0;
  return (
    <PullRequestsPage repositories={repositories} connected={connected} />
  );
}

export function InsightsRoute() {
  const { overview, repositories, session } = useMemoryData();
  const connected =
    session.githubAppInstalled && session.selectedRepos.length > 0;
  return (
    <InsightsPage
      overview={overview}
      repositories={repositories}
      connected={connected}
    />
  );
}

export function SettingsLayoutRoute() {
  const { session, repositories } = useMemoryData();
  const connected =
    session.githubAppInstalled && session.selectedRepos.length > 0;
  return (
    <SettingsLayout
      session={session}
      repositories={repositories}
      connected={connected}
    />
  );
}

export function SettingsAccountRoute() {
  const { session } = useMemoryData();
  return <AccountSettingsPage session={session} />;
}

export function SettingsScopeRoute() {
  const { repositories, session } = useMemoryData();
  const connected =
    session.githubAppInstalled && session.selectedRepos.length > 0;
  return (
    <ScopeSettingsPage repositories={repositories} connected={connected} />
  );
}

export function SettingsProtectionRoute() {
  const { repositories, session, replaceRepository } = useMemoryData();
  const connected =
    session.githubAppInstalled && session.selectedRepos.length > 0;
  return (
    <ProtectionSettingsPage
      repositories={repositories}
      connected={connected}
      onRepositoryUpdated={replaceRepository}
    />
  );
}

export function RepoLegacyRedirect() {
  const { repoId } = useParams();
  return (
    <Navigate
      to={repoId ? `/repositories/${repoId}` : "/repositories"}
      replace
    />
  );
}
