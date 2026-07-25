import { useEffect, useState } from "react";

/**
 * Extractable fetch_in_component — static deps, for Phase D service extract.
 */
export function ProductCard({ id }: { id: string }) {
  const [data, setData] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetch(`/api/products/${id}`)
      .then((r) => r.text())
      .then((text) => {
        if (!cancelled) setData(text);
      })
      .catch((e) => {
        if (!cancelled) setError(String(e));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) return <div>Loading…</div>;
  if (error) return <div>{error}</div>;
  return <div>{data ?? "…"}</div>;
}
