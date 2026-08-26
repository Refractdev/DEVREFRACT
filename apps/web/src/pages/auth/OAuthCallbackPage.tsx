import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { AuthLayout } from "../../components/AuthLayout";
import { LoadingState } from "../../components/StateBlock";
import { takePendingInvite } from "../../lib/pendingInvite";
import { useSession } from "../../lib/SessionContext";
import { postAuthPath } from "../../lib/session";

export function OAuthCallbackPage() {
  const navigate = useNavigate();
  const { session, authReady } = useSession();

  useEffect(() => {
    if (!authReady) return;
    const t = window.setTimeout(() => {
      const next = session ? takePendingInvite() : null;
      navigate(session ? postAuthPath(session, next) : "/login", {
        replace: true,
      });
    }, 400);
    return () => window.clearTimeout(t);
  }, [authReady, navigate, session]);

  return (
    <AuthLayout title="Signing in">
      <LoadingState label="Signing you in…" />
    </AuthLayout>
  );
}
