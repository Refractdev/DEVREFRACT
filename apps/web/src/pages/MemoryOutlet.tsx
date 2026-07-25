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
import { memoryApi } from "../lib/memoryApi";
import type { Session } from "../lib/session";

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
  const connected =
    session.githubAppInstalled && session.selectedRepos.length > 0;

  const [overview, setOverview] = useState<MemoryOverview | null>(null);
  const [repositories, setRepositories] = useState<MemoryRepository[]>([]);
  const [account, setAccount] = useState<MemoryAccount | null>(null);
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
          const acc = await memoryApi.account().catch(() => null);
          setAccount(
            acc ?? {
              displayName: session.user.displayName,
              githubConnected: false,
              note: "Connect GitHub to load workspace data.",
            },
          );
          return;
        }
        const [ov, repos, acc] = await Promise.all([
          memoryApi.overview(),
          memoryApi.repositories(),
          memoryApi.account(),
        ]);
        setOverview(ov);
        setRepositories(repos.repositories);
        setAccount(acc);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to load data");
      } finally {
        if (!opts?.silent) setLoading(false);
      }
    },
    [connected, session.user.displayName],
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
      <div className="gate">
        <OfflineState />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="gate">
        <LoadingState label="Loading…" />
      </div>
    );
  }

  if (error && connected) {
    return (
      <div className="gate">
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
      />
    </MemoryDataProvider>
  );
}
