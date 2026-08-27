# Smoke — o DevRefract limpa o código?

> **Data:** 2026-08-17T14:14:08.503Z
> **Engine:** 0.16.0 · **Catálogo:** 1.6.0-security-domain-architecture-contract
> **Repo:** `fixtures/smoke-customer` (Acme Checkout Portal, dívida plantada)
> **Ficheiros:** 29

## Resposta curta

Encontrou **27 findings**. Tinha **15 correções ready**; aplicou **1 ChangeSet atómico** (não 25 last-write-wins). Depois: **26 findings** (Δ -1). Ainda restam **14 Corrects ready** — um Accept aplica um movimento, não o lote. **12 findings** ficam em Advise/Refuse: a engine **explica**, não inventa um patch.

## O que foi detectado (antes)

| Signature | Count |
|-----------|------:|
| `business_logic_in_ui` | 1 |
| `dead_state` | 1 |
| `duplicate_logic` | 3 |
| `effect_deps_gap` | 2 |
| `effect_leak` | 1 |
| `fetch_in_component` | 8 |
| `layer_violation` | 1 |
| `missing_error_boundary` | 1 |
| `missing_timeout` | 3 |
| `prop_drilling` | 2 |
| `secret_in_source` | 1 |
| `state_explosion` | 3 |

## O que realmente mudou no código (depois de aplicar Corrects)

| Signature | Antes | Depois |
|-----------|------:|-------:|
| `business_logic_in_ui` | 1 | 1 |
| `dead_state` | 1 | 1 |
| `duplicate_logic` | 3 | 2 |
| `effect_deps_gap` | 2 | 2 |
| `effect_leak` | 1 | 1 |
| `fetch_in_component` | 8 | 8 |
| `layer_violation` | 1 | 1 |
| `missing_error_boundary` | 1 | 1 |
| `missing_timeout` | 3 | 3 |
| `prop_drilling` | 2 | 2 |
| `secret_in_source` | 1 | 1 |
| `state_explosion` | 3 | 3 |

Ficheiros reescritos: **3**

- `src/utils/_shared/formatMoney.ts`
- `src/utils/formatMoney.ts`
- `src/utils/moneyHelpers.ts`

## Correções aplicadas (um ChangeSet atómico)

| Signature | Ficheiro | Tier | Confiança | Ficheiros tocados |
|-----------|----------|------|----------:|-------------------|
| `duplicate_logic` | `src/utils/moneyHelpers.ts` | A | 99 | `src/utils/_shared/formatMoney.ts`, `src/utils/formatMoney.ts`, `src/utils/moneyHelpers.ts` |

## O que **não** limpa (honesto)

Estes findings existem e são reais, mas **não há patch determinístico** (ou o Act desceu). Um humano tem de decidir.
| Act | Signature | Ficheiro | Título |
|-----|-----------|----------|--------|
| advise | `dead_state` | `src/pages/Dashboard.tsx` | Dead React state |
| advise | `state_explosion` | `src/pages/CheckoutPage.tsx` | Excessive local state in one component |
| advise | `duplicate_logic` | `src/utils/impureDup.ts` | Duplicated logic across helpers |
| advise | `effect_deps_gap` | `src/components/OrderSummary.tsx` | Effect missing dependency |
| advise | `fetch_in_component` | `src/pages/CheckoutPage.tsx` | API request inside React component |
| advise | `fetch_in_component` | `src/pages/CheckoutPage.tsx` | API request inside React component |
| advise | `layer_violation` | `src/pages/CheckoutPage.tsx` | Layer / ownership boundary violation |
| advise | `business_logic_in_ui` | `src/pages/CheckoutPage.tsx` | Business logic inside UI component |
| advise | `missing_timeout` | `src/components/ProductTeaser.tsx` | Network call in effect without abort/timeout |
| advise | `missing_timeout` | `src/components/DynamicDepsFetch.tsx` | Network call in effect without abort/timeout |
| advise | `secret_in_source` | `src/api/client.ts` | Hardcoded secret detected in source |
| advise | `missing_error_boundary` | `src/App.tsx` | Missing error boundary around app shell |

## Diffs (prova de limpeza)

### `src/utils/_shared/formatMoney.ts`

```diff
--- a/src/utils/_shared/formatMoney.ts
+++ b/src/utils/_shared/formatMoney.ts
-
+export function formatMoney(cents: number, currency = "USD"): string {
+  const dollars = (cents / 100).toFixed(2);
+  if (currency === "USD") return `$${dollars}`;
+  return `${dollars} ${currency}`;
+}
+
```

### `src/utils/formatMoney.ts`

```diff
--- a/src/utils/formatMoney.ts
+++ b/src/utils/formatMoney.ts
-export function formatMoney(cents: number, currency = "USD"): string {
+export { formatMoney } from "./_shared/formatMoney";
-  const dollars = (cents / 100).toFixed(2);
+
-  if (currency === "USD") return `$${dollars}`;
+/** Identical body — trust-expansion Correct should forward to formatMoney */
-  return `${dollars} ${currency}`;
+export function formatMoneyAlias(cents: number, currency = "USD"): string {
-}
+  const dollars = (cents / 100).toFixed(2);
-
+  if (currency === "USD") return `$${dollars}`;
-/** Identical body — trust-expansion Correct should forward to formatMoney */
+  return `${dollars} ${currency}`;
-export function formatMoneyAlias(cents: number, currency = "USD"): string {
+}
-  const dollars = (cents / 100).toFixed(2);
+
-  if (currency === "USD") return `$${dollars}`;
+export function formatMoneyVerbose(cents: number): string {
-  return `${dollars} ${currency}`;
+  return `Amount: ${formatMoney(cents)}`;
-export function formatMoneyVerbose(cents: number): string {
-  return `Amount: ${formatMoney(cents)}`;
-}
-
```

### `src/utils/moneyHelpers.ts`

```diff
--- a/src/utils/moneyHelpers.ts
+++ b/src/utils/moneyHelpers.ts
-export function formatCurrencyDisplay(cents: number, currency = "USD"): string {
+import { formatMoney as __refractShared_formatMoney } from "./_shared/formatMoney";
-  const dollars = (cents / 100).toFixed(2);
+export function formatCurrencyDisplay(cents: number, currency = "USD") {
-  if (currency === "USD") return `$${dollars}`;
+  return __refractShared_formatMoney(cents, currency);
-  return `${dollars} ${currency}`;
+}
-}
+
-
+export function moneyLabel(cents: number): string {
-export function moneyLabel(cents: number): string {
+  return `Amount: ${formatCurrencyDisplay(cents)}`;
-  return `Amount: ${formatCurrencyDisplay(cents)}`;
+}
-}
+
-
```


## Como ler isto

- **Limpa** = Correct ready + apply + o mesmo finding some ou a signature desce de contagem, com diff visível.
- **Não promete limpar tudo** = Security e muita dívida estrutural ficam Advise. Isso é a lei de confiança, não um bug.
- Cópia aplicada em `fixtures/smoke-customer/.smoke-out/cleaned/`.
