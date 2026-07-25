/**
 * P02 / P14 effect_deps_gap — effects that close over props without deps.
 */
import { useEffect, useState } from "react";
import type { Cart } from "../types/models";
import { formatMoney } from "../utils/formatMoney";

export function OrderSummary({
  cart,
  userId,
  taxRegion,
}: {
  cart: Cart | null;
  userId: string;
  taxRegion: string;
}) {
  const [headline, setHeadline] = useState("");
  const [regionNote, setRegionNote] = useState("");

  // P02 effect_deps_gap — references userId, no dependency array
  useEffect(() => {
    setHeadline(`Summary for ${userId}`);
  });

  // P14 effect_deps_gap — taxRegion missing from deps
  useEffect(() => {
    setRegionNote(`Tax region locked: ${taxRegion}`);
  }, []);

  const subtotal =
    cart?.lines.reduce((s, l) => s + l.qty * l.unitCents, 0) ?? 0;

  return (
    <aside className="order-summary">
      <h3>{headline}</h3>
      <p>{regionNote}</p>
      <ul>
        {(cart?.lines ?? []).map((l) => (
          <li key={l.sku}>
            {l.title} × {l.qty} — {formatMoney(l.unitCents)}
          </li>
        ))}
      </ul>
      <strong>Subtotal {formatMoney(subtotal)}</strong>
    </aside>
  );
}
