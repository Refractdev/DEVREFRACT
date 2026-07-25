import type { Cart, CheckoutFlags, TaxFlags, UserProfile } from "../types/models";
import { formatCurrencyDisplay } from "../utils/moneyHelpers";

export function PaymentStep({
  user,
  cart,
  tax,
  flags,
  onFlagsChange,
  onSubmit,
  submitting,
}: {
  user: UserProfile | null;
  cart: Cart | null;
  tax: TaxFlags;
  flags: CheckoutFlags;
  onFlagsChange: (f: CheckoutFlags) => void;
  onSubmit: () => void;
  submitting: boolean;
}) {
  const rough =
    cart?.lines.reduce((s, l) => s + l.qty * l.unitCents, 0) ?? 0;

  return (
    <fieldset>
      <legend>Payment</legend>
      <p>
        {user?.tier} — approx {formatCurrencyDisplay(rough)} ({tax.region})
      </p>
      <label>
        <input
          type="checkbox"
          checked={flags.saveCard}
          onChange={(e) => onFlagsChange({ ...flags, saveCard: e.target.checked })}
        />
        Save card
      </label>
      <label>
        <input
          type="checkbox"
          checked={flags.newsletterOptIn}
          onChange={(e) =>
            onFlagsChange({ ...flags, newsletterOptIn: e.target.checked })
          }
        />
        Newsletter
      </label>
      <button type="button" disabled={submitting} onClick={onSubmit}>
        {submitting ? "Placing…" : "Place order"}
      </button>
    </fieldset>
  );
}
