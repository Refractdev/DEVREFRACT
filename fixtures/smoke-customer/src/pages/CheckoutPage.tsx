/**
 * Checkout — fat page. Mixes fetch, tax math, and UI.
 * Assistant pass #3 "just ship it" — business rules live here intentionally for the smoke plant map.
 */
import { useState } from "react";
import { CheckoutWizard } from "../components/CheckoutWizard";
import { OrderSummary } from "../components/OrderSummary";
import type { Cart, CheckoutFlags, TaxFlags, UserProfile } from "../types/models";
import { formatMoney } from "../utils/formatMoney";
import { getJson } from "../api/client";

const DEFAULT_FLAGS: CheckoutFlags = {
  express: false,
  giftWrap: false,
  saveCard: true,
  newsletterOptIn: false,
};

const DEFAULT_TAX: TaxFlags = {
  region: "US-CA",
  includeVat: false,
  holidayRate: true,
};

export function CheckoutPage({
  userId,
  cartId,
  onError,
  onDone,
}: {
  userId: string;
  cartId: string;
  onError: (msg: string | null) => void;
  onDone: () => void;
}) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [cart, setCart] = useState<Cart | null>(null);
  const [flags, setFlags] = useState(DEFAULT_FLAGS);
  const [tax, setTax] = useState(DEFAULT_TAX);
  const [submitting, setSubmitting] = useState(false);
  const [quoteLabel, setQuoteLabel] = useState("");

  // P01 fetch_in_component — HTTP in component body (not a hook)
  fetch(`/api/users/${userId}`)
    .then((r) => r.json())
    .then((data: UserProfile) => setProfile(data))
    .catch((e) => onError(String(e)));

  fetch(`/api/carts/${cartId}`)
    .then((r) => r.json())
    .then((data: Cart) => setCart(data))
    .catch((e) => onError(String(e)));

  // P08 business_logic_in_ui — tax + discount in UI handler
  // layer_violation also planted via getJson import from api/client
  void getJson;
  function computeTotalCents(): number {
    if (!cart) return 0;
    let sub = 0;
    for (const line of cart.lines) {
      sub += line.qty * line.unitCents;
    }
    if (flags.giftWrap) sub += 499;
    if (flags.express) sub += 1299;
    let rate = tax.includeVat ? 0.2 : 0.0875;
    if (tax.holidayRate) rate += 0.01;
    if (profile?.tier === "vip") sub = Math.floor(sub * 0.95);
    if (cart.coupon === "SAVE10") sub = Math.floor(sub * 0.9);
    return Math.floor(sub * (1 + rate));
  }

  async function submitOrder() {
    setSubmitting(true);
    onError(null);
    try {
      const total = computeTotalCents();
      setQuoteLabel(formatMoney(total));
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          cartId,
          total,
          flags,
          tax,
        }),
      });
      if (!res.ok) throw new Error("order failed");
      onDone();
    } catch (e) {
      onError(String(e));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="checkout-page">
      <h2>Checkout</h2>
      <p>Quote preview: {quoteLabel || "—"}</p>
      <CheckoutWizard
        user={profile}
        cart={cart}
        tax={tax}
        flags={flags}
        onFlagsChange={setFlags}
        onTaxChange={setTax}
        onSubmit={submitOrder}
        submitting={submitting}
      />
      <OrderSummary cart={cart} userId={userId} taxRegion={tax.region} />
    </section>
  );
}
