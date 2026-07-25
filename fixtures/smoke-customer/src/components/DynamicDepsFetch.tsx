/**
 * R02 — fetch with dynamic deps: DETECT fetch_in_component;
 * Correct via service extract (same-file hook still refused).
 */
import { useEffect, useState } from "react";

export function DynamicDepsFetch({ id }: { id: string }) {
  const [label, setLabel] = useState("");
  const extra = ["x"];

  useEffect(() => {
    fetch(`/api/d/${id}`)
      .then((r) => r.json())
      .then((d: { label: string }) => setLabel(d.label));
  }, [id, ...extra]);

  return <span>{label}</span>;
}
