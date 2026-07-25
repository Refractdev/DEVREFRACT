type Props = {
  values: number[];
  height?: number;
};

/** Tiny inline bar sparkline. Purely decorative. */
export function Sparkline({ values, height = 24 }: Props) {
  if (values.length === 0) return null;
  const max = Math.max(1, ...values);
  const gap = 2;
  const barWidth = Math.max(2, (100 - gap * (values.length - 1)) / values.length);

  return (
    <svg
      className="sparkline"
      viewBox={`0 0 100 ${height}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {values.map((v, i) => {
        const h = Math.max(1, (v / max) * height);
        return (
          <rect
            key={i}
            x={i * (barWidth + gap)}
            y={height - h}
            width={barWidth}
            height={h}
            rx={1}
          />
        );
      })}
    </svg>
  );
}
