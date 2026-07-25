# Smoke Test Report — DevRefract Engine

**Engine:** v0.16.0
**Catálogo:** v1.6.0-security-domain-architecture-contract
**Data:** 2026-07-25T16:54:30.540Z
**Duração total:** 54.8s
**Ficheiros analisados:** 30

## Objetivo

Provar que a engine consegue analisar um repositório React + TypeScript realista,
encontrar problemas estruturais em 16 categorias de deteção, gerar plano de melhoria,
preparar mudanças, aplicar correções ready e validar o resultado.

## Estrutura do Repositório Criado

```
smoke-test-repo/
├── package.json
├── tsconfig.json
├── src/
│   ├── main.tsx              # Entry point React
│   ├── App.tsx               # P10: missing_error_boundary
│   ├── api/
│   │   ├── client.ts         # P12: secret_in_source
│   │   └── orders.ts         # Serviço limpo
│   ├── services/
│   │   └── payment.ts        # Serviço limpo
│   ├── pages/
│   │   ├── HomePage.tsx      # P01: fetch_in_component, P08: business_logic_in_ui
│   │   ├── CheckoutPage.tsx  # P01, P08, P11: layer_violation
│   │   └── DashboardPage.tsx # P03: state_explosion, P07: dead_state
│   ├── components/
│   │   ├── Layout.tsx        # P05: prop_drilling
│   │   ├── Sidebar.tsx       # P05: prop_drilling
│   │   ├── UserProfile.tsx   # Folha do prop_drilling
│   │   ├── OrderSummary.tsx  # P02: effect_deps_gap
│   │   ├── LiveBadge.tsx     # P04: effect_leak
│   │   ├── SearchBox.tsx     # P09: missing_timeout
│   │   ├── ProductList.tsx   # P01: fetch_in_component
│   │   ├── GiganticComponent.tsx  # 200+ linhas, responsabilidades mistas
│   │   └── ErrorFallback.tsx # ErrorBoundary (não usado) — controlo negativo
│   ├── hooks/
│   │   ├── useUser.ts        # Hook bem estruturado — controlo negativo
│   │   ├── useProducts.ts    # Hook com lógica de negócio
│   │   └── useAuth.ts        # P16: weak_cryptography
│   ├── utils/
│   │   ├── formatPrice.ts    # P06: duplicate_logic (formatPrice)
│   │   ├── moneyUtils.ts     # P06: duplicate_logic (idêntico a formatPrice)
│   │   ├── validators.ts     # Utilitários
│   │   └── legacy.ts         # Código morto (nunca importado)
│   ├── unsafe/
│   │   ├── evalUsage.ts      # P13: dangerous_code_execution
│   │   ├── shellExec.ts      # P14: unsafe_command_execution
│   │   └── sqlBuild.ts       # P15: sql_injection_risk
│   └── types/
│       └── index.ts          # Definições de tipos
└── .smoke-out/               # Output do teste
```

## Problemas Introduzidos

| ID | Detector | Ficheiro | Problema |
|----|----------|----------|----------|
| P01a | `fetch_in_component` | src/pages/HomePage.tsx | fetch() in fetch callback inside component body |
| P01b | `fetch_in_component` | src/pages/CheckoutPage.tsx | fetch() in placeOrder handler inside component |
| P01c | `fetch_in_component` | src/components/ProductList.tsx | fetch() in loadProducts inside component |
| P01d | `fetch_in_component` | src/components/GiganticComponent.tsx | fetch() in submit handler inside component |
| P02a | `effect_deps_gap` | src/components/OrderSummary.tsx | useEffect missing taxRegion in deps |
| P02b | `effect_deps_gap` | src/components/OrderSummary.tsx | useEffect with no deps array at all |
| P03 | `state_explosion` | src/pages/DashboardPage.tsx | 7 useState calls in DashboardPage |
| P04 | `effect_leak` | src/components/LiveBadge.tsx | setInterval in useEffect without cleanup |
| P05a | `prop_drilling` | src/components/Layout.tsx | Layout forwards user/cart/notifications to Sidebar |
| P05b | `prop_drilling` | src/components/Sidebar.tsx | Sidebar forwards user/cart/notifications to UserProfile |
| P06 | `duplicate_logic` | src/utils/moneyUtils.ts | formatPrice identical to formatPrice in formatPrice.ts |
| P07 | `dead_state` | src/pages/DashboardPage.tsx | neverUsed useState never read |
| P08a | `business_logic_in_ui` | src/pages/HomePage.tsx | computeTotal with 7+ branches and multi arith in component |
| P08b | `business_logic_in_ui` | src/pages/CheckoutPage.tsx | computeTotalCents with 5+ branches and multi arith in component |
| P09 | `missing_timeout` | src/components/SearchBox.tsx | fetch in useEffect without AbortSignal or cleanup |
| P10 | `missing_error_boundary` | src/App.tsx | App exported without ErrorBoundary reference |
| P11 | `layer_violation` | src/pages/CheckoutPage.tsx | UI page importing from api/orders |
| P12 | `secret_in_source` | src/api/client.ts | Hardcoded Stripe sk_live key and AWS AKIA key |
| P13 | `dangerous_code_execution` | src/unsafe/evalUsage.ts | Direct eval() call |
| P14 | `unsafe_command_execution` | src/unsafe/shellExec.ts | execSync with shell:true and dynamic argument |
| P15 | `sql_injection_risk` | src/unsafe/sqlBuild.ts | SQL query built via template with interpolated userId |
| P16 | `weak_cryptography` | src/hooks/useAuth.ts | Math.random() for token generation + md5 hash |

