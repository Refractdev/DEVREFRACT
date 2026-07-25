# DevRefract — GitHub App Architecture

> **Status:** Official · GitHub action-UI architecture  
> **Audience:** Engineering  
> **Authority:** Aligns with PR Product Contract · Gate Posture · Launch Scope · experience ecosystem law  
> **Scope:** How DevRefract lives inside GitHub. No Figma frames. No code.

**Philosophy:** Simple outside, deep inside.  
**Guiding question:** *Does this make AI-generated code safer to ship?*  
**Action law:** The developer must **not** leave GitHub to make Accept / Dismiss decisions.  
**Ecosystem law:** GitHub App and Web App are **paired first-class UIs** — Accept on PR does not make Web optional.

---

## 1. Role of the GitHub App

The GitHub App is **not a separate product**. It is the **action UI** half of the DevRefract ecosystem (Web is the product UI half — auth, memory, account):

```text
                    DEVREFRACT
                         │
              Intelligence Engine
                         │
           ┌─────────────┴─────────────┐
           │                           │
      GitHub App  ←── you are here     Web App
     (action UI)                     (product UI)
```

**On GitHub we:**

- Analyze PR changes  
- Show findings as **Signatures / Instances**  
- Show **Verdict**  
- Allow **Accept / Dismiss**  
- Land corrections via **bot commit**  
- **Revalidate**  
- Observe **merge** for Outcomes  

Check + comment are **designed UI** (same craft bar as Web — Linear/Vercel references in Design System).

**We do not:** rebuild GitHub review UI · spam line-by-line comments · require a web inbox for default Accept · treat Web as throwaway chrome.

---

## 2. End-to-end flow

```text
Install App
        ↓
Repository connected          → InstallState = Installed (not Enforced)
        ↓
PR opened / synchronized
        ↓
Webhook (signed)
        ↓
API (fast ACK + enqueue)
        ↓
Worker
        ↓
Engine (packages/engine)
        ↓
Verdict (+ Evidence / Corrections)
        ↓
Check + Comment (one each, updated in place)
        ↓
Accept / Dismiss  (human on GitHub)
        ↓
Bot Commit        (on Accept)
        ↓
Revalidation      (full analysis on new HEAD)
        ↓
Merge             (human / GitHub rules)
        ↓
Outcome + HistoryEvent
```

---

## 3. Authentication

| Mechanism | Use |
|-----------|-----|
| **GitHub App** | Identity of DevRefract on GitHub |
| **Installation access tokens** | Clone, Checks, comments, Git Data commits for installed repos |
| **Webhook secret** | Verify every inbound payload |
| **User session (Web)** | Separate — does not replace App auth for repo mutation |

Tokens never ship to the browser. Private key / secrets live only on API/worker hosts.

---

## 4. Permissions (least privilege)

Request only what V2 needs. Typical minimum intent:

| Permission | Why |
|------------|-----|
| **Contents** (read/write as required) | Read code; bot commit corrections on PR branch |
| **Pull requests** | Read PR metadata; comment |
| **Checks** | Publish / update Check |
| **Metadata** | Installation / repo listing |

Expand only with written justification. Prefer native **required checks / rulesets** for Enforced — do not rebuild policy engines.

---

## 5. Webhooks (required)

| Event | Purpose |
|-------|---------|
| `installation` / `installation_repositories` | Bind Installation; repo connect/disconnect |
| `pull_request` opened | Start analysis |
| `pull_request` synchronize | Re-analyze new HEAD; invalidate stale Corrections |
| `pull_request` closed (merged / unmerged) | Outcome attribution when merged; cleanup when closed |
| `check_run` / `check_suite` (if used for re-run) | Retry path |
| `issue_comment` created | Reviewer Summons — `/refract` enqueues analysis + reply |

**Rule:** Webhook handler verifies signature → persists event → **returns quickly** → worker claims job. Never run full Engine inline on the HTTP request.

---

## 6. Checks API

| Concern | Rule |
|---------|------|
| **Count** | One DevRefract Check per SHA (stable context/name for required-check continuity) |
| **Pending** | “Analyzing…” — no fake Pass |
| **Description** | Verdict language — **never** health score |
| **Conclusions** | Map from GateEffect × Posture × InstallState |
| **Copy** | “Merge blocked” **only if Enforced** |

