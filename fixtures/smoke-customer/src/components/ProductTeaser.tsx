/**
 * Product teaser — useEffect+fetch with loading/error for Tier-A path after sandbox.
 */
import { useEffect, useState } from "react";

export function ProductTeaser({ productId }: { productId: string }) {
  const [title, setTitle] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetch(`/api/products/${productId}`)
      .then((r) => r.json())
      .then((data: { title: string }) => {
        if (!cancelled) setTitle(data.title);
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
  }, [productId]);

  if (loading) return <div className="teaser">Loading…</div>;
  if (error) return <div className="teaser err">{error}</div>;
  return <div className="teaser">{title ?? "…"}</div>;
}
