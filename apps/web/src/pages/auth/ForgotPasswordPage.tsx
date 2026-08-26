import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { AuthLayout } from "../../components/AuthLayout";
import { Button } from "../../components/ui/Button";
import { isSupabaseConfigured } from "../../lib/supabase";
import { requestPasswordReset } from "../../lib/supabaseAuth";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!isSupabaseConfigured) {
      setError("Password reset is not available right now.");
      return;
    }
    setBusy(true);
    const result = await requestPasswordReset(email);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setSubmitted(true);
  }

  return (
    <AuthLayout
      title="Forgot password"
      lede="We’ll email a reset link if that address has an account."
    >
      {submitted ? (
        <>
          <p className="auth-pane-lede">
            If an account exists for{" "}
            <span className="mono">{email || "your address"}</span>, check your
            inbox.
          </p>
          <p className="auth-links">
            <Link to="/login">Back to sign in</Link>
          </p>
        </>
      ) : (
        <>
          <form className="auth-form" onSubmit={onSubmit}>
            <label className="field">
              <span className="field-label">Email</span>
              <input
                className="auth-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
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
              {busy ? "Sending…" : "Send reset link"}
            </Button>
          </form>
          <p className="auth-links">
            <Link to="/login">Back to sign in</Link>
          </p>
        </>
      )}
    </AuthLayout>
  );
}
