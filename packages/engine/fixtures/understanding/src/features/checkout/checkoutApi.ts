export interface CheckoutData {
  total: number;
  items: string[];
}

export async function fetchCheckout(cartId: string): Promise<CheckoutData> {
  const res = await fetch(`/api/checkout/${cartId}`);
  return res.json() as Promise<CheckoutData>;
}
