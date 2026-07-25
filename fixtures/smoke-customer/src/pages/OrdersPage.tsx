/**
 * Orders list — fetch in UI, no timeout (P09 / P15).
 */
import { useState } from "react";

type OrderRow = { id: string; totalCents: number; status: string };

export function OrdersPage({
  userId,
  onError,
}: {
  userId: string;
  onError: (msg: string | null) => void;
}) {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(false);

  // P15 fetch_in_component + P09 missing_timeout (no AbortSignal / timeout)
  function loadOrders() {
    setLoading(true);
    fetch(`/api/orders?user=${userId}`)
      .then((r) => r.json())
      .then((data: OrderRow[]) => setOrders(data))
      .catch((e) => onError(String(e)))
      .finally(() => setLoading(false));
  }

  return (
    <section className="orders">
      <h2>Orders</h2>
      <button type="button" onClick={loadOrders} disabled={loading}>
        {loading ? "Loading…" : "Refresh"}
      </button>
      <ul>
        {orders.map((o) => (
          <li key={o.id}>
            {o.id} — {o.status} — {o.totalCents}
          </li>
        ))}
      </ul>
    </section>
  );
}
