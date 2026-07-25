import { useEffect, useState } from "react";
import { formatMoney, calcTotal } from "./utils/pricing";

/**
 * Mixed responsibilities: presentation + fetch + pricing — Phase E fixture.
 */
export function CheckoutPanel({ cartId }: { cartId: string }) {
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetch(`/api/checkout/${cartId}`)
      .then((r) => r.json())
      .then((data: { cents: number }) => {
        if (!cancelled) setTotal(calcTotal(data.cents, 0.2));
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
  }, [cartId]);

  if (loading) return <div>Loading…</div>;
  if (error) return <div>{error}</div>;
  return <div>Total {formatMoney(total)}</div>;
}
