import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { AuthLayout } from "../../components/AuthLayout";
import { Button } from "../../components/ui/Button";
import { isSupabaseConfigured } from "../../lib/supabase";
import { requestPasswordReset } from "../../lib/supabaseAuth";

/** AUTH-FORGOT */
export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!isSupabaseConfigured) {
      setError("Supabase Auth is not configured.");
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
      headline="Reset your password."
      sub="We’ll email you a link if that address has an account."
    >
      <h2 className="auth-form-title">Forgot password</h2>
      {submitted ? (
        <>
          <p className="auth-form-lede">
            If an account exists for{" "}
            <span className="mono">{email || "your address"}</span>, check your
            inbox for a reset link.
          </p>
          <p className="auth-links">
            <Link to="/login">Back to sign in</Link>
          </p>
        </>
      ) : (
        <>
          <p className="auth-form-lede">
            Enter your email and we&apos;ll send a reset link.
          </p>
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
