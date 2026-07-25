/**
 * Ambiguous fetch — render-body fetch (not useEffect) — Advise, no Correct.
 */
import { useState } from "react";

export function InlineFetchCard({ id }: { id: string }) {
  const [label, setLabel] = useState("");

  fetch(`/api/label/${id}`)
    .then((r) => r.json())
    .then((d: { label: string }) => setLabel(d.label));

  return <span>{label}</span>;
}
