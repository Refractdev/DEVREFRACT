# Refract — Core Product Document
> Versão: 2.0 — Documento técnico de produto
> Status: Fonte de verdade para engenharia, design, e distribuição

---

## O que é o Refract

Refract é infraestrutura de qualidade de código para equipas que usam AI para desenvolver.

O AI gera código rápido. O Refract garante que esse código chega a produção.

**Uma frase:**
> Refract transforms AI-generated code into production-ready code.

O Refract não é um linter. Não é um scanner. Não é um code review tool.
É um pipeline completo que detecta, transforma, testa, documenta, e entrega código — com o developer a aprovar no meio.

---

## O Problema

### O 80% Problem

AI coding tools (Lovable, Bolt, Cursor, Windsurf, v0) geram os 80% visíveis de uma solução:
- CRUD operations
- UI components
- Standard patterns
- Passing tests básicos

Os 20% invisíveis são sistematicamente ignorados:
- Security (auth, RLS, secrets, injection)
- Error handling e retry logic
- Observability hooks
- Architectural consistency
- Maintainability

### Os números

- **89.3%** dos problemas introduzidos por AI são de maintainability
- **45%** do código AI em contextos de segurança tem vulnerabilidades críticas
- Código duplicado aumentou **8x** desde 2022
- Refactoring caiu de **25% para <10%** de todas as mudanças de código
- **66%** dos developers gastam mais tempo a debugar código AI do que a beneficiar da velocidade
- **40%** de developers junior fazem deploy de código que não entendem

### A consequência

```
Mês 1:  Features em horas. Velocity incrível.
Mês 3:  Cada mudança parte outra coisa inesperada.
Mês 6:  A equipa é mais lenta do que antes do AI.
        Ninguém sabe porquê.
```

Este é o "vibe coding hangover" — e é onde o Refract entra.

---

## O Pipeline Core

O Refract opera como um pipeline contínuo sobre cada repositório Git.

```
┌─────────────────────────────────────────────────────────────────┐
│                        REFRACT PIPELINE                         │
│                                                                 │
│  AI gera código                                                 │
│       │                                                         │
│       ▼                                                         │
│  ① DETECT ────── análise AST + detectores estruturais          │
│       │           por ficheiro, por linha, por categoria        │
│       ▼                                                         │
│  ② PROPOSE ───── refactor + rationale + métricas de risco     │
│       │           diff before/after por cada problema           │
│       ▼                                                         │
│  ③ APPROVE ───── user revê e aprova (todo ou por hunk)        │
│       │           pode configurar auto-approve por categoria    │
│       ▼                                                         │
│  ④ EXECUTE ───── transforma o código                           │
│       │           idempotente, reversível                       │
│       ▼                                                         │
│  ⑤ TEST ─────── gera e corre testes                            │
│       │           unit, integration, security, contract         │
│       ▼                                                         │
│  ⑥ DOCUMENT ─── JSDoc, changelog, release notes               │
│       │           com links para evidências                     │
│       ▼                                                         │
│  ⑦ DELIVER ──── branch + commit + PR                           │
│                  safety gate antes do merge                     │
└─────────────────────────────────────────────────────────────────┘
```

Cada passo do pipeline produz um artefacto. O artefacto do passo anterior alimenta o próximo. O pipeline é auditável end-to-end.

---

## As 5 Categorias

### 1. TRANSFORM

**O quê:** O pipeline core do Refract. A razão pela qual o produto existe.

**O problema que resolve:** AI gera código estruturalmente errado que acumula dívida técnica com cada push.

---

#### 1.1 Detect

O motor de detecção analisa o código-fonte via AST (Abstract Syntax Tree) e identifica problemas estruturais por categoria.

**Categorias de detecção:**

