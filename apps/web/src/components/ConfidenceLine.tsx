import { useId, useRef, useState } from "react";
import type { ActivityItem } from "../lib/composeOverview";

type Props = {
  stream: ActivityItem[];
  coldStart: boolean;
  period?: string;
  showLegend?: boolean;
  height?: number;
};

type Point = {
  x: number;
  yAvoided: number;
  yShipped: number;
  date: string;
};

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

/** Trust over time: Caught above baseline, Shipped below. */
export function ConfidenceLine({
  stream,
  coldStart,
  period,
  showLegend = true,
  height = 88,
}: Props) {
  const gradId = useId().replace(/:/g, "");
  const [hover, setHover] = useState<number | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const actionable = stream.filter(
    (r) => r.polarity === "avoided" || r.polarity === "shipped",
  );

  if (coldStart || actionable.length === 0) {
    return (
      <div className="confidence-line-empty">
        {coldStart
          ? "The trust chart appears after enough complete analyzed merges."
          : "No caught or shipped findings to chart yet."}
      </div>
    );
  }

  const chronological = [...actionable].reverse();
  let avoided = 0;
  let shipped = 0;
  const series: Point[] = chronological.map((row, i) => {
    if (row.polarity === "avoided") avoided += 1;
    else shipped += 1;
    return { x: i, yAvoided: avoided, yShipped: shipped, date: row.mergedAt };
  });

  const w = 400;
  const h = height;
  const mid = h / 2;
  const padX = 6;
  const padY = 10;
  const maxY = Math.max(
    1,
    ...series.map((p) => Math.max(p.yAvoided, p.yShipped)),
  );
  const n = Math.max(series.length - 1, 1);

  const xAt = (i: number) => padX + (i / n) * (w - padX * 2);
  const yAvoidedAt = (v: number) => mid - (v / maxY) * (mid - padY);
  const yShippedAt = (v: number) => mid + (v / maxY) * (mid - padY);

  const avoidedLine = series
    .map((p, i) => `${i === 0 ? "M" : "L"} ${xAt(p.x)} ${yAvoidedAt(p.yAvoided)}`)
    .join(" ");
  const shippedLine = series
    .map((p, i) => `${i === 0 ? "M" : "L"} ${xAt(p.x)} ${yShippedAt(p.yShipped)}`)
    .join(" ");

  const last = series[series.length - 1];
  const avoidedArea = `${avoidedLine} L ${xAt(last.x)} ${mid} L ${xAt(0)} ${mid} Z`;
  const shippedArea = `${shippedLine} L ${xAt(last.x)} ${mid} L ${xAt(0)} ${mid} Z`;

  function handleMove(e: React.MouseEvent<HTMLDivElement>) {
    const rect = wrapRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const ratio = (e.clientX - rect.left) / rect.width;
    const idx = Math.round(ratio * n);
    setHover(Math.min(series.length - 1, Math.max(0, idx)));
  }

  const hovered = hover !== null ? series[hover] : null;
  const tipLeftPct = hovered ? (xAt(hovered.x) / w) * 100 : 0;

  return (
    <div className="confidence-block">
      <div
        ref={wrapRef}
        className="chart-wrap"
        onMouseMove={handleMove}
        onMouseLeave={() => setHover(null)}
      >
        <div className="confidence-line" style={{ height }}>
          <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
            <defs>
              <linearGradient
                id={`caught-fill-${gradId}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor="var(--chart-caught)" stopOpacity="0.28" />
                <stop offset="100%" stopColor="var(--chart-caught)" stopOpacity="0" />
              </linearGradient>
              <linearGradient
                id={`shipped-fill-${gradId}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor="var(--chart-shipped)" stopOpacity="0" />
                <stop offset="100%" stopColor="var(--chart-shipped)" stopOpacity="0.22" />
              </linearGradient>
            </defs>

            <line
              className="chart-grid"
              x1={padX}
              y1={padY}
              x2={w - padX}
              y2={padY}
            />
            <line
              className="chart-grid"
              x1={padX}
              y1={h - padY}
              x2={w - padX}
              y2={h - padY}
            />
            <line
              className="baseline"
              x1={padX}
              y1={mid}
              x2={w - padX}
              y2={mid}
            />

            <path
              className="avoided-fill"
              d={avoidedArea}
              fill={`url(#caught-fill-${gradId})`}
            />
            <path
              className="shipped-fill"
              d={shippedArea}
              fill={`url(#shipped-fill-${gradId})`}
            />
            <path className="avoided-path" d={avoidedLine} pathLength={1} />
            <path className="shipped-path" d={shippedLine} pathLength={1} />

            <circle
              className="chart-end caught"
              cx={xAt(last.x)}
              cy={yAvoidedAt(last.yAvoided)}
              r={2.75}
            />
            <circle
              className="chart-end shipped"
              cx={xAt(last.x)}
              cy={yShippedAt(last.yShipped)}
              r={2.75}
            />

            {hovered ? (
              <>
                <line
                  className="chart-cursor"
                  x1={xAt(hovered.x)}
                  y1={padY}
                  x2={xAt(hovered.x)}
                  y2={h - padY}
                />
                <circle
                  className="chart-hover caught"
                  cx={xAt(hovered.x)}
                  cy={yAvoidedAt(hovered.yAvoided)}
                  r={3.25}
                />
                <circle
                  className="chart-hover shipped"
                  cx={xAt(hovered.x)}
                  cy={yShippedAt(hovered.yShipped)}
                  r={3.25}
                />
              </>
            ) : null}
          </svg>
        </div>
        {hovered ? (
          <div className="chart-tip" style={{ left: `${tipLeftPct}%`, top: 4 }}>
            <div className="tip-date">{formatDate(hovered.date)}</div>
            <div className="tip-row">
              <span className="tip-swatch caught" />
              {hovered.yAvoided} caught
            </div>
            <div className="tip-row">
              <span className="tip-swatch shipped" />
              {hovered.yShipped} shipped
            </div>
          </div>
        ) : null}
      </div>
      {showLegend ? (
        <div className="legend">
          <span className="legend-item">
            <span className="legend-swatch caught" /> Caught
          </span>
          <span className="legend-item">
            <span className="legend-swatch shipped" /> Shipped
          </span>
          {period ? <span className="legend-item faint">{period}</span> : null}
        </div>
      ) : null}
    </div>
  );
}
