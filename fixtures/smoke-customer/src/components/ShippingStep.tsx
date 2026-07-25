import type { Cart, CheckoutFlags, TaxFlags, UserProfile } from "../types/models";
import { AddressFields } from "./AddressFields";

/** Middle of prop drill chain */
export function ShippingStep({
  user,
  cart,
  tax,
  flags,
  onFlagsChange,
  onTaxChange,
}: {
  user: UserProfile | null;
  cart: Cart | null;
  tax: TaxFlags;
  flags: CheckoutFlags;
  onFlagsChange: (f: CheckoutFlags) => void;
  onTaxChange: (t: TaxFlags) => void;
}) {
  return (
    <fieldset>
      <legend>Shipping</legend>
      <AddressFields
        user={user}
        cart={cart}
        tax={tax}
        flags={flags}
        onFlagsChange={onFlagsChange}
        onTaxChange={onTaxChange}
      />
    </fieldset>
  );
}
