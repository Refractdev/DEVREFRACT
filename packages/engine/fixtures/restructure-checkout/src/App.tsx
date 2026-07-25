import { CheckoutPanel } from "./features/checkout/CheckoutPanel";
import { CartLine } from "./features/checkout/CartLine";

export function App() {
  return (
    <>
      <CartLine cents={1000} />
      <CheckoutPanel cartId="c1" />
    </>
  );
}
