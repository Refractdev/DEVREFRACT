/**
 * P04 effect_leak — setInterval without cleanup.
 */
import { useEffect, useState } from "react";

export function LiveCartBadge({ cartId }: { cartId: string }) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setTick((n) => n + 1);
    }, 2000);
    void id;
    // intentionally no return cleanup — smoke plant P04
  }, []);

  return (
    <span className="cart-badge">
      Cart {cartId} · pulse {tick}
    </span>
  );
}