```
ESTRUTURA
- Componentes com mais de 300 linhas (God Components)
- Funções com mais de 50 linhas
- Ficheiros com mais de 500 linhas
- Nesting de JSX com mais de 4 níveis
- Lógica de negócio dentro de componentes UI
- Mistura de camadas (UI a chamar DB directamente)

ESTADO
- Prop drilling com mais de 3 níveis
- Estado global para dados que deviam ser locais
- Estado duplicado em dois ou mais sítios
- useEffect com dependências incorrectas
- Mutations de estado sem notificação

CÓDIGO MORTO
- Imports declarados e não usados
- Variáveis declaradas e não lidas
- Funções definidas e nunca chamadas
- Código comentado (não docs — código)
- Tipos declarados e não usados

DUPLICAÇÃO
- Blocos de 5+ linhas repetidos (clone detection)
- Lógica similar com nomes diferentes
- Funções que fazem a mesma coisa em módulos diferentes

TIPOS (TypeScript)
- Uso de `any` explícito ou implícito
- Type assertions desnecessárias (as unknown as X)
- Interfaces inconsistentes entre camadas
- Props sem tipagem em componentes React
- Return types ausentes em funções públicas

API / DADOS
- fetch() directamente em componentes UI
- Error handling inline e inconsistente
- Retry logic espalhada por vários ficheiros
- API keys ou URLs hardcoded
- Chamadas sem timeout definido

DEPENDÊNCIAS
- Imports circulares entre módulos
- Imports que cruzam camadas erradas
- Dependências não declaradas no package.json
- Versões de pacotes em conflito
```

**Output do Detect:**
Cada problema detectado produz um `Issue` com:
```typescript
interface Issue {
  id: string
  type: IssueType          // categoria acima
  severity: 'high' | 'medium' | 'low'
  file: string
  line: number
  lineEnd: number
  title: string
  description: string      // o que está errado
  rationale: string        // porquê é um problema
  riskScore: number        // 0-100, impacto em produção
  refactorType: RefactorType
  estimatedEffort: 'trivial' | 'small' | 'medium' | 'large'
}
```

---

#### 1.2 Propose

Para cada Issue detectado, o Refract gera uma proposta de transformação.

**Tipos de refactor:**
```
DECOMPOSE
- Partir componente grande em sub-componentes
- Extrair lógica para hooks dedicados
- Separar UI de lógica de negócio

CONSOLIDATE_STATE
- Mover estado para o nível correcto
- Eliminar prop drilling com Context ou Zustand
- Remover estado duplicado

CLEAN_IMPORTS
- Remover imports não usados
- Organizar imports por categoria
- Resolver imports circulares

CENTRALIZE_API
- Mover chamadas de fetch para service layer
- Centralizar error handling
- Criar API client consistente

MODULARIZE
- Partir ficheiro grande em módulos
- Criar índices de exportação limpos
- Separar por feature/domain

ELIMINATE_DUPLICATION
- Extrair código repetido para utilitário
- Criar abstracção partilhada
- Unificar lógica similar

TYPE_STRENGTHEN
- Substituir `any` por tipos correctos
- Adicionar interfaces em fronteiras de módulo
- Tipar props de componentes
```

**Output do Propose:**
```typescript
interface Proposal {
  issueId: string
  refactorType: RefactorType
  diff: UnifiedDiff          // before/after por ficheiro
  affectedFiles: string[]
  rationale: string          // porquê esta abordagem
  expectedImpact: {
    linesRemoved: number
    linesAdded: number
    complexityDelta: number  // negativo = melhoria
    performanceDelta?: string // "expected -2% CPU usage"
  }
  confidence: number         // 0-1, certeza do modelo
  breakingRisk: 'none' | 'low' | 'medium' | 'high'
}
```

---

#### 1.3 Approve

O user revê cada Proposal antes de qualquer transformação acontecer.

**Modos de aprovação:**
- **Manual:** user abre cada proposal, vê o diff, aprova ou rejeita
- **Bulk approve:** selecciona múltiplos proposals do mesmo tipo
- **Auto-approve:** configura regras — ex: "auto-approve CLEAN_IMPORTS com breakingRisk=none"
- **Hunk-level:** aprova partes de um diff sem aprovar o todo

**Decisões possíveis:**
```
ACCEPT    → entra na queue de execução
REJECT    → descartado com feedback opcional
IGNORE    → suprimido para este ficheiro/linha permanentemente
SNOOZE    → adiado N dias
MODIFY    → editar o diff antes de aceitar
```

---

#### 1.4 Execute

Os proposals aprovados são executados pelo motor de transformação.

**Princípios de execução:**
- **Idempotente:** correr duas vezes produz o mesmo resultado
- **Atómico:** cada transform é uma unidade — falha total ou sucesso total
- **Reversível:** snapshot do estado antes de cada execução
- **Ordenado:** dependências entre transforms são resolvidas automaticamente

