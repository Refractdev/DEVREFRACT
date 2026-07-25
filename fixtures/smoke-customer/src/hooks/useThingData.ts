/**
 * P11 bad naming — vague hook extracted mid-session.
 * Fetch lives in a hook (should NOT trip fetch_in_component).
 */
import { useEffect, useState } from "react";

export function useThingData(id: string) {
  const [label, setLabel] = useState("…");
  const [raw, setRaw] = useState<unknown>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/thing/${id}`)
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        setRaw(data);
        setLabel(String((data as { name?: string })?.name ?? id));
      })
      .catch(() => {
        if (!cancelled) setLabel("error");
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  return { label, raw };
}
