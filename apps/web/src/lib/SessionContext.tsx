import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  applyTheme,
  clearSession,
  readSession,
  writeSession,
  type Session,
} from "./session";
import { isSupabaseConfigured, getSupabase } from "./supabase";
import { sessionFromUser, signOutSupabase } from "./supabaseAuth";
import { hydrateSessionFromWorkspace } from "./hydrateSession";

type SessionContextValue = {
  session: Session | null;
  authReady: boolean;
  refresh: () => void;
  setSession: (session: Session) => void;
  signOut: () => void;
};

const SessionContext = createContext<SessionContextValue | null>(null);

/** Product-only fields kept in localStorage across Supabase auth refreshes. */
function productOverlay(session: Session | null) {
  if (!session) return undefined;
  return {
    githubAppInstalled: session.githubAppInstalled,
    selectedRepos: session.selectedRepos,
    connectedRepositoryIds: session.connectedRepositoryIds,
    connectNote: session.connectNote,
    githubInstallationId: session.githubInstallationId,
    githubAccountLogin: session.githubAccountLogin,
    workspaceRole: session.workspaceRole,
    user: session.user,
  };
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSessionState] = useState<Session | null>(() =>
    isSupabaseConfigured ? null : readSession(),
  );
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);

  useEffect(() => {
    applyTheme(session?.user.theme);
  }, [session?.user.theme]);

  useEffect(() => {
    if (session?.user.theme && session.user.theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: light)");
    const onChange = () => applyTheme("system");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [session?.user.theme]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    const supabase = getSupabase();
    let cancelled = false;

    void supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      const user = data.session?.user;
      if (!user) {
        clearSession();
        setSessionState(null);
        setAuthReady(true);
        return;
      }
      const prev = readSession();
      const next = sessionFromUser(user, {
        githubAppInstalled: prev?.githubAppInstalled,
        selectedRepos: prev?.selectedRepos,
        connectedRepositoryIds: prev?.connectedRepositoryIds,
        connectNote: prev?.connectNote,
        githubInstallationId: prev?.githubInstallationId,
        githubAccountLogin: prev?.githubAccountLogin,
        workspaceRole: prev?.workspaceRole,
      });
      // Preserve locally edited profile fields (theme, links, avatar, names)
      if (prev?.user) {
        next.user = {
          ...next.user,
          ...prev.user,
          email: next.user.email,
          login: next.user.login,
        };
      }
      void hydrateSessionFromWorkspace(next).then((hydrated) => {
        if (cancelled) return;
        writeSession(hydrated);
        setSessionState(hydrated);
        setAuthReady(true);
      });
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, authSession) => {
      if (!authSession?.user) {
        clearSession();
        setSessionState(null);
        return;
      }
      const prev = readSession();
      const next = sessionFromUser(authSession.user, productOverlay(prev));
      if (prev?.user) {
        next.user = {
          ...next.user,
          ...prev.user,
          email: next.user.email,
          login: next.user.login,
        };
      }
      writeSession(next);
      setSessionState(next);
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  const refresh = useCallback(() => {
    setSessionState(readSession());
  }, []);

  const setSession = useCallback((next: Session) => {
    writeSession(next);
    applyTheme(next.user.theme);
    setSessionState(next);
  }, []);

  const signOut = useCallback(() => {
    clearSession();
    applyTheme("system");
    setSessionState(null);
    if (isSupabaseConfigured) {
      void signOutSupabase();
    }
  }, []);

  const value = useMemo(
    () => ({ session, authReady, refresh, setSession, signOut }),
    [session, authReady, refresh, setSession, signOut],
  );

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession outside SessionProvider");
  return ctx;
}