**O que acontece:**
```
1. Clone do repo no estado actual
2. Snapshot do estado (para rollback)
3. Aplicação dos patches por ordem de dependência
4. Validação sintáctica (não deve ter parse errors)
5. Validação de tipos (tsc --noEmit deve passar)
6. Registo do artefacto de execução
```

---

#### 1.5 Test

Após execução, o Refract gera testes para o código transformado.

**Tipos de testes gerados:**

```
UNIT TESTS
- Para cada função extraída (hooks, utils, services)
- Cobertura de happy path + edge cases
- Mocking de dependências externas
- Framework: Vitest

COMPONENT TESTS
- Para componentes decompostos
- Render + interaction + snapshot
- Framework: Testing Library + Vitest

INTEGRATION TESTS
- Para flows críticos que atravessam módulos
- Ex: hook + service + API client juntos

CONTRACT TESTS
- Verifica que a interface pública não mudou
- Protege outros módulos que dependem do transformado

SECURITY TESTS (automático)
- SAST básico nos ficheiros transformados
- Fuzz testing em funções de input validation
- Verifica que secrets não foram introduzidos

BENCHMARK (quando relevante)
- Para transforms de performance (duplicação, complexidade)
- Antes/depois com métricas de tempo de execução
```

**Output:**
Ficheiros de teste gerados no mesmo directório do ficheiro transformado, seguindo a convenção do projecto (detectada automaticamente).

---

#### 1.6 Document

O Refract gera documentação automaticamente após cada execução bem-sucedida.

**O que é gerado:**

```
JSDOC
- Para cada função pública extraída
- Parâmetros, tipos, return, throws
- Exemplo de uso

INLINE COMMENTS
- Em lógica não-óbvia que o AI gerou
- Explicação da decisão de design

CHANGELOG
- Entrada por transform executado
- Formato: [tipo] ficheiro — descrição — impacto
- Gerado em CHANGELOG.md ou CHANGELOG.json

RELEASE NOTES (Pro+)
- Agregação legível dos changelogs
- Linguagem natural, não técnica
- Links para PRs e evidências (testes, alertas)

README UPDATE (quando relevante)
- Se a estrutura do projecto mudou significativamente
- Secção de arquitectura actualizada
```

---

#### 1.7 Deliver

O artefacto final: branch + commit + PR no GitHub.

**O que acontece:**
```
1. Branch criada: refract/transform-{timestamp}
2. Commit com mensagem estruturada:
   "refactor: [tipo] [ficheiro] — [descrição curta]"
3. PR aberto com:
   - Descrição gerada (o que mudou + porquê)
   - Lista de transforms aplicados
   - Resultados dos testes
   - Links para evidências de segurança
4. Safety gate (antes do merge):
   - tsc --noEmit deve passar
   - Testes gerados devem passar
   - Sem secrets detectados
   - Sem regressões de tipos
```

**Safety gate detalhado:**
```typescript
interface SafetyGateResult {
  passed: boolean
  checks: {
    typecheck: 'pass' | 'fail' | 'skip'
    tests: 'pass' | 'fail' | 'skip'
    secretsScan: 'pass' | 'fail'
    lintErrors: number
    breakingChanges: BreakingChange[]
  }
  blockers: string[]      // razões para não fazer merge
  warnings: string[]      // ok para merge mas atenção
}
```

---

### 2. SECURITY

**O quê:** Gate de segurança contínuo em cada push e cada PR.

**O problema que resolve:** 45% do código AI tem vulnerabilidades. A maioria não é detectada até ser explorada em produção.

---

#### 2.1 Secret Scanning

Detecção de secrets expostos no código:

```
DETECTA:
- API keys (padrões conhecidos: AWS, Stripe, OpenAI, etc.)
- Tokens de autenticação hardcoded
- Passwords em strings
- Connection strings com credenciais
- Private keys e certificates

COMO FUNCIONA:
- Regex patterns por tipo de secret
- Entropy analysis (strings de alta entropia = potencial secret)
- Comparação com patterns de secrets conhecidos
- Scan em todos os ficheiros, incluindo .env.example

OUTPUT:
- Localização exacta (ficheiro + linha)
- Tipo de secret detectado (ex: "Stripe API Key")
- Severidade: Critical (bloqueia PR) ou High (warning)
- Sugestão de mitigação (onde mover o secret)
```

