type Props = {
  text: string;
  tone?: "default" | "healthy" | "attention";
};

/** Typographic verdict line — shared language with GitHub comments. */
export function Verdict({ text, tone = "default" }: Props) {
  const cls =
    tone === "healthy"
      ? "verdict healthy settle"
      : tone === "attention"
        ? "verdict attention settle"
        : "verdict settle";
  return <p className={cls}>{text}</p>;
}