Installed-only: Check may fail/warn on Corrections ready, but comment says **Corrections ready**, not false “protected.”

---

## 7. Comments

| Concern | Rule |
|---------|------|
| **Count** | **One** summary comment per PR, **upserted** in place |
| **Hierarchy** | Verdict → Signature attribution → Instances → Correction + Evidence → Accept/Dismiss → Gate line |
| **Healthy** | One calm line — silence is a feature |
| **Noise** | No wall of line comments; no second bot personality |

Accept CTA lives in comment and/or Check action — **always on GitHub**.

---

## 8. Accept / Dismiss / Override

| Act | Meaning |
|-----|---------|
| **Accept** | Explicit consent → atomic Refract **bot commit** of ready Correction(s) → enqueue revalidation |
| **Dismiss** | PR-scoped remove from open set → recompute Verdict · not sticky · not FP learning |
| **Override** | Strict + error only · lifts enforcement for *our* infra failure · does not invent Healthy · ≠ Dismiss |

Never: auto-accept · Accept on Advise · narrate “applied” after failed commit.

Partial Accept allowed via inclusion set (files/spans) — not a “hunk product” noun.

---

## 9. Bot commits

| Rule | Detail |
|------|--------|
| Author | DevRefract App / bot |
| Message | `refract: apply <Signature> correction` + stable trailer (product may use `devrefract:` prefix by amendment — pick one and keep stable) |
| Forbidden | Force-push · history rewrite · bot merge of the PR |
| Failure | Honest error; Check/comment reflect failure |

---

## 10. Revalidation

Full Engine re-analysis after:

- Successful Accept  
- Push / synchronize  
- Retry after error  
- Posture change  

During run ⇒ Verdict `pending`. Failure ⇒ `error` (never Healthy). New push invalidates stale Corrections.

---

## 11. Installed vs Enforced

| State | Meaning |
|-------|---------|
| **Installed** | Analyze, comment, publish Check |
| **Enforced** | DevRefract Check is **required** on protected branch / ruleset |

Detect Enforced by reading GitHub rulesets / required checks. If unknown ⇒ treat copy as **Installed** (fail-safe). First value must not require Enforced.

---

## 12. Platform degradations

| Case | Behaviour |
|------|-----------|
| Draft PRs | Analyze; max Warn (no Block) |
| Forks / no commit permission | Analyze; no fake Accept CTA |
| Automation PRs | Treat as normal PRs |
| GitHub API down | No silent Pass / Healthy |

---

## 13. Security

1. Verify webhook signatures always.  
2. Least-privilege App permissions.  
3. Secrets only on server/worker.  
4. Idempotent comment/check updates (dedupe keys in DB).  
5. Sandbox/timeouts in worker — fail closed on claims.  
6. Bot commit path checks branch permissions; fail honestly if denied.  
7. Do not ask users to disable branch protection to “make Accept work.”  

---

## 14. What must never happen

- Requiring Web App to Accept by default  
- Score-based Check descriptions  
- Comment spam / multiple competing Refract comments  
- Claiming “protected” when only Installed  
- Generative Correct landed without human Accept  
- Dual systems where GitHub Verdict ≠ Engine Verdict  

---

## 15. Related documents

- [`DEVREFRACT_ENGINE_ARCHITECTURE.md`](./DEVREFRACT_ENGINE_ARCHITECTURE.md)  
- [`DEVREFRACT_REPOSITORY_STRUCTURE.md`](./DEVREFRACT_REPOSITORY_STRUCTURE.md)  
- [`DEVREFRACT_DATABASE_SCHEMA.md`](./DEVREFRACT_DATABASE_SCHEMA.md)  
- [`DEVREFRACT_MVP_IMPLEMENTATION_PLAN.md`](./DEVREFRACT_MVP_IMPLEMENTATION_PLAN.md)  
- Product: PR Product Contract · Gate Posture · Launch Scope  

---

*End of GitHub App Architecture. Accept-on-PR is non-negotiable; Web remains first-class product UI.*