---

#### 2.2 Vulnerability Detection

Análise estática de vulnerabilidades de segurança:

```
CATEGORIAS:
- Injection (SQL, NoSQL, Command, XSS)
- Broken Authentication (tokens sem expiração, sessões sem invalidação)
- Sensitive Data Exposure (logging de dados pessoais, PII em URLs)
- Insecure Direct Object References
- Security Misconfiguration (CORS wildcard, CSP ausente)
- Broken Access Control (RLS desactivado, authorization sem verificação)
- Cryptographic Failures (algoritmos fracos, sem HTTPS enforcement)
- Using Components with Known Vulnerabilities

ESPECIAL PARA AI CODE:
- RLS policies ausentes em tabelas Supabase
- Auth checks ausentes em API routes
- Input validation ausente em server actions
- Rate limiting ausente em endpoints públicos
- CSRF protection ausente em mutations

SEVERIDADE:
- Critical: bloqueia PR automaticamente
- High: warning no PR, requer aprovação manual
- Medium: visible em Security tab, não bloqueia
- Low: audit log apenas
```

---

#### 2.3 Dependency Audit

Análise de dependências do projecto:

```
O QUE ANALISA:
- CVEs conhecidos em packages instalados (via OSV database)
- Packages desactualizados com vulnerabilidades conhecidas
- Typosquatting (packages com nomes similares a populares)
- Licenses incompatíveis
- Packages abandonados (sem manutenção há 2+ anos)

OUTPUT:
- Lista de vulnerabilidades por package
- CVSS score por CVE
- Versão vulnerável vs versão corrigida
- Patch automático via PR (upgrade do package)
```

---

#### 2.4 Security Gate

Gate aplicado a cada PR:

```typescript
interface SecurityGate {
  mode: 'alert' | 'block'    // alert = avisa mas permite merge
                               // block = bloqueia merge

  rules: SecurityRule[]       // configurável por directório/serviço

  exceptions: {
    path: string
    rule: string
    justification: string
    approvedBy: string
    expiresAt: Date
  }[]
}
```

**Integração com GitHub:**
- Status check no PR (✓ Security / ✗ Security)
- Comment automático com findings
- Link para Security tab no Refract
- Block de merge se gate = 'block' e critical findings

---

#### 2.5 Security Metrics

Métricas tracked continuamente:

```
- % de PRs com security findings
- % de PRs bloqueados por security
- Tempo médio para mitigação (MTTR security)
- Vulnerabilidades por 1k linhas de código
- Top 3 tipos de vulnerabilidade mais frequentes
- Trend: a melhorar ou a piorar ao longo do tempo
```

---

### 3. MONITOR

**O quê:** Visibilidade contínua do estado real do codebase ao longo do tempo.

**O problema que resolve:** As equipas não sabem quando e porque é que o código degradou. Sabem apenas quando já é tarde.

O Monitor não é um dashboard de scores. É um feed de eventos ligados a causas — cada commit que degradou X, cada PR que introduziu Y.

---

#### 3.1 Commit Quality Tracking

Cada push é analisado e o resultado ligado ao commit:

```typescript
interface CommitAnalysis {
  commitSha: string
  commitMessage: string
  author: string
  timestamp: Date
  source: 'human' | 'ai' | 'mixed'  // detectado por padrões

  delta: {
    issuesIntroduced: Issue[]
    issuesResolved: Issue[]
    securityFindingsIntroduced: SecurityFinding[]
    securityFindingsResolved: SecurityFinding[]
    duplicationsAdded: number
    duplicationsRemoved: number
    testCoverageChange: number       // +/- em percentagem
    typeErrorsChange: number
  }

  qualityDelta: number               // positivo = melhorou, negativo = piorou
}
```

**O que o user vê:**
Não um score. Uma linha no feed:

```
[commit abc1234] auth: add login flow
João · 2h ago · via Cursor

▲ 3 issues introduced   ▼ 0 resolved
⚠ 1 security finding: Missing rate limit on /api/auth/login
─ Type coverage: -2% (3 new `any`)
```

---

#### 3.2 Drift Detection

Detecta quando o codebase está a divergir dos standards definidos:

