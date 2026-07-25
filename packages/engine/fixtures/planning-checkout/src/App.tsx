import { Checkout } from "./features/checkout/Checkout";
import { Cart } from "./features/checkout/Cart";

export function App() {
  return (
    <>
      <Cart lines={[{ id: "1", price: 10 }]} />
      <Checkout cartId="c1" />
    </>
  );
}