## Resultados da Deteção

### Matriz de Acerto

| Métrica | Valor |
|---------|-------|
| Total de plantas | 25 |
| True positives | 20 |
| False negatives | 2 |
| Unexpected detects | 0 |
| Expected misses | 3 |
| Taxa de acerto (TPR) | 91% |

### Falsos Negativos (não detetou, mas devia)

| Planta | Signature | Ficheiro |
|--------|-----------|----------|
| P01a | `fetch_in_component` | src/pages/HomePage.tsx |
| P05a | `prop_drilling` | src/components/Layout.tsx |

### Contagens por Signature (Antes)

| Signature | Contagem |
|-----------|---------|
| `business_logic_in_ui` | 3 |
| `dangerous_code_execution` | 2 |
| `dead_state` | 5 |
| `duplicate_logic` | 1 |
| `effect_deps_gap` | 2 |
| `effect_leak` | 1 |
| `fetch_in_component` | 6 |
| `layer_violation` | 3 |
| `missing_error_boundary` | 1 |
| `missing_timeout` | 3 |
| `prop_drilling` | 1 |
| `secret_in_source` | 2 |
| `sql_injection_risk` | 2 |
| `state_explosion` | 5 |
| `unsafe_command_execution` | 2 |
| `weak_cryptography` | 1 |

## Corretude

| Detalhe | Valor |
|---------|-------|
| Total instances | 40 |
| Correções geradas | 25 |
| Correções ready | 25 |
| Correções non-ready | 0 |
| Verdict state | corrections_ready |

### Detalhe das Correções Ready

| Signature | Ficheiro | targetGone | SameBefore | SameAfter |
|-----------|----------|------------|------------|-----------|
| `layer_violation` | src/pages/CheckoutPage.tsx | true | 1 | 1 |
| `fetch_in_component` | src/components/ProductList.tsx | true | 1 | 0 |
| `duplicate_logic` | src/utils/moneyUtils.ts | true | 1 | 0 |
| `dead_state` | src/pages/DashboardPage.tsx | true | 2 | 1 |
| `effect_deps_gap` | src/components/OrderSummary.tsx | true | 2 | 1 |
| `layer_violation` | src/components/GiganticComponent.tsx | true | 1 | 1 |
| `dead_state` | src/components/OrderSummary.tsx | true | 1 | 0 |
| `business_logic_in_ui` | src/pages/HomePage.tsx | true | 1 | 0 |
| `dead_state` | src/pages/HomePage.tsx | true | 1 | 0 |
| `prop_drilling` | src/components/Sidebar.tsx | true | 1 | 0 |
| `missing_timeout` | src/components/SearchBox.tsx | true | 1 | 0 |
| `fetch_in_component` | src/components/SearchBox.tsx | true | 1 | 0 |
| `fetch_in_component` | src/pages/CheckoutPage.tsx | true | 1 | 0 |
| `effect_deps_gap` | src/components/OrderSummary.tsx | true | 2 | 1 |
| `effect_leak` | src/components/LiveBadge.tsx | true | 1 | 0 |
| `fetch_in_component` | src/components/OrderSummary.tsx | true | 2 | 1 |
| `missing_error_boundary` | src/App.tsx | true | 1 | 0 |
| `state_explosion` | src/pages/HomePage.tsx | true | 1 | 0 |
| `fetch_in_component` | src/components/OrderSummary.tsx | true | 2 | 1 |
| `business_logic_in_ui` | src/pages/CheckoutPage.tsx | true | 1 | 0 |
| `state_explosion` | src/components/GiganticComponent.tsx | true | 1 | 0 |
| `missing_timeout` | src/components/OrderSummary.tsx | true | 2 | 1 |
| `layer_violation` | src/pages/HomePage.tsx | true | 1 | 1 |
| `fetch_in_component` | src/components/GiganticComponent.tsx | true | 1 | 0 |
| `missing_timeout` | src/components/OrderSummary.tsx | true | 2 | 1 |