```
TIPOS DE DRIFT:

Architectural drift
- Novos ficheiros que quebram a estrutura de pastas acordada
- Imports que cruzam camadas não permitidas
- Padrões diferentes para o mesmo problema em módulos diferentes

Quality drift
- Tendência de aumento de complexidade ao longo dos últimos N commits
- Duplicação a crescer acima de threshold
- Test coverage a diminuir

Security drift
- Novas superfícies de ataque introduzidas sem review
- RLS policies em novas tabelas por verificar
- Novos endpoints sem auth check

Dependency drift
- Packages a divergir entre serviços do mesmo repo
- Versões incompatíveis introduzidas
```

**Alertas accionáveis:**
Cada alerta de drift inclui:
- O commit que causou o drift
- O diff exacto que introduziu o problema
- Link para o Transform suggestion corrigir

---

#### 3.3 Alert System

Alertas em tempo real baseados em eventos do pipeline:

```
TIPOS DE ALERTA:

Critical (notificação imediata):
- Secret detectado num push
- Vulnerabilidade crítica introduzida
- Build a falhar após transform
- Safety gate failed num PR

High (agrupado, max 1 por hora):
- N+ issues introduzidos num push
- Security finding num PR
- Quality degradou abaixo de threshold
- Dependency audit found CVE High+

Medium (digest diário):
- Drift a crescer
- Test coverage a diminuir
- Novos tipos de problema a aparecer

Channels: email, webhook, Slack (Teams tier)
```

---

#### 3.4 History & Timeline

Histórico completo de cada repositório:

```
Por commit:
- O que mudou (issues, security, quality)
- Quem fez (autor do commit + quem usou AI)
- Qual AI tool foi usado (detectado por patterns)

Por período:
- Trend de qualidade (semana, mês, quarter)
- Top contributors de debt
- Top resolvers de debt
- Correlação: mais AI usage = mais/menos debt?

Por ficheiro:
- Evolução histórica de um ficheiro específico
- Quantas vezes foi modificado por AI
- Quantos issues foram introduzidos e resolvidos

Export (Pro+):
- CSV/JSON dos dados históricos
- Relatório de período para stakeholders
```

---

#### 3.5 Push Delta

Visibilidade imediata após cada push:

```
Quando um push chega:

"Último push — João · abc1234 · 5min atrás

 O que mudou:
 + auth/login.ts: nova rota adicionada
 ~ components/Form.tsx: modificado

 Impacto detectado:
 ⚠ 2 new issues (1 high, 1 medium)
 ✓ 0 security findings
 ▲ +3 type errors

 Sugestão: 1 transform disponível — ver em Transform"
```

---

### 4. AGENT

**O quê:** Interface do pipeline Refract para qualquer AI agent ou IDE.

**O problema que resolve:** O developer já vive no IDE. Sair para uma app externa para fazer refactor mata o flow.

O Agent não é uma feature — é o acesso ao Refract de onde o developer trabalha. O pipeline mantém-se igual; o ponto de entrada muda.

---

#### 4.1 MCP Interface

O Refract expõe o seu pipeline via MCP (Model Context Protocol) — compatível com qualquer agent que suporte MCP.

**Compatibilidade:**
- Cursor
- Windsurf
- Claude (via claude.ai ou API)
- Cline
- Continue
- Qualquer agent com suporte MCP

**Tools expostos:**

```typescript
// Correr scan num repo
refract_scan({
  repoUrl?: string,     // ou usa o repo do workspace actual
  branch?: string,
  paths?: string[]      // scan parcial
}) → ScanResult

// Ver issues abertos
refract_issues({
  repoId: string,
  filters?: {
    severity?: Severity[],
    type?: IssueType[],
    file?: string
  }
}) → Issue[]

// Aplicar um transform específico
refract_apply({
  proposalId: string,
  mode: 'preview' | 'execute'
}) → ApplyResult

// Preparar PR com transforms aceites
refract_prepare_pr({
  repoId: string,
  proposalIds: string[],
  title?: string,
  description?: string
}) → PRPreview

// Explicar um issue
refract_explain({
  issueId: string,
  depth: 'summary' | 'detailed' | 'technical'
}) → Explanation

// Estado de segurança
refract_security({
  repoId: string,
  includeResolved?: boolean
}) → SecurityReport
```

**Policy sandboxing:**
Agents podem propor mas **nunca executar sem aprovação humana** — a menos que o user configure auto-approve explicitamente por tipo de transform.

