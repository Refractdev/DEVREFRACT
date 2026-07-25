import React from "react";
import { formatPrice, calcDiscount } from "../../utils/pricing";

export function Cart({ lines }: { lines: Array<{ id: string; price: number }> }) {
  const [open, setOpen] = React.useState(true);
  const raw = lines.reduce((a, l) => a + l.price, 0);
  // duplicate pricing concern in UI
  const total = calcDiscount(raw, 0);

  return (
    <aside>
      <button type="button" onClick={() => setOpen(!open)}>
        Cart
      </button>
      {open ? (
        <div>
          {lines.map((l) => (
            <div key={l.id}>{formatPrice(l.price)}</div>
          ))}
          <strong>{formatPrice(total)}</strong>
        </div>
      ) : null}
    </aside>
  );
}
