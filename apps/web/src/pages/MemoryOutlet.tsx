import { useCallback, useEffect, useState } from "react";
import type {
  MemoryAccount,
  MemoryOverview,
  MemoryRepository,
} from "@devrefract/shared";
import { AppShell } from "../components/AppShell";
import {
  ErrorState,
  LoadingState,
  OfflineState,
} from "../components/StateBlock";
import {
  MemoryDataProvider,
  type MemoryContext,
} from "../lib/MemoryDataContext";
import { memoryApi, type WorkspaceSnapshot } from "../lib/memoryApi";
import { applyWorkspaceBootstrap, isOnboardingComplete, type Session } from "../lib/session";
import { useSession } from "../lib/SessionContext";

export type { MemoryContext };

/**
 * Authenticated shell. GitHub App is optional — pages show connect empty states.
 * Does not hard-redirect to install before the app is visible.
 */
export function MemoryOutlet({
  session,
  online,
}: {
  session: Session;
  online: boolean;
}) {
  const { setSession } = useSession();
  const connected = isOnboardingComplete(session);

  const [overview, setOverview] = useState<MemoryOverview | null>(null);
  const [repositories, setRepositories] = useState<MemoryRepository[]>([]);
  const [account, setAccount] = useState<MemoryAccount | null>(null);
  const [workspace, setWorkspace] = useState<WorkspaceSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!opts?.silent) setLoading(true);
      setError(null);
      try {
        if (!connected) {
          setOverview(null);
          setRepositories([]);
          const [acc, ws] = await Promise.all([
            memoryApi.account().catch(() => null),
            memoryApi.getWorkspace(session.githubInstallationId).catch(() => null),
          ]);
          setWorkspace(ws);
          setAccount(
            acc ?? {
              displayName: session.user.displayName,
              githubConnected: false,
              note: "Connect GitHub to load workspace data.",
            },
          );
          return;
        }
        const installId = session.githubInstallationId;
        const [ov, repos, acc, ws] = await Promise.all([
          memoryApi.overview(installId),
          memoryApi.repositories(installId),
          memoryApi.account(installId),
          memoryApi.getWorkspace(installId).catch(() => null),
        ]);
        setOverview(ov);
        setRepositories(repos.repositories);
        setAccount(acc);
        setWorkspace(ws);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to load data");
      } finally {
        if (!opts?.silent) setLoading(false);
      }
    },
    [connected, session.user.displayName, session.githubInstallationId],
  );

  const switchWorkspace = useCallback(
    async (githubInstallationId: number) => {
      const ws = await memoryApi.getWorkspace(githubInstallationId);
      if (!ws.githubInstallationId || !ws.role) return;
      setSession(
        applyWorkspaceBootstrap(session, {
          githubInstallationId: ws.githubInstallationId,
          accountLogin: ws.accountLogin ?? undefined,
          role: ws.role,
          repositories: ws.repositories,
        }),
      );
    },
    [session, setSession],
  );

  const replaceRepository = useCallback((repository: MemoryRepository) => {
    setRepositories((prev) =>
      prev.map((r) => (r.id === repository.id ? repository : r)),
    );
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (!online) {
    return (
      <div className="auth-pane">
        <OfflineState />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="auth-pane">
        <LoadingState label="Loading…" />
      </div>
    );
  }

  if (error && connected) {
    return (
      <div className="auth-pane">
        <ErrorState
          title="Couldn't load your data"
          message={error}
          hint="Start the API (`pnpm dev:api`) if you expect live memory reads."
          onRetry={() => void load()}
        />
      </div>
    );
  }

  const ctx: MemoryContext = {
    overview: overview ?? {
      coldStart: true,
      coldStartN: 5,
      outcomeCount: 0,
      avoided: 0,
      shipped: 0,
      neutral: 0,
      topSignatures: [],
      leadSentence:
        "Connect GitHub and open a pull request to start building trust history.",
    },
    repositories,
    account: account ?? {
      displayName: session.user.displayName,
      githubConnected: false,
      note: "",
    },
    session,
    workspace,
    reload: () => void load(),
    refresh: () => void load({ silent: true }),
    replaceRepository,
  };

  return (
    <MemoryDataProvider value={ctx}>
      <AppShell
        session={session}
        online={online}
        repositories={repositories}
        account={ctx.account}
        workspace={workspace}
        onSwitchWorkspace={(id) => void switchWorkspace(id)}
      />
    </MemoryDataProvider>
  );
}
