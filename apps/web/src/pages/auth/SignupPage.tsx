import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthLayout } from "../../components/AuthLayout";
import { Button } from "../../components/ui/Button";
import { useSession } from "../../lib/SessionContext";
import { postAuthPath } from "../../lib/session";
import { isSupabaseConfigured } from "../../lib/supabase";
import { signUpWithPassword } from "../../lib/supabaseAuth";

/** AUTH-SIGNUP */
export function SignupPage() {
  const navigate = useNavigate();
  const { setSession } = useSession();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    if (!isSupabaseConfigured) {
      setError("Supabase Auth is not configured (missing VITE_SUPABASE_*).");
      return;
    }
    setBusy(true);
    const result = await signUpWithPassword({ name, email, password });
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    if (!result.session) {
      setInfo(
        "Check your email to confirm your account, then sign in.",
      );
      return;
    }
    setSession(result.session);
    navigate(postAuthPath(result.session));
  }

  return (
    <AuthLayout
      headline="Create your DevRefract account."
      sub="Then connect the GitHub App and choose which repositories to review."
    >
      <h2 className="auth-form-title">Create account</h2>
      <p className="auth-form-lede">
        This is your DevRefract identity — separate from the GitHub App.
      </p>
      <form className="auth-form" onSubmit={onSubmit}>
        <label className="field">
          <span className="field-label">Name</span>
          <input
            className="auth-input"
            type="text"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </label>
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
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
          />
        </label>
        <label className="field">
          <span className="field-label">Confirm password</span>
          <input
            className="auth-input"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
            minLength={6}
          />
        </label>
        {error ? <p className="auth-error">{error}</p> : null}
        {info ? <p className="gate-note">{info}</p> : null}
        <Button
          type="submit"
          variant="primary"
          className="auth-submit"
          disabled={busy}
        >
          {busy ? "Creating…" : "Create account"}
        </Button>
      </form>
      <p className="auth-links">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </AuthLayout>
  );
}
