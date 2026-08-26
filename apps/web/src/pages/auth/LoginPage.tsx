import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AuthLayout } from "../../components/AuthLayout";
import { Button } from "../../components/ui/Button";
import { useSession } from "../../lib/SessionContext";
import { hydrateSessionFromWorkspace } from "../../lib/hydrateSession";
import { peekPendingInvite, takePendingInvite } from "../../lib/pendingInvite";
import { postAuthPath, readSession, type Session } from "../../lib/session";
import { isSupabaseConfigured } from "../../lib/supabase";
import { signInWithPassword } from "../../lib/supabaseAuth";

export function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const next = searchParams.get("next") ?? peekPendingInvite();
  const { setSession } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!isSupabaseConfigured) {
      setError("Sign-in is not available right now.");
      return;
    }
    setBusy(true);
    const prev = readSession();
    const result = await signInWithPassword({ email, password });
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    let nextSession: Session = {
      ...result.session,
      githubAppInstalled: prev?.githubAppInstalled ?? false,
      selectedRepos: prev?.selectedRepos ?? [],
      connectedRepositoryIds: prev?.connectedRepositoryIds,
      connectNote: prev?.connectNote,
      githubInstallationId: prev?.githubInstallationId,
      githubAccountLogin: prev?.githubAccountLogin,
      workspaceRole: prev?.workspaceRole,
      user: {
        ...result.session.user,
        ...(prev?.user ?? {}),
        email: result.session.user.email,
        login: result.session.user.login,
      },
    };
    nextSession = await hydrateSessionFromWorkspace(nextSession);
    setSession(nextSession);
    navigate(postAuthPath(nextSession, next ?? takePendingInvite()));
  }

  return (
    <AuthLayout title="Sign in" lede="Use your Refract account.">
      <form className="auth-form" onSubmit={onSubmit}>
        <label className="field">
          <span className="field-label">Email</span>
          <input
            className="auth-input"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>
        <label className="field">
          <span className="field-label">Password</span>
          <input
            className="auth-input"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        {error ? <p className="auth-error">{error}</p> : null}
        <Button
          type="submit"
          variant="primary"
          className="auth-submit"
          disabled={busy}
        >
          {busy ? "Signing in…" : "Sign in"}
        </Button>
      </form>
      <p className="auth-links">
        <Link to="/forgot-password">Forgot password</Link>
        <span className="faint"> · </span>
        <Link to={next ? `/signup?next=${encodeURIComponent(next)}` : "/signup"}>
          Create account
        </Link>
      </p>
    </AuthLayout>
  );
}
