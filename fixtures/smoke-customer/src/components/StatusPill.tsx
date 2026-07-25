import { useState } from "react";

/** Tiny presentational helper used to pad file count / inconsistency */
export function StatusPill({ text }: { text: string }) {
  const [hovered, setHovered] = useState(false);
  return (
    <span
      className={hovered ? "pill hot" : "pill"}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {text}
    </span>
  );
}
