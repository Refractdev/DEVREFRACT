import type { ReactNode } from "react";

export function AuthLayout({
  title,
  lede,
  children,
}: {
  title: string;
  lede: string;
  children: ReactNode;
}) {
  return (
    <div className="auth-split">
      <aside className="auth-brand">
        <p className="gate-brand">DEVREFRACT</p>
        <h1>{title}</h1>
        <p className="lede">{lede}</p>
      </aside>
      <main className="auth-form-pane">{children}</main>
    </div>
  );
}
