import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthLayout } from "../../components/AuthLayout";
import { Button, ButtonLink } from "../../components/ui/Button";
import { useSession } from "../../lib/SessionContext";
import { postAuthPath, readSession } from "../../lib/session";
import { isSupabaseConfigured } from "../../lib/supabase";
import { signInWithPassword } from "../../lib/supabaseAuth";

/** AUTH-LOGIN — identity only; GitHub App install is the next step if needed. */
export function LoginPage() {
  const navigate = useNavigate();
  const { setSession } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!isSupabaseConfigured) {
      setError("Supabase Auth is not configured (missing VITE_SUPABASE_*).");
      return;
    }
    setBusy(true);
    const result = await signInWithPassword({ email, password });
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    const prev = readSession();
    const next = {
      ...result.session,
      githubAppInstalled: prev?.githubAppInstalled ?? false,
      selectedRepos: prev?.selectedRepos ?? [],
      connectedRepositoryIds: prev?.connectedRepositoryIds,
      connectNote: prev?.connectNote,
      user: {
        ...result.session.user,
        ...(prev?.user ?? {}),
        email: result.session.user.email,
        login: result.session.user.login,
      },
    };
    setSession(next);
    navigate(postAuthPath(next));
  }

  return (
    <AuthLayout>
      <h2 className="auth-form-title">Sign in</h2>
      <p className="auth-form-lede">
        Sign in to DevRefract. Connecting the GitHub App comes next, when
        you&apos;re ready.
      </p>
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
        <Link to="/signup">Create account</Link>
      </p>
      <p className="gate-note">
        Account via Supabase Auth. GitHub App install is separate — no GitHub
        login.
      </p>
      <p className="auth-links" style={{ marginTop: "0.75rem" }}>
        <ButtonLink variant="ghost" to="/denied">
          Having trouble?
        </ButtonLink>
      </p>
    </AuthLayout>
  );
}
