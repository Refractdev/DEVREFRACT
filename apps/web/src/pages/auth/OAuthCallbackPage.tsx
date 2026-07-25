import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { LoadingState } from "../../components/StateBlock";
import { Logo } from "../../components/ui/Logo";
import { useSession } from "../../lib/SessionContext";
import { postAuthPath } from "../../lib/session";

/**
 * Handles Supabase email confirm / password recovery redirects.
 * Not GitHub OAuth — GitHub App install is a separate flow.
 */
export function OAuthCallbackPage() {
  const navigate = useNavigate();
  const { session, authReady } = useSession();

  useEffect(() => {
    if (!authReady) return;
    const t = window.setTimeout(() => {
      navigate(session ? postAuthPath(session) : "/login", { replace: true });
    }, 400);
    return () => window.clearTimeout(t);
  }, [authReady, navigate, session]);

  return (
    <div className="gate">
      <div className="gate-card">
        <Logo variant="mark" size={30} className="gate-logo" />
        <LoadingState label="Signing you in…" />
      </div>
    </div>
  );
}
