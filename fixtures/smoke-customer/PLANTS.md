# Plant map — Acme Checkout Portal — production trust 0.5

| Plant | File | Expect |
|-------|------|--------|
| P01–P16 | (see prior) | DETECT as before |
| N05 | ManualRefreshButton | missing_timeout **MISS** |
| R01 | `utils/impureDup.ts` | duplicate_logic DETECT, **no Correct** |
| R02 | `DynamicDepsFetch.tsx` | fetch_in_component DETECT, **Correct** via service extract |

Success = correct refusals, not more patches.
