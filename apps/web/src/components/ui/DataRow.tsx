import type { HTMLAttributes, ReactNode } from "react";
import { Link } from "react-router-dom";

function join(...parts: Array<string | false | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

export function DataList({
  children,
  className,
  ...rest
}: {
  children: ReactNode;
  className?: string;
} & HTMLAttributes<HTMLUListElement>) {
  return (
    <ul className={join("ui-list", className)} {...rest}>
      {children}
    </ul>
  );
}

export function DataRow({
  to,
  href,
  selected,
  children,
  className,
}: {
  to?: string;
  href?: string;
  selected?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const cls = join("ui-row", selected && "selected", className);
  if (to) {
    return (
      <li>
        <Link className={cls} to={to}>
          {children}
        </Link>
      </li>
    );
  }
  if (href) {
    return (
      <li>
        <a className={cls} href={href} target="_blank" rel="noopener noreferrer">
          {children}
        </a>
      </li>
    );
  }
  return (
    <li>
      <div className={cls}>{children}</div>
    </li>
  );
}

export function DataRowMain({ children }: { children: ReactNode }) {
  return <span className="ui-row-main">{children}</span>;
}

export function DataRowTitle({
  children,
  mono,
}: {
  children: ReactNode;
  mono?: boolean;
}) {
  return (
    <span className={join("ui-row-title", mono && "mono")}>{children}</span>
  );
}

export function DataRowMeta({ children }: { children: ReactNode }) {
  return <span className="ui-row-meta">{children}</span>;
}

export function DataRowTrail({ children }: { children: ReactNode }) {
  return <span className="ui-row-trail">{children}</span>;
}