```typescript
interface AgentPolicy {
  canScan: boolean
  canPropose: boolean
  canExecute: boolean       // false por defeito
  canCreatePR: boolean      // false por defeito
  autoApproveTypes: RefactorType[]  // [] por defeito
  requiresApprovalFor: Severity[]   // ['high', 'critical'] por defeito
}
```

---

#### 4.2 CLI

```bash
# Scan do repo
refract check [path]

# Ver issues
refract issues [--severity high] [--file path/to/file]

# Aplicar transform específico
refract apply <proposal-id>

# Criar PR com todos os aceites
refract pr [--title "..."]

# Estado de segurança
refract security [--format json]

# Autenticação
refract auth login
refract auth status
```

**Integração CI/CD:**
```yaml
# GitHub Actions
- uses: refract-hq/action@v1
  with:
    token: ${{ secrets.REFRACT_TOKEN }}
    fail-on: high          # falha o pipeline se high+ findings
    mode: security-only    # só security gate no CI
```

---

#### 4.3 Agent Telemetry (Pro+)

Rastreia o que cada agent faz no codebase:

```typescript
interface AgentTelemetry {
  agentId: string
  agentType: 'cursor' | 'windsurf' | 'claude' | 'other'
  session: {
    startedAt: Date
    filesModified: string[]
    linesAdded: number
    linesRemoved: number
  }
  debtIntroduced: Issue[]
  securityFindingsIntroduced: SecurityFinding[]
}
```

**Dashboard de agents:**
- Qual agent introduz mais debt?
- Qual agent tem melhor qualidade de output?
- Correlação entre agent usado e tipos de problema

**Consequência possível:** bloquear ou limitar um agent específico se consistentemente introduz problemas críticos (Govern tier).

---

### 5. GOVERN

**O quê:** Políticas, standards, e accountability para equipas.

**O problema que resolve:** Sem regras explícitas, o que é "production-ready" é subjectivo. Cada developer decide à sua maneira. Com AI, isso escala para o caos.

O Govern transforma o Refract de ferramenta individual em infraestrutura de equipa.

---

#### 5.1 Guidelines

Definição explícita do que é "production-ready" para cada codebase:

```typescript
interface Guidelines {
  // Estrutura
  maxComponentLines: number        // default: 300
  maxFunctionLines: number         // default: 50
  maxFileLines: number             // default: 500
  maxJSXDepth: number              // default: 4

  // Tipos
  strictTypeScript: boolean        // proíbe `any`
  requireReturnTypes: boolean      // funções públicas

  // Imports
  allowedImportPaths: PathRule[]   // quais camadas podem importar o quê
  circularImportsAllowed: boolean  // default: false

  // Security
  requireRLSOnAllTables: boolean   // default: true
  requireAuthOnAPIRoutes: boolean  // default: true
  allowHardcodedSecrets: boolean   // default: false

  // Testes
  minimumCoverage: number          // default: 0 (sem obrigatoriedade)
  requireTestsForNewFiles: boolean // default: false

  // Overrides por path
  overrides: {
    path: string
    rules: Partial<Guidelines>
    justification: string
  }[]
}
```

**Guidelines como code:**
Guardadas em `.refract/guidelines.json` no repo. Versionadas em Git. Auditáveis.

**Import:** O Refract sugere guidelines base baseadas nos padrões actuais do repo (o que já existe como convenção implícita, tornado explícito).

---

#### 5.2 Policies

Regras que determinam o que bloqueia ou avisa:

```typescript
interface Policy {
  name: string
  trigger: 'push' | 'pr' | 'scan' | 'all'
  condition: PolicyCondition        // ex: severity >= 'high'
  action: 'block' | 'warn' | 'notify' | 'auto-fix'
  scope: {
    paths?: string[]                // aplicar só em certos paths
    authors?: string[]              // aplicar só a certos autores
    agents?: string[]               // aplicar só a certos agents
  }
  exceptions: Exception[]           // override com justificação
}
```

**Exemplos de policies úteis:**
```
"Block merge if any Critical security finding"
"Warn if new `any` types introduced"
"Auto-fix CLEAN_IMPORTS on every push"
"Require review if architectural drift detected"
"Block merge if test coverage < 60% on new files"
```

---

#### 5.3 Roles & Permissions (Teams)

