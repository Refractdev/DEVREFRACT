import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { AuthLayout } from "../components/AuthLayout";
import { Button } from "../components/ui/Button";
import { LoadingState } from "../components/StateBlock";
import { rememberInvitePath } from "../lib/pendingInvite";
import { useSession } from "../lib/SessionContext";
import { applyWorkspaceBootstrap } from "../lib/session";
import { memoryApi } from "../lib/memoryApi";

export function InviteAcceptPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { session, setSession } = useSession();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);

  useEffect(() => {
    if (!token) return;
    if (session) return;
    rememberInvitePath(`/invite/${token}`);
  }, [session, token]);

  useEffect(() => {
    if (!token) {
      setBusy(false);
      return;
    }
    if (!session) {
      setBusy(false);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const result = await memoryApi.acceptInvite(token);
        if (cancelled) return;
        setSession(
          applyWorkspaceBootstrap(session, {
            githubInstallationId: result.githubInstallationId,
            accountLogin: result.accountLogin,
            role: result.role,
            repositories: result.repositories,
          }),
        );
        navigate("/", { replace: true });
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Could not accept invite.");
          setBusy(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session, token, navigate, setSession]);

  if (!token) {
    return (
      <AuthLayout title="Invite" lede="This invite link is missing a token.">
        <Button variant="primary" onClick={() => navigate("/login")}>
          Sign in
        </Button>
      </AuthLayout>
    );
  }

  if (!session) {
    const next = encodeURIComponent(`/invite/${token}`);
    return <Navigate to={`/login?next=${next}`} replace />;
  }

  if (busy && !error) {
    return (
      <AuthLayout title="Joining workspace">
        <LoadingState label="Accepting invite…" />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Couldn’t join"
      lede={error ?? "This invite could not be accepted."}
    >
      <div className="gate-actions">
        <Link className="btn btn-primary" to={`/login?next=${encodeURIComponent(`/invite/${token}`)}`}>
          Sign in with the invited email
        </Link>
        <Link className="btn" to={`/signup?next=${encodeURIComponent(`/invite/${token}`)}`}>
          Create account with this email
        </Link>
        <Link className="btn" to="/">
          Go home
        </Link>
      </div>
    </AuthLayout>
  );
}
