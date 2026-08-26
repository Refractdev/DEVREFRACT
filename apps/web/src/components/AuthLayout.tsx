import type { ReactNode } from "react";
import { Logo } from "./ui/Logo";

export function AuthLayout({
  children,
  title,
  lede,
}: {
  children: ReactNode;
  title: string;
  lede?: string;
}) {
  return (
    <div className="auth-pane">
      <div className="auth-pane-inner">
        <Logo variant="full" size={22} className="auth-pane-logo" />
        <h1 className="auth-pane-title">{title}</h1>
        {lede ? <p className="auth-pane-lede">{lede}</p> : null}
        {children}
      </div>
    </div>
  );
}
