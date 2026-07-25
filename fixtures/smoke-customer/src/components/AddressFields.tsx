import type { Cart, CheckoutFlags, TaxFlags, UserProfile } from "../types/models";

/** Leaf of P05 prop-drilling chain */
export function AddressFields({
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
  void onFlagsChange;
  void onTaxChange;
  return (
    <div className="address-fields">
      <span>{user?.name ?? "guest"}</span>
      <span>{cart?.id ?? "—"}</span>
      <span>{tax.region}</span>
      <span>{flags.saveCard ? "save" : "nosave"}</span>
    </div>
  );
}
