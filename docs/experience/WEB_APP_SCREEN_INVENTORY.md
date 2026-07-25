# DevRefract — Web App Screen Inventory

> **Status:** Draft closed (V2 Web product UI map) · Implementation in `apps/web`  
> **Audience:** Product, Design, Engineering  
> **Authority:** Subordinate to Blueprint, Design System, and [`PRODUCT_EXPERIENCE_DEFINITION.md`](./PRODUCT_EXPERIENCE_DEFINITION.md).  
> **Scope:** Full Web App surface map — Login → install → memory → account. Not Figma frames.

**Craft references (not skins):** Linear · Vercel · Supabase — density, state legibility, quiet premium infra.

---

## 0. Ecosystem law (locked)

```text
                    DEVREFRACT
                         │
              Intelligence Engine
                         │
           ┌─────────────┴─────────────┐
           │                           │
      GitHub App                   Web App
     (action UI)                 (product UI)
```

| Surface | Role |
|---------|------|
| **GitHub App** | Merge decisions (Check + comment + Accept/Dismiss) |
| **Web App** | Auth, install, Confidence memory, repos, account |

**Action split:** default Accept/Dismiss on GitHub. Web never becomes a findings inbox.

**Auth (shipped):** Supabase **email/password**. No GitHub OAuth.  
**Onboarding gate (shipped):** after login → `/install` → `/install/repos` → `/install/done`; product routes require App + ≥1 repo (`RequireOnboarded`).  
**Install URL:** https://github.com/apps/devrefract/installations/new  

See [`../CURRENT_PRODUCT.md`](../CURRENT_PRODUCT.md).

---

## 1. Inventory completeness

| Area | Status |
|------|--------|
| Primary rail | Draft closed |
| Auth / session | Draft closed |
| Install / bind | Draft closed |
| Empty / loading / error | Draft closed |
| Billing / plan | Draft closed (utility; Stripe later) |
| Responsive | Draft closed (rail collapses ≤768px) |
| GitHub ↔ Web deep-links | Draft closed (quiet “Open on GitHub” / “View in DevRefract”) |

---

## 2. Screen map (Login → everything)

### A — Auth & entry

| ID | Route | One question | Primary CTA | Spec |
|----|-------|--------------|-------------|------|
| **AUTH-LOGIN** | `/login` | Who am I entering as? | Sign in (email/password) | Shipped |
| **AUTH-SIGNUP** | `/signup` | Can I create an account? | Create account | Shipped |
| **AUTH-FORGOT** | `/forgot-password` | How do I reset? | Send reset link | Shipped |
| **AUTH-CALLBACK** | `/auth/callback` | Did email confirm / recovery finish? | Continue | Shipped (Supabase redirect, not GitHub OAuth) |
| **AUTH-LOGOUT** | `/logout` | How do I get back in? | Sign in | Shipped |
| **AUTH-DENIED** | `/denied` | Why can’t I enter? | Retry / Sign in | Shipped |

### B — Install & first value

| ID | Route | One question | Primary CTA | Spec |
|----|-------|--------------|-------------|------|
| **INST-START** | `/install` | How do I attach DevRefract? | Install GitHub App → then choose repos | Shipped (gated first-run) |
| **INST-PICK** | `/install/repos` | Which repos are in scope? | Continue | Shipped |
| **INST-SUCCESS** | `/install/done` | What do I do next? | Go to Overview | Shipped |
| **INST-ERROR** | `/install/error` | How do I recover? | Retry | Shipped |
| **EMPTY-NO-REPOS** | `/repositories` (empty) | How do I get first signal? | Install / connect | Draft closed |

### C — Primary product (memory)

| ID | Route | One question | Spec |
|----|-------|--------------|------|
| **HOME** | `/` | Can I trust AI-speed change here? | Draft closed |
| **HOME-COLD** | `/` (cold) | Why is there no trend yet? | Draft closed |
| **HOME-QUIET** | `/` (quiet) | Is nothing wrong, or no data? | Draft closed |
| **REPOS** | `/repositories` | Which repos need attention? | Draft closed |
| **REPO** | `/repositories/:id` | What is this repo’s immune story? | Draft closed |
| **REPO-HIST** | `/repositories/:id/history` | What did we Avoid / Ship? | Draft closed |
| **REPO-MERGE** | `/repositories/:id/merge-checks` | How strict / is the check required? | Draft closed |

### D — Account

| ID | Route | One question | Spec |
|----|-------|--------------|------|
| **ACCT** | `/account` | Where do I manage identity & plan? | Draft closed |
| **ACCT-PROFILE** | `/account` (section) | Who am I in DevRefract? | Draft closed |
| **ACCT-BILLING** | `/account` (section) | What plan am I on? | Draft closed (placeholder until Stripe) |
| **ACCT-INTEGRATIONS** | `/account` (section) | What is connected? | Draft closed (demoted) |

### E — Global system states

| ID | Behavior | Spec |
|----|----------|------|
| **SYS-LOADING** | Skeleton / “Loading…” — never fake Healthy | Draft closed |
| **SYS-ERROR** | Precise failure + retry; start API hint in local | Draft closed |
| **SYS-OFFLINE** | Connectivity message when `navigator.onLine` false | Draft closed |

---

## 3. GitHub App UI (paired)

| ID | Surface | Spec notes |
|----|---------|------------|
| **PR-CHK** | Check Run | Pending ≠ Healthy; Verdict language |
| **PR-SUM** | Summary comment | One comment; Accept only when Correct ready |
| **PR-HEALTHY** | Quiet healthy | Minimal chrome |
| **PR-PENDING** | Analyzing… | Honest incomplete |
| **PR-ERROR** | Analysis failed | Never narrate as applied |

---

## 4. Definition of done (Web UI)

1. §2 rows Draft closed ✓  
2. Design System tokens + motion in `apps/web`  
3. Auth → Install → Overview path runnable locally without secrets  
4. Accept remains on GitHub  
5. Implementation matches this map  

---

## 5. Related documents

| Document | Role |
|----------|------|
| [`PRODUCT_EXPERIENCE_DEFINITION.md`](./PRODUCT_EXPERIENCE_DEFINITION.md) | IA & nav law |
| [`../design/DEVREFRACT_DESIGN_SYSTEM.md`](../design/DEVREFRACT_DESIGN_SYSTEM.md) | Visual contract |
| [`../architecture/DEVREFRACT_V2_IMPLEMENTATION_EXECUTION_PLAN.md`](../architecture/DEVREFRACT_V2_IMPLEMENTATION_EXECUTION_PLAN.md) | Phase criteria |

---

*End of Web App Screen Inventory.*
