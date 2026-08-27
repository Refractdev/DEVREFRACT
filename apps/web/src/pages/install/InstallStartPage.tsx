import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AuthLayout } from "../../components/AuthLayout";
import { Button, ButtonLink } from "../../components/ui/Button";
import { useSession } from "../../lib/SessionContext";
import { useToast } from "../../lib/ToastContext";
import { hydrateSessionFromWorkspace } from "../../lib/hydrateSession";
import { memoryApi } from "../../lib/memoryApi";
import { applyWorkspaceBootstrap, isOnboardingComplete } from "../../lib/session";

type AlreadyState = { kind: "member" | "owner"; org: string } | null;

export function InstallStartPage() {
  const navigate = useNavigate();
  const { session, setSession } = useSession();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkingMembership, setCheckingMembership] = useState(true);
  const [already, setAlready] = useState<AlreadyState>(null);

  useEffect(() => {
    if (!session) {
      setCheckingMembership(false);
      return;
    }
    if (isOnboardingComplete(session)) {
      setAlready({
        kind: session.workspaceRole === "member" ? "member" : "owner",
        org: session.githubAccountLogin ?? "Workspace",
      });
      setCheckingMembership(false);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const hydrated = await hydrateSessionFromWorkspace(session);
        if (cancelled) return;
        if (isOnboardingComplete(hydrated)) {
          setSession(hydrated);
          setAlready({
            kind: hydrated.workspaceRole === "member" ? "member" : "owner",
            org: hydrated.githubAccountLogin ?? "Workspace",
          });
          setCheckingMembership(false);
          return;
        }
        const ws = await memoryApi.getWorkspace();
        if (cancelled) return;
        if (ws.githubInstallationId && ws.role) {
          setSession(
            applyWorkspaceBootstrap(session, {
              githubInstallationId: ws.githubInstallationId,
              accountLogin: ws.accountLogin ?? undefined,
              role: ws.role,
              repositories: ws.repositories,
            }),
          );
          setAlready({
            kind: ws.role === "member" ? "member" : "owner",
            org: ws.accountLogin ?? "Workspace",
          });
          setCheckingMembership(false);
          return;
        }
        setCheckingMembership(false);
      } catch {
        if (!cancelled) setCheckingMembership(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session, navigate, setSession]);

  async function openGitHubInstall() {
    setBusy(true);
    setError(null);
    try {
      const { url } = await memoryApi.installUrl();
      window.location.assign(url);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not start GitHub App install.",
      );
      setBusy(false);
    }
  }

  async function verifyInstalled() {
    if (!session) {
      navigate("/login");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const { installations } = await memoryApi.listInstallations();
      if (installations.length === 0) {
        navigate("/install/error");
        return;
      }
      const chosen = installations.find(
        (row) => row.githubInstallationId === session.githubInstallationId,
      );
      const installation = chosen ?? installations[0]!;
      setSession({
        ...session,
        githubAppInstalled: true,
        githubInstallationId: installation.githubInstallationId,
        githubAccountLogin: installation.accountLogin,
      });
      toast({ tone: "success", message: "GitHub App installed" });
      navigate("/install/repos");
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not verify the GitHub App.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (checkingMembership) {
    return (
      <AuthLayout title="Connect GitHub" lede="Checking your workspace…">
        <p className="auth-form-lede">One moment.</p>
      </AuthLayout>
    );
  }

  if (already?.kind === "member") {
    return (
      <AuthLayout
        title={`You’re already in ${already.org}`}
        lede="Members see Overview, Insights, and Settings read-only. The check is
          already on your pull requests in GitHub — no need to install the App."
      >
        <div className="gate-actions">
          <ButtonLink variant="primary" to="/">
            Open Refract
          </ButtonLink>
          <ButtonLink to="/logout">Sign out</ButtonLink>
        </div>
      </AuthLayout>
    );
  }

  if (already?.kind === "owner") {
    return (
      <AuthLayout
        title={`GitHub is connected to ${already.org}`}
        lede="You can switch accounts in the sidebar. Need a second GitHub org or
          personal account? Install the App again to link it."
      >
        <div className="gate-actions">
          <Button
            variant="primary"
            disabled={busy}
            onClick={() => void openGitHubInstall()}
          >
            {busy ? "Opening GitHub…" : "Connect another GitHub"}
          </Button>
          <ButtonLink to="/">Open Refract</ButtonLink>
        </div>
        {error ? <p className="auth-error">{error}</p> : null}
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Connect GitHub"
      lede="Install the GitHub App so Refract can review pull requests on your repositories."
    >
      <div className="gate-actions">
        <Button variant="primary" disabled={busy} onClick={() => void openGitHubInstall()}>
          {busy ? "Opening GitHub…" : "Install GitHub App"}
        </Button>
        <Button disabled={busy} onClick={() => void verifyInstalled()}>
          {busy ? "Checking GitHub…" : "I've installed — choose repositories"}
        </Button>
      </div>
      {error ? <p className="auth-error">{error}</p> : null}
    </AuthLayout>
  );
}