# Refract Pricing Strategy

**Status:** Official SaaS pricing (locked)  
**Scope:** B2C + B2B self-serve and sales-assisted  
**Authority:** Prices and tier structure in this document are fixed. Do not propose alternatives.

---

## Pricing Philosophy

Refract is the **intelligence and improvement layer** for software built with AI.

It is not:

- an IDE AI
- Copilot / autocomplete
- a chatbot
- generic LLM code review
- a linter

It is:

- repository understanding
- finding AI technical debt
- prioritizing problems
- preparing improvements
- applying safe, deterministic changes
- validating results
- proving code improvement over time

**Capabilities sold:** repository understanding · structural analysis · detectors/signatures · Evidence · deterministic Corrects · Improvement Plans · Restructure Plans · Apply → Validate → Rollback.

### Why these prices vs market

| Competitor | Typical price | What they sell | Refract stance |
|------------|---------------|----------------|----------------|
| Cursor | ~$20/user | IDE + generation | Different job. Cursor creates code; Refract improves and governs what landed. |
| GitHub Copilot | ~$10–39/user | Completion / chat | Complementary. More AI throughput increases need for Refract. |
| CodeRabbit | ~$24+/user | AI PR review | Overlaps on PRs; Refract sells deterministic Corrects, Evidence, plans, and apply→validate→rollback — not chatty review. |
| Sonar / Snyk | Free → enterprise | Quality / AppSec platforms | Broader multi-lang / compliance. Refract prices as a focused AI-debt improvement product, not a full suite. |

**Locked logic**

- B2C sits near Cursor / CodeRabbit Pro for individuals who ship AI-assisted code daily — priced for **repo outcomes**, not seats of autocomplete.
- B2B is org-priced (repos + analyses + seats packaging), anchored above casual tools and below fake “enterprise AppSec” stickers on self-serve.
- Core engine is deterministic (no per-token LLM tax on analysis). Margin funds a **generous Free** while paid tiers monetize Accept volume, enforced protection, repos, and analysis caps.
- Self-serve never claims Future Enterprise features (SSO, SAML, advanced RBAC, compliance, SLA, self-host, enterprise audit).

**Pricing page line**

> Structural intelligence for AI-written software — detect debt, correct safely, prove improvement.

---

## Locked price list

Annual = list monthly × 10 (two months free).

### B2C

| Plan | Monthly | Annual |
|------|---------|--------|
| Free | $0 | — |
| Starter | $12 | $120 |
| Pro | $24 | $240 |
| Ultimate | $49 | $490 |

### B2B

| Plan | Monthly | Annual |
|------|---------|--------|
| Team | $149 | $1,490 |
| Business | $399 | $3,990 |
| Scale | $999 | $9,990 |
| Enterprise | Custom (from **$2,500**/mo) | Custom |

---

## Metering (official)

| Meter | Role |
|-------|------|
| **Connected repositories** | Hard cap per plan |
| **PR analyses / month** | Primary usage cap (each analyzed PR HEAD counts as one) |
| **Accepts (apply)** | Capped on Free; unlimited within analysis cap on paid |
| **Seats** | B2B packaging (developers who open PRs / are assigned) |

**Internal cost metric:** `analysis_runs` (+ worker CPU). Not seats.

Overage: soft-block + upgrade CTA on self-serve. Negotiated overage from Business upward via sales.

---

## Available Today vs Future Enterprise

### Available Today

Honest claims for self-serve (current product: TS/JS/React GitHub App path):

- GitHub App install, repo connect, PR webhooks
- Repository understanding (structural model, graph, domain/ownership signals)
- Signature catalog (structural, architecture, security — advise-first security)
- Instances, Evidence, Act (Correct / Advise / Refuse)
- Deterministic Correct packaging + ChangeSets where transforms exist
- Improvement Plans + Restructure Plans (human approval before apply)
- GitHub Check + PR summary comment
- Verdicts (healthy / corrections_ready / needs_judgment / error)
- Accept → bot commit → validate → rollback
- Posture (`relaxed` / `balanced` / `strict`) and install state (`installed` / `enforced`)
- Product UI: Overview, Repositories, Pull Requests, Insights, Protection / Scope
- Decision / history events around analysis and corrections (lightweight trail)

### Future Enterprise

**Do not** list as included on Free–Scale self-serve:

- SSO / SAML
- Advanced RBAC
- Compliance certifications / packs
- Contractual SLA
- Self-hosted / VPC
- Enterprise audit export / SIEM
- Multi-org admin beyond GitHub installations as a first-class product surface

These appear only under **Enterprise (Custom)** as roadmap / SOW language when available.

---

# B2C tiers

## Free — $0/month

**Objective**  
Maximize activation and proof of value. Show the real improvement loop without replacing a paying customer.

**Ideal customer**  
Students, hobbyists, first trial — “I use Copilot/Cursor and want Refract to catch AI debt.”

