import React from "react";
import { fetchCheckout } from "./checkoutApi";
import { validateCheckout } from "./validateCheckout";
import { useCart } from "../../hooks/useCart";
import { Button } from "../../components/Button";

export function CheckoutPage({ cartId }: { cartId: string }) {
  const cart = useCart(cartId);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    void fetchCheckout(cartId).then((data) => {
      const result = validateCheckout(data);
      if (!result.ok) setError(result.message);
    });
  }, [cartId]);

  return (
    <div>
      <h1>Checkout</h1>
      <p>{cart.total}</p>
      {error ? <p>{error}</p> : null}
      <Button label="Pay" />
    </div>
  );
}
