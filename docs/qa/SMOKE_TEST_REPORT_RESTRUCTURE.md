# Smoke — Restructure live no Accept

> **Data:** 2026-08-17T14:14:10.520Z
> **Engine:** 0.16.0 · **Catálogo:** 1.6.0-security-domain-architecture-contract

## Resposta curta

MOVE apaga a origem, o commit shape leva `sha: null`, e um validate fail remove o destino no rollback.
O extract do POST Checkout (`JSON.stringify`) produz um `*Api.ts` que compila, sem params `JSON`/`stringify`.
`computeTotalCents` foi extraído com params (`cart`, `flags`, …) e call site reescrito.

## 1. MOVE live-shaped (`restructure-checkout`)

- Origem: `src/features/checkout/utils/pricing.ts`
- Destino: `src/features/checkout/domain/pricing.ts`
- Imports reescritos: **2**
- Source **undefined** depois do apply
- validateProject: **pass/warn**
- Commit tree delete: **sha: null**
- Fail injectado → rollback remove destino: **sim**

### Antes (source)

```ts
/** Pure pricing utility — candidate for MOVE_MODULE */
export function formatMoney(cents: number, currency = "USD"): string {
  return `${currency} ${(cents / 100).toFixed(2)}`;
}

export function calcTotal(cents: number, taxRate: number): number {
  return Math.round(cents * (1 + taxRate));
}

```

### Depois (destination)

```ts
/** Pure pricing utility — candidate for MOVE_MODULE */
export function formatMoney(cents: number, currency = "USD"): string {
  return `${currency} ${(cents / 100).toFixed(2)}`;
}

export function calcTotal(cents: number, taxRate: number): number {
  return Math.round(cents * (1 + taxRate));
}

```

## 2. Checkout extract (`smoke-customer`)

- Serviço: `src/pages/services/CheckoutPageApi.ts`
- Compila (sintaxe): **sim**
- Params JSON/stringify: **ausentes**

```ts
/** Extracted by Refract — service boundary */
export async function fetchCheckoutPageOrders(cartId: string, flags: CheckoutFlags, tax: TaxFlags, total: unknown, userId: string): Promise<Response> {
  return fetch("/api/orders", {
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
}

```

- Domain helper: params + call site

```ts
/** Extracted by Refract — UI domain logic boundary */
import type { Cart, CheckoutFlags, TaxFlags, UserProfile } from "../../types/models";

export function computeTotalCents(cart: Cart | null, flags: CheckoutFlags, profile: UserProfile | null, tax: TaxFlags): number {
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

```

## 3. Um ChangeSet (não 25 patches)

- Correction: `corr_b5f44848a32b71c938e22e23a4ae9f64` · `src/utils/moneyHelpers.ts`
- Ficheiros: `src/utils/_shared/formatMoney.ts`, `src/utils/formatMoney.ts`, `src/utils/moneyHelpers.ts`
- Apply: **ok**
- `layer_violation` 1 → 1 (não sobe)
- Typecheck subset tocado: **ok**

## Como ler isto

- Um sénior aplica **um** movimento: o módulo muda de sítio, os imports seguem, o ficheiro velho desaparece.
- Se o validate falhar, o destino criado some — não fica órfão.
- Extract com `JSON.stringify` nunca inventa `JSON: string` como parâmetro.
