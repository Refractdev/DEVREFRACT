export async function chargePayment(amount: number): Promise<{ ok: boolean }> {
  const res = await fetch("/api/pay", {
    method: "POST",
    body: JSON.stringify({ amount }),
  });
  return { ok: res.ok };
}
