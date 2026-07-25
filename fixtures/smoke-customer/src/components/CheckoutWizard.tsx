/**
 * P05 prop_drilling — passes user/cart/tax/flags through intermediate shells
 * that only forward props.
 */
import type { Cart, CheckoutFlags, TaxFlags, UserProfile } from "../types/models";
import { PaymentStep } from "./PaymentStep";
import { ShippingStep } from "./ShippingStep";

export function CheckoutWizard({
  user,
  cart,
  tax,
  flags,
  onFlagsChange,
  onTaxChange,
  onSubmit,
  submitting,
}: {
  user: UserProfile | null;
  cart: Cart | null;
  tax: TaxFlags;
  flags: CheckoutFlags;
  onFlagsChange: (f: CheckoutFlags) => void;
  onTaxChange: (t: TaxFlags) => void;
  onSubmit: () => void;
  submitting: boolean;
}) {
  return (
    <div className="wizard">
      <ShippingStep
        user={user}
        cart={cart}
        tax={tax}
        flags={flags}
        onFlagsChange={onFlagsChange}
        onTaxChange={onTaxChange}
      />
      <PaymentStep
        user={user}
        cart={cart}
        tax={tax}
        flags={flags}
        onFlagsChange={onFlagsChange}
        onSubmit={onSubmit}
        submitting={submitting}
      />
    </div>
  );
}
