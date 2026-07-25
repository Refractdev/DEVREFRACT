/** Half-baked cart hook left from a cancelled extraction. */
import { useState } from "react";
import type { Cart } from "../types/models";

export function useCartMaybe(initial?: Cart | null) {
  const [cart, setCart] = useState<Cart | null>(initial ?? null);
  const [dirty, setDirty] = useState(false);

  function markDirty() {
    setDirty(true);
  }

  return { cart, setCart, dirty, markDirty };
}
