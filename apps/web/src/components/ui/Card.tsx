import type { ReactNode } from "react";

type CardProps = {
  children: ReactNode;
  className?: string;
};

function join(...parts: Array<string | false | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

/** Product card — hairline border, dense pad, no forced height. */
export function Card({ children, className }: CardProps) {
  return <article className={join("ui-card", className)}>{children}</article>;
}

export function CardHeader({
  title,
  meta,
  action,
}: {
  title: string;
  meta?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <header className="ui-card-head">
      <h2 className="ui-card-title">{title}</h2>
      {meta ? <span className="ui-card-meta">{meta}</span> : null}
      {action ? <div className="ui-card-action">{action}</div> : null}
    </header>
  );
}

export function CardBody({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={join("ui-card-body", className)}>{children}</div>;
}

export function CardFooter({ children }: { children: ReactNode }) {
  return <footer className="ui-card-foot">{children}</footer>;
}

export function CardEmpty({
  children,
  action,
}: {
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="ui-card-empty">
      <p>{children}</p>
      {action ? <div className="ui-card-empty-action">{action}</div> : null}
    </div>
  );
}