```typescript
type Role = 'admin' | 'member' | 'viewer'

interface RolePermissions {
  admin: {
    editGuidelines: true
    editPolicies: true
    approveTransforms: true
    createPR: true
    manageMembros: true
    viewAllRepos: true
    accessBilling: true
  }
  member: {
    editGuidelines: false
    editPolicies: false
    approveTransforms: true
    createPR: true
    viewAllRepos: true
  }
  viewer: {
    approveTransforms: false
    createPR: false
    viewAllRepos: true
  }
}
```

---

#### 5.4 Team Analytics (Teams)

Visibilidade do trabalho da equipa:

```
POR DEVELOPER:
- Issues introduzidos vs resolvidos
- Security findings introduzidos
- Transforms aceites e aplicados
- Tipo de problemas mais frequentes

POR REPOSITÓRIO:
- Evolução de qualidade ao longo do tempo
- Quais repos têm mais debt acumulado
- Comparação entre repos da org

POR AI AGENT:
- Debt introduzido por agent
- Security findings por agent
- Quality output comparison

KPIs DE EQUIPA:
- Refactor rate (target: > 15%)
- Vulnerabilities per 1k LOC
- Time-to-fix por severidade
- % de code sem ownership claro
- Debt introduction rate vs resolution rate
```

---

#### 5.5 Activity Feed (Teams)

Feed de eventos da organização:

```
Hoje
─────
João aplicou 3 transforms em api-service · 2h
Security gate bloqueou PR #47 em frontend — 1 Critical finding · 3h
Maria aceitou refactor: decompose UserCard.tsx · 4h

Ontem
─────
Refract criou PR #46: cleanup imports em auth module
Pedro ignorou 2 issues em legacy/payments.ts
Auto-scan correu em todos os repos · 23h
```

---

#### 5.6 Shared Guidelines (Teams)

Partilha de guidelines entre repos da org:

```
Org-level guidelines → aplicam a todos os repos
  ↓ pode ser sobreposto por
Repo-level guidelines → aplicam só a esse repo
  ↓ pode ser sobreposto por
Path-level guidelines → aplicam a um directório específico
```

Quando há conflito, o mais específico ganha — com justificação obrigatória.

---

## Tiers e Acesso

```
FREE
├─ Transform: 1 repo, scan manual, detect + propose + diff preview
├─ Security: secret scanning básico
├─ Monitor: push delta (último push apenas)
├─ Agent: MCP scan (5/day, local)
└─ Govern: guidelines view-only

PRO ($20/mês)
├─ Transform: repos ilimitados, auto-approve, execute + test + docs + PR
├─ Security: full vulnerability detection + dependency audit + gate em PRs
├─ Monitor: histórico completo + drift detection + alertas
├─ Agent: MCP cloud (ilimitado) + CLI + CI/CD action
└─ Govern: guidelines editable + policies básicas

TEAMS ($49/mês · 5 seats · +€8/seat extra)
├─ Transform: tudo do Pro + hunk-level approval + org guidelines
├─ Security: security gate configurável por path + exceptions
├─ Monitor: team analytics + agent telemetry + Slack alerts
├─ Agent: agent-level permissions + telemetry por agent
└─ Govern: roles completos + shared guidelines + activity feed + KPIs
```

---

## Moat

O moat do Refract não é nenhuma feature isolada. É a combinação de:

1. **Memória histórica do repo** — quanto mais pushes passam pelo Refract, mais ele conhece o projecto e melhora a qualidade das propostas
2. **Pipeline completo** — nenhuma ferramenta cobre detect + transform + test + docs + deliver numa só superfície
3. **Guidelines como code** — o que é "production-ready" está versionado, auditável, e executável
4. **Agent-agnostic** — não importa qual AI o developer usa; o Refract garante o output
5. **Infra de equipa** — não é uma ferramenta que um developer usa; é a camada que toda a equipa partilha

---

## O que o Refract não é

- Não é um linter (ESLint, Biome)
- Não é um formatter (Prettier)
- Não é um scanner de vulnerabilidades (Snyk, Dependabot)
- Não é um code review tool (GitHub Copilot PR review)
- Não é um AI coding tool (Cursor, Windsurf, Lovable)

O Refract é a camada que garante que o output de todos estes chega a produção.

---

## Frase de posicionamento

> The infrastructure layer between AI coding tools and production.
> Refract turns AI-generated code into code your team can maintain.
