import type { ReactNode } from "react";

type FeatureCardProps = {
  title?: string;
  period?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
};

/** Feature card — for charts and important blocks. Soft surface, hairline border. */
export function FeatureCard({
  title,
  period,
  action,
  children,
  className,
}: FeatureCardProps) {
  const classes = ["feature-card", className].filter(Boolean).join(" ");
  return (
    <section className={classes}>
      {title || period || action ? (
        <header className="feature-card-head">
          {title ? <h3 className="feature-card-title">{title}</h3> : <span />}
          {period ? <span className="feature-card-period">{period}</span> : null}
          {action ?? null}
        </header>
      ) : null}
      {children}
    </section>
  );
}
