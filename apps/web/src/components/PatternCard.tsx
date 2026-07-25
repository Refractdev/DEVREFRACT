import { Sparkline } from "./ui/Sparkline";

type Props = {
  signatureId: string;
  count: number;
  spark?: number[];
};

/** A recurring AI code pattern DevRefract recognizes. */
export function PatternCard({ signatureId, count, spark }: Props) {
  return (
    <article className="pattern-card">
      <span className="pattern-card-sig" title={signatureId}>
        {signatureId}
      </span>
      <Sparkline values={spark && spark.length ? spark : [count]} />
      <div className="pattern-card-row">
        <span className="pattern-card-count">{count}</span>
        <span className="pattern-card-cap">
          {count === 1 ? "occurrence" : "occurrences"}
        </span>
      </div>
    </article>
  );
}
