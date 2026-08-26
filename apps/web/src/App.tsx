import { useEffect, useState, type ReactElement } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";
import { SessionProvider, useSession } from "./lib/SessionContext";
import { ToastProvider } from "./lib/ToastContext";
import { Toaster } from "./components/Toaster";
import { isOnboardingComplete } from "./lib/session";
import { LoginPage } from "./pages/auth/LoginPage";
import { SignupPage } from "./pages/auth/SignupPage";
import { ForgotPasswordPage } from "./pages/auth/ForgotPasswordPage";
import { OAuthCallbackPage } from "./pages/auth/OAuthCallbackPage";
import { LogoutPage } from "./pages/auth/LogoutPage";
import { DeniedPage } from "./pages/auth/DeniedPage";
import { InstallStartPage } from "./pages/install/InstallStartPage";
import { InstallPickPage } from "./pages/install/InstallPickPage";
import { InstallCallbackPage } from "./pages/install/InstallCallbackPage";
import { InstallDemoPage } from "./pages/install/InstallDemoPage";
import { InstallErrorPage } from "./pages/install/InstallErrorPage";
import { InviteAcceptPage } from "./pages/InviteAcceptPage";
import { MemoryOutlet } from "./pages/MemoryOutlet";
import {
  InsightsRoute,
  OverviewRoute,
  PullRequestsRoute,
  RepositoriesRoute,
  RepositoryRoute,
  RepoLegacyRedirect,
  SettingsAccountRoute,
  SettingsLayoutRoute,
  SettingsProtectionRoute,
  SettingsScopeRoute,
  WorkspaceRoute,
} from "./pages/memoryRoutes";

/**
 * Web product UI — Auth → install (GitHub App + repos) → product pages.
 * Accept stays on GitHub. Auth is Supabase email/password (not GitHub OAuth).
 */
export function App() {
  return (
    <SessionProvider>
      <ToastProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
        <Toaster />
      </ToastProvider>
    </SessionProvider>
  );
}

function AppRoutes() {
  const { session } = useSession();
  const [online, setOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true,
  );

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/auth/callback" element={<OAuthCallbackPage />} />
      <Route path="/logout" element={<LogoutPage />} />
      <Route path="/denied" element={<DeniedPage />} />

      <Route
        path="/install"
        element={<RequireAuth element={<InstallStartPage />} />}
      />
      <Route
        path="/connect"
        element={<RequireAuth element={<InstallStartPage />} />}
      />
      <Route
        path="/install/callback"
        element={<RequireAuth element={<InstallCallbackPage />} />}
      />
      <Route
        path="/install/repos"
        element={<RequireAuth element={<InstallPickPage />} />}
      />
      <Route
        path="/install/done"
        element={<RequireAuth element={<InstallDemoPage />} />}
      />
      <Route
        path="/install/demo"
        element={<RequireAuth element={<InstallDemoPage />} />}
      />
      <Route
        path="/install/error"
        element={<RequireAuth element={<InstallErrorPage />} />}
      />

      <Route
        path="/invite/:token"
        element={<RequireAuth element={<InviteAcceptPage />} />}
      />

      <Route
        element={
          <RequireOnboarded
            element={
              session ? (
                <MemoryOutlet session={session} online={online} />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />
        }
      >
        <Route index element={<OverviewRoute />} />
        <Route path="repositories" element={<RepositoriesRoute />} />
        <Route path="repositories/:repoId" element={<RepositoryRoute />} />
        <Route path="pull-requests" element={<PullRequestsRoute />} />
        <Route path="insights" element={<InsightsRoute />} />
        <Route path="workspace" element={<WorkspaceRoute />} />
        <Route path="settings" element={<SettingsLayoutRoute />}>
          <Route index element={<Navigate to="protection" replace />} />
          <Route path="protection" element={<SettingsProtectionRoute />} />
          <Route path="scope" element={<SettingsScopeRoute />} />
          <Route path="account" element={<SettingsAccountRoute />} />
          <Route
            path="repositories"
            element={<Navigate to="/settings/scope" replace />}
          />
          <Route
            path="github"
            element={<Navigate to="/settings/scope" replace />}
          />
          <Route
            path="plan"
            element={<Navigate to="/settings/protection" replace />}
          />
        </Route>
        <Route path="repo/:repoId" element={<RepoLegacyRedirect />} />
        <Route
          path="account"
          element={<Navigate to="/settings/account" replace />}
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function RequireAuth({ element }: { element: ReactElement }) {
  const { session, authReady } = useSession();
  if (!authReady) return <div className="auth-pane" />;
  if (!session) return <Navigate to="/login" replace />;
  return element;
}

/** Product shell — auth + completed install (App + ≥1 repo). */
function RequireOnboarded({ element }: { element: ReactElement }) {
  const { session, authReady } = useSession();
  if (!authReady) return <div className="auth-pane" />;
  if (!session) return <Navigate to="/login" replace />;
  if (!isOnboardingComplete(session)) {
    return <Navigate to="/install" replace />;
  }
  return element;
}
