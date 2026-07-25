import type { CheckoutData } from "./checkoutApi";

export function validateCheckout(data: CheckoutData): {
  ok: boolean;
  message: string;
} {
  if (data.total <= 0) {
    return { ok: false, message: "Empty cart" };
  }
  return { ok: true, message: "" };
}