| Meter | Limit |
|-------|--------|
| Repos | **2** |
| PR analyses / month | **50** |
| Accepts (apply) | **5 / month** |
| Posture | `relaxed`, `balanced` |
| Enforced check | **No** (`installed` only) |

**Included**  
Full analysis on allowed PRs · Check + comment (advisory) · View instances, Evidence, Advise · View Improvement / Restructure plans · Basic Overview + Insights · 5 Accepts so apply→validate is felt

**Blocked**  
`strict` · `enforced` · unlimited Accept · priority queue · high volume

**Upgrade trigger**  
Accept or analysis cap mid-sprint; need enforced gate or `strict` → Starter or Pro.

---

## Starter — $12/month · $120/year

**Objective**  
Paid home for an individual developer using AI daily on a small set of repos.

**Ideal customer**  
Solo engineer / freelancer with 1–3 active projects.

| Meter | Limit |
|-------|--------|
| Repos | **5** |
| PR analyses / month | **150** |
| Accepts | Unlimited within analysis cap |
| Posture | `relaxed`, `balanced` |
| Enforced check | Up to **2** repos |

**Included**  
Everything in Free without Accept starvation · Corrects + apply→validate→rollback · Plans + GitHub Accept path · Insights

**Blocked**  
`strict` · enforce on all repos · Ultimate volume / priority

**Upgrade trigger**  
Needs `strict` or enforce everywhere, or hits 150 analyses → **Pro**.

---

## Pro — $24/month · $240/year

**Objective**  
**Primary plan on the site.** Best cost/value. Default recommendation for anyone shipping AI-assisted product code.

**Ideal customer**  
Indie founders, serious solo builders, consultants with a few client repos.

| Meter | Limit |
|-------|--------|
| Repos | **15** |
| PR analyses / month | **400** |
| Accepts | Unlimited within analysis cap |
| Posture | All (`relaxed` / `balanced` / `strict`) |
| Enforced check | **All** connected repos |

**Included**  
Full Available Today surface · Improvement + Restructure as first-class workflow · Full Insights / confidence history · Email support

**Blocked**  
Ultimate volume / priority · B2B seats / multi-org · Future Enterprise

**Upgrade trigger**  
Many repos/clients or analysis ceiling → Ultimate. Company seats → Team.

---

## Ultimate — $49/month · $490/year

**Objective**  
Power ceiling for individuals and operators across many repos without a company contract.

**Ideal customer**  
Power users, multi-product founders, freelancers, consultants, agencies of one.

| Meter | Limit |
|-------|--------|
| Repos | **40** |
| PR analyses / month | **1,000** |
| Accepts | Unlimited within analysis cap |
| Posture / enforce | Full |
| Queue | **Priority** analysis |

**Included**  
Everything in Pro · Priority worker scheduling · Higher caps for multi-repo / client work

**Blocked**  
Org seats, shared billing, invoicing (use B2B) · Future Enterprise

**Upgrade trigger**  
Need seats, shared company billing, or multiple orgs as a business → Team / Business.

---

# B2B tiers

## Team — $149/month · $1,490/year

**Objective**  
Small startup shared protection — Available Today at team volume.

**Ideal customer**  
Startups, ~2–10 engineers, one primary GitHub org, AI-heavy PR velocity.

| Meter | Limit |
|-------|--------|
| Seats | **10** |
| Repos | **30** |
| GitHub orgs | **1** |
| PR analyses / month | **1,000** |

**Included**  
Full Pro-class product for the install · Per-repo posture + enforced checks · Shared Insights · Email support

**Blocked**  
Future Enterprise · Multi-org · Contractual SLA

**Upgrade trigger**  
Seat, repo, or analysis ceiling; need invoice / higher volume → Business.

---

## Business — $399/month · $3,990/year

**Objective**  
Professional engineering teams with higher throughput and a clearer commercial relationship.

**Ideal customer**  
Eng teams (~10–30) with many services and AI-generated PRs.

| Meter | Limit |
|-------|--------|
| Seats | **30** |
| Repos | **100** |
| GitHub orgs | **2** |
| PR analyses / month | **4,000** |

**Included**  
Team capabilities at Business caps · Priority analysis · Onboarding call · Optional negotiated overage

**Blocked**  
Future Enterprise as productized self-serve features · Custom legal/SLA packs (Enterprise)

**Upgrade trigger**  
Many product lines / orgs, security questionnaire, or custom limits → Scale / Enterprise.

---

## Scale — $999/month · $9,990/year

**Objective**  
Companies with multiple projects and high PR volume. Volume + success — not fake SSO checkmarks.

**Ideal customer**  
Multi-squad / multi-repo companies standardizing AI-debt gates.

| Meter | Limit |
|-------|--------|
| Seats | **75** |
| Repos | **250** |
| GitHub orgs | **5** |
| PR analyses / month | **12,000** |

