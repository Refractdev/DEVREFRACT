import { Link } from "react-router-dom";
import { polarityLabel, type ActivityItem } from "../lib/composeOverview";

type Props = {
  item: ActivityItem;
  active?: boolean;
  onActivate?: () => void;
  /** External GitHub URL — opens in a new tab. */
  githubUrl?: string | null;
  /** In-app route — honest navigation when there is no GitHub URL. */
  to?: string;
};

function polarityClass(p: string): string {
  if (p === "avoided") return "verdict-row-polarity avoided";
  if (p === "shipped") return "verdict-row-polarity shipped";
  return "verdict-row-polarity neutral";
}

export function VerdictRow({
  item,
  active,
  onActivate,
  githubUrl,
  to,
}: Props) {
  const date = new Date(item.mergedAt).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const body = (
    <>
      <div className="verdict-row-main">
        <span className="verdict-row-repo">{item.repoLabel}</span>
        <span className="verdict-row-sig" title="AI code pattern">
          {item.signatureId}
        </span>
        <span className={polarityClass(item.polarity)}>
          {polarityLabel(item.polarity)}
        </span>
      </div>
      <span className="verdict-row-meta">{date}</span>
    </>
  );

  const classes = ["verdict-row", active ? "active" : ""]
    .filter(Boolean)
    .join(" ");

  if (githubUrl) {
    return (
      <li>
        <a
          className={`${classes} interactive`}
          href={githubUrl}
          target="_blank"
          rel="noopener noreferrer"
          data-verdict-row
          onClick={() => onActivate?.()}
        >
          {body}
        </a>
      </li>
    );
  }

  if (to) {
    return (
      <li>
        <Link
          className={`${classes} interactive`}
          to={to}
          data-verdict-row
          onClick={() => onActivate?.()}
        >
          {body}
        </Link>
      </li>
    );
  }

  return (
    <li>
      <div className={classes} data-verdict-row>
        {body}
      </div>
    </li>
  );
}