## Validação (Mutation Lifecycle)

| Flow | Verdict | Lifecycle | RolledBack |
|------|---------|-----------|------------|
| mutation_lifecycle | fail | failed | true |
| apply_correction_validation | fail | failed | true |

## Comparação Antes / Depois

| Métrica | Antes | Depois | Delta |
|---------|-------|--------|-------|
| Total instances | 40 | 36 | 4 |
| Resolvidas | — | — | 4 (10%) |

### Por Signature

| Signature | Antes | Depois | Delta | Resolvida |
|-----------|-------|--------|-------|-----------|
| `business_logic_in_ui` | 3 | 2 | +1 | ✅ |
| `dangerous_code_execution` | 2 | 2 | +0 | ➡️ |
| `dead_state` | 5 | 6 | -1 | ⚠️ |
| `duplicate_logic` | 1 | 1 | +0 | ➡️ |
| `effect_deps_gap` | 2 | 2 | +0 | ➡️ |
| `effect_leak` | 1 | 0 | +1 | ✅ |
| `fetch_in_component` | 6 | 3 | +3 | ✅ |
| `layer_violation` | 3 | 7 | -4 | ⚠️ |
| `missing_error_boundary` | 1 | 0 | +1 | ✅ |
| `missing_timeout` | 3 | 1 | +2 | ✅ |
| `prop_drilling` | 1 | 0 | +1 | ✅ |
| `secret_in_source` | 2 | 2 | +0 | ➡️ |
| `sql_injection_risk` | 2 | 2 | +0 | ➡️ |
| `state_explosion` | 5 | 5 | +0 | ➡️ |
| `unsafe_command_execution` | 2 | 2 | +0 | ➡️ |
| `weak_cryptography` | 1 | 1 | +0 | ➡️ |

### Regressões

As seguintes signatures aumentaram após correção:
- `layer_violation`
- `dead_state`

## Architecture Contract

| Campo | Valor |
|-------|-------|
| Postura | balanced |
| Signatures ativas | 17 |
| Boundary rules | 4 |
| Contract violations | 0 |

## Improvement Plan (Plano de Melhoria)

| Campo | Valor |
|-------|-------|
| Scope | repository |
| Summary | Proposed 10 improvement steps across api, pages, unsafe from 40 open Instances. Steps are recommendations only — Phase C does not execute changes. |
| Overall Risk | high |
| Overall Confidence | 87% |
| Domínios | api, pages, unsafe |
| Plan Steps | 10 |

**Passo 1:** Remediate security integrity issues in Cross-cutting
- Descrição: Security-domain findings in cross-cutting areas indicate software integrity risks. Signatures: weak_cryptography. Automatic remediation is refused when Evidence is incomplete — prefer manual env/config moves and parameterized APIs.
- Risco: medium | Confiança: 79%
- Affected files: 1
- Instances relacionadas: 1

**Passo 2:** Stabilize local correctness in Cross-cutting
- Descrição: High-confidence, reversible Correct-class findings in cross-cutting areas should land before broader structural moves.
- Risco: low | Confiança: 94%
- Affected files: 3
- Instances relacionadas: 6

**Passo 3:** Separate Cross-cutting responsibilities
- Descrição: cross-cutting areas mixes concerns that should not share one boundary. Observed responsibilities: presentation, data access, and business rules. Related findings (business_logic_in_ui, fetch_in_component, layer_violation, prop_drilling) support a domain-level separation strategy before further structural work.
- Risco: medium | Confiança: 91%
- Affected files: 5
- Instances relacionadas: 8

**Passo 4:** Extract duplicated logic in Cross-cutting
- Descrição: Repeated pure logic was detected across cross-cutting areas. Extract shared utilities after ownership boundaries are clear.
- Risco: low | Confiança: 94%
- Affected files: 1
- Instances relacionadas: 1

