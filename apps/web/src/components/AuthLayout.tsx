import type { ReactNode } from "react";
import { Logo } from "./ui/Logo";

export function AuthLayout({
  children,
  headline = "AI wrote it. Make it production-ready.",
  sub = "Refract is the app that refactors AI-generated code — cleaner, more organized, yours to approve.",
}: {
  children: ReactNode;
  headline?: string;
  sub?: string;
}) {
  return (
    <div className="auth-split">
      <aside className="auth-brand">
        <div className="auth-brand-atmosphere" aria-hidden>
          <span className="auth-brand-orb auth-brand-orb-a" />
          <span className="auth-brand-orb auth-brand-orb-b" />
          <span className="auth-brand-beam" />
          <span className="auth-brand-grain" />
        </div>
        <div className="auth-brand-copy">
          <Logo variant="full" size={26} className="auth-brand-logo" />
          <h1 className="auth-brand-title">{headline}</h1>
          <p className="auth-brand-sub">{sub}</p>
        </div>
      </aside>
      <div className="auth-form-pane">
        <div className="auth-form-card">{children}</div>
      </div>
    </div>
  );
}
