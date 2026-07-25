export async function chargePayment(amount: number): Promise<boolean> {
  const res = await fetch("/api/pay", {
    method: "POST",
    body: JSON.stringify({ amount }),
  });
  return res.ok;
}