**Included**  
Business capabilities at Scale volume · Named success contact · Posture rollout guidance

**Blocked**  
SSO, SAML, advanced RBAC, compliance, SLA, self-host — **not included** unless separately contracted when shipped (Enterprise)

**Upgrade trigger**  
Procurement, security review, custom deployment → Enterprise.

---

## Enterprise — Custom (from **$2,500/month**)

**Objective**  
Large organizations; commercial wrapper + Future Enterprise when available.

**Ideal customer**  
Enterprises with formal vendor process and org-wide AI coding.

| Meter | Limit |
|-------|--------|
| Seats / repos / orgs / analyses | Negotiated |
| Anchor | **From $2,500/month** |

**Included today**  
Scale-class volume as baseline · Dedicated success · Custom MSA/DPA as legal allows · Priority roadmap discussion for Future Enterprise

**Future Enterprise (SOW / when shipped)**  
SSO / SAML · advanced RBAC · compliance · SLA · self-hosted · enterprise audit

Do **not** list Future Enterprise as live toggles on the public pricing grid.

---

## Conversion Strategy

| Decision | Lock |
|----------|------|
| **Highlighted plan on site** | **Pro ($24)** — badge “Most popular” / “Best value” |
| **Primary conversion** | Free → **Pro** |
| **Secondary conversion** | Free → Starter (price-sensitive); Starter → Pro (enforce / `strict` / caps) |
| **B2B default CTA** | **Team**; Business as “Growing teams” |
| **Annual push** | Pro and Team |

### Upgrade triggers (summary)

1. **Free:** 5 Accepts, 50 analyses, no enforce / `strict`
2. **Starter:** 150 analyses, no `strict`, enforce capped at 2 repos
3. **Pro:** 400 analyses / 15 repos → Ultimate or Team
4. **Team → Business:** seats / repos / analyses
5. **Business → Scale / Enterprise:** orgs, volume, procurement

### Avoid Free abuse

- Hard caps on Accepts and analyses (never silent unlimited)
- No `enforced` on Free
- One Free entitlement per GitHub user; ban multi-account farming
- Every analyzed PR HEAD counts (force-push re-analysis counts)
- Public OSS uses the same Free caps unless a separate OSS program is defined later

---

## Site pricing table (publish-ready)

### Individuals

| | Free | Starter | Pro ★ | Ultimate |
|--|------|---------|-------|----------|
| **Price** | $0 | $12/mo · $120/yr | $24/mo · $240/yr | $49/mo · $490/yr |
| **Repos** | 2 | 5 | 15 | 40 |
| **PR analyses / mo** | 50 | 150 | 400 | 1,000 |
| **Safe Accepts** | 5/mo | Unlimited* | Unlimited* | Unlimited* |
| **Postures** | relaxed, balanced | relaxed, balanced | All + strict | All + strict |
| **Enforced GitHub check** | — | Up to 2 repos | All repos | All repos |
| **Improvement & Restructure plans** | View | Yes | Yes | Yes |
| **Insights** | Basic | Yes | Full | Full |
| **Priority analysis** | — | — | — | Yes |
| **Best for** | Try on a real repo | Solo + AI daily | Shipping product | Many repos / clients |

\*Within monthly analysis cap.

### Teams

| | Team | Business | Scale | Enterprise |
|--|------|----------|-------|------------|
| **Price** | $149/mo · $1,490/yr | $399/mo · $3,990/yr | $999/mo · $9,990/yr | Custom (from $2,500/mo) |
| **Seats** | 10 | 30 | 75 | Custom |
| **Repos** | 30 | 100 | 250 | Custom |
| **GitHub orgs** | 1 | 2 | 5 | Custom |
| **PR analyses / mo** | 1,000 | 4,000 | 12,000 | Custom |
| **Full Available Today product** | Yes | Yes | Yes | Yes |
| **Priority analysis** | — | Yes | Yes | Yes |
| **Support** | Email | Email + onboarding | Named success | Dedicated |
| **SSO / SAML / SLA / self-host** | — | — | — | When available (Future Enterprise) |

★ **Pro** is the highlighted individual plan.

---

## Decision log (locked)

| Item | Decision |
|------|----------|
| B2C prices | Free $0 · Starter $12/$120 · Pro $24/$240 · Ultimate $49/$490 |
| B2B prices | Team $149/$1,490 · Business $399/$3,990 · Scale $999/$9,990 · Enterprise custom from $2,500/mo |
| Hero plan | Pro |
| Free | 2 repos · 50 analyses · 5 Accepts · no enforce · no `strict` |
| Primary meters | PR analyses + repos |
| Self-serve claims | Available Today only |
| Future Enterprise | Enterprise SOW / when shipped only |
| Prices | **Do not change. Do not propose alternatives.** |

---

*End of official pricing strategy.*