**Passo 5:** Reduce state complexity in Cross-cutting
- Descrição: State ownership in cross-cutting areas is unclear or overloaded. Simplify state after responsibilities are separated.
- Risco: medium | Confiança: 90%
- Affected files: 3
- Instances relacionadas: 3

**Passo 6:** Address remaining Cross-cutting findings
- Descrição: Residual findings in cross-cutting areas that do not yet form a stronger domain narrative.
- Risco: medium | Confiança: 94%
- Affected files: 1
- Instances relacionadas: 1

**Passo 7:** Separate pages responsibilities
- Descrição: the pages domain mixes concerns that should not share one boundary. Observed responsibilities: presentation. Related findings (business_logic_in_ui, fetch_in_component, layer_violation) support a domain-level separation strategy before further structural work.
- Risco: medium | Confiança: 94%
- Affected files: 2
- Instances relacionadas: 5

**Passo 8:** Reduce state complexity in pages
- Descrição: State ownership in the pages domain is unclear or overloaded. Simplify state after responsibilities are separated.
- Risco: medium | Confiança: 87%
- Affected files: 3
- Instances relacionadas: 7

**Passo 9:** Remediate security integrity issues in api
- Descrição: Security-domain findings in the api domain indicate software integrity risks. Signatures: secret_in_source. Automatic remediation is refused when Evidence is incomplete — prefer manual env/config moves and parameterized APIs.
- Risco: high | Confiança: 89%
- Affected files: 1
- Instances relacionadas: 2

**Passo 10:** Remediate security integrity issues in unsafe
- Descrição: Security-domain findings in the unsafe domain indicate software integrity risks. Signatures: dangerous_code_execution, sql_injection_risk, unsafe_command_execution. Automatic remediation is refused when Evidence is incomplete — prefer manual env/config moves and parameterized APIs.
- Risco: high | Confiança: 55%
- Affected files: 3
- Instances relacionadas: 6

## Restructure Plans

| Plan | Type | Operations | Confidence |
|------|------|------------|------------|
| rsp_1q2fjpo | Cross-cutting | 1 | 79% |
| rsp_87kamh | Cross-cutting | 2 | 88% |
| rsp_wi78t1 | pages | 2 | 88% |

## Limitações Encontradas

- **Falsos negativos:** 2 plantas não foram detetadas: P01a (fetch_in_component), P05a (prop_drilling)
- **Código morto:** Engine não deteta funções exportadas mas nunca importadas — isto é esperado (fora do scope dos detectores atuais).
- **Ficheiros grandes:** GiganticComponent.tsx (200+ linhas) não é detetado como problema de tamanho — não há detector de "componente gigante".
- **Responsabilidades mistas:** A engine deteta business_logic_in_ui mas não "componente com demasiadas responsabilidades".
- **Hooks mal organizados:** useProducts.ts tem fetch + reduce + formatação, mas a engine não tem detector específico para "hook confuso".

## Bugs Encontrados na Engine

Nenhum bug crítico encontrado na Engine durante este smoke test.

## Melhorias Recomendadas

1. **Detector de código morto:** Detetar exports que nunca são importados por nenhum módulo do repositório.
2. **Detector de ficheiro gigante:** Sinalizar ficheiros com >200 linhas ou >3 responsabilidades.
3. **Detector de hook confuso:** Sinalizar hooks que misturam fetch, formatação, e lógica de negócio.
4. **Prop-drilling multi-ficheiro:** Melhorar deteção de cadeias de prop-drilling com 3+ níveis.
5. **Integrity score:** Considerar expor uma métrica de "saúde estrutural" do repositório.

## Workflow Gaps

- A validação `tsc` não foi executada (depende de instalação de tipos no diretório temporário).
- Security domain permanece Advise-only — sem correções automáticas.
- Restructure Plans requerem aprovação humana — não são aplicados automaticamente.

## Performance

| Fase | Duração (ms) |
|------|-------------|
| load | 22ms |
| initialAnalyze | 26382ms |
| applyCorrections | 19295ms |
| validation | 8265ms |
| reanalyze | 613ms |
| **Total** | **54785ms** |

Engine perf counters:
```json
{
  "analyzeHeadCalls": 56,
  "analyzeHeadSkipSandbox": 55,
  "analyzeHeadSandboxOn": 1,
  "parseFileMapCalls": 56,
  "sandboxValidationCalls": 25,
  "sandboxBeforeReuse": 0,
  "sandboxBeforeComputed": 25
}
```

---
*Relatório gerado automaticamente pelo smoke test em 2026-07-25T16:54:30.540Z*