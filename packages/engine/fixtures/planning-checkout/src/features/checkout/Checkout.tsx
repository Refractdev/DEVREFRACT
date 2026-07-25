import React from "react";
import { chargePayment } from "../services/payment";
import { formatPrice, calcDiscount } from "../utils/pricing";

/**
 * Intentionally mixed: presentation + API + pricing rules + heavy local state.
 * Planning fixture for Phase C — domain-level ImprovementPlan.
 */
export function Checkout({ cartId }: { cartId: string }) {
  const [items, setItems] = React.useState<string[]>([]);
  const [total, setTotal] = React.useState(0);
  const [coupon, setCoupon] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [step, setStep] = React.useState(0);
  const [tax, setTax] = React.useState(0);

  React.useEffect(() => {
    setLoading(true);
    void fetch(`/api/checkout/${cartId}`)
      .then((r) => r.json())
      .then((data) => {
        setItems(data.items ?? []);
        const base = (data.items ?? []).reduce(
          (acc: number, _: string, i: number) => acc + (i + 1) * 10,
          0,
        );
        // business rule inside UI
        const discounted = calcDiscount(base, coupon ? 0.1 : 0);
        const withTax = discounted * 1.23;
        setTotal(withTax);
        setTax(withTax - discounted);
        setLoading(false);
      })
      .catch((e) => {
        setError(String(e));
        setLoading(false);
      });
  }, [cartId, coupon]);

  async function pay() {
    await chargePayment(total);
    setStep(2);
  }

  return (
    <div>
      <h1>Checkout</h1>
      {loading ? <p>Loading…</p> : null}
      {error ? <p>{error}</p> : null}
      <ul>
        {items.map((it) => (
          <li key={it}>{it}</li>
        ))}
      </ul>
      <p>Total {formatPrice(total)} (tax {formatPrice(tax)})</p>
      <input value={coupon} onChange={(e) => setCoupon(e.target.value)} />
      <button type="button" onClick={() => void pay()}>
        Pay
      </button>
      <button type="button" onClick={() => setStep(step + 1)}>
        Next {step}
      </button>
    </div>
  );
}
