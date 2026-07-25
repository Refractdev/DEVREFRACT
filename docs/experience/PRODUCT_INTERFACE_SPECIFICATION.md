# Refract — Product Interface Specification

**Status:** Locked for pre-Figma product specification  
**Audience:** Product Design, Product, Engineering  
**Does not:** Change locked concepts · Redesign prior docs · Tickets · Visual tokens · React  

**Upstream:**  
[`PRODUCT_INTERFACE_ARCHITECTURE_PROPOSAL.md`](./PRODUCT_INTERFACE_ARCHITECTURE_PROPOSAL.md) · [`UX_FLOWS_AND_STATE_MODEL.md`](./UX_FLOWS_AND_STATE_MODEL.md) · Strategy · Definition · PR/Gate/Validation/Confidence contracts  

**Lexicon:** Locked concepts unchanged. UI copy uses approved vocabulary (Overview, Repositories, Account, Healthy, Corrections ready, Accept, Evidence, Correction, Merge checks, Jump to…, etc.). Internal IDs (EXP-*, GateEffect, PRVerdict, PascalCase components) do not appear in pixels. **Navigation label is Overview. Confidence is not a UI place name** — it remains the Outcomes-based product model only.

---

## 0. How to use this document

For each experience, Figma frames must satisfy **Purpose → States → Composition → Data → Interactions → Edges**. If a frame invents a state or action not listed, it is out of contract.

**EXP-H (interim Corrections)** is specified briefly in an appendix — not a permanent product surface.

---

## Ambiguities resolved for Figma

| Ambiguity | Locked resolution |
|-----------|-------------------|
| **Overview vs Repositories as default landing** | If Outcomes count ≥ cold-start N → **Overview**; else → **Repositories** with install/first-PR emphasis. |
| **Two “Overview” labels** (app home + repo tab) | Keep both; disambiguate via chrome: app rail **Overview**; breadcrumb `Repositories / {name}` + tab **Overview**. |
| **Accept affordance on GitHub** | Prefer **check Run action / comment form button** where platform allows; always keep Accept in comment. Never require web. |
| **Diff location** | Primary: expandable in PR comment or linked “View diff” opening GitHub file diff / short confirm step. Full side-by-side may live in thin confirm only — not a Refract web inbox. |
| **Partial Accept UX** | Inclusion by **file/path chips** on the Correction; omit the word Instance. |
| **Advisory chip copy** | Act=`advise` → UI **Advisory**. |
| **Require check vs Enforce** | Primary CTA label: **Require check**. |
| **Blocked vs Corrections ready copy** | Check may fail under Balanced while Installed; comment says **Corrections ready** unless **Enforced**, then merge-blocked language allowed. |

---

# EXP-A — PR Check

### 1. Purpose

| | |
|--|--|
| **User question** | What does CI / branch protection think Refract concluded? |
| **Why it exists** | Machine-readable GateEffect for GitHub Checks / required status — Vercel/GitHub-grade operational clarity |
| **Never here** | Signature essays; Accept UI; Evidence lists; scores; second narrative competing with the comment; fake green on error |

### 2. Entry points

| From | Context already held |
|------|----------------------|
| PR Checks list / merge box | PR number, SHA, repo, branch protection rules |
| Re-run check | Same SHA or new run |
| Required status API | Consumers only see conclusion + description |

User is **not** opening Refract; they are on GitHub.

### 3. Complete state model

| State | Visible | Hidden | Primary | Secondary | Forbidden | Copy principles |
|-------|---------|--------|---------|-----------|-----------|-----------------|
| **Empty** (no run yet) | — | — | — | — | Inventing Healthy | Prefer publish Pending ASAP |
| **Loading / first publish** | Pending | Verdict body | — | — | Pass | — |
| **Pending / Analyzing** | Pending + **Analyzing…** | Instances | Wait | — | Pass/Healthy | Match comment |
| **Healthy** | Pass + short Healthy description | Lists, CTAs | — | Details→comment | Fanfare, “0 issues” | Silence |
| **Needs judgment** | Warn (or Fail soft) + Needs judgment | Accept | Open details | — | Accept CTA on check alone | No Correct claim |
| **Corrections ready** | Fail or Warn per Posture; description Corrections ready | Full Correction | Open details | — | “Merge blocked” if only Installed | G7 |
| **Error** | Fail/neutral + Error | Healthy | Retry/re-run | Override only via comment when Strict | Soft green | Fail closed |
| **Permission / no App** | Fail or missing check | — | Install/reconnect | — | Pretend Enforced | Honest |
| **First-time** | Pending→terminal on first PR | Tour | — | — | Onboarding modal in Checks UI | — |

### 4. Component composition (product)

**Check conclusion** · short **Verdict** phrase · optional link target to PR comment.  
No Signature / Correction / Evidence / Accept blocks on the check itself.

### 5. Data requirements

| Need | Source |
|------|--------|
| Conclusion (pass/warn/block mapping) | Refract GateEffect × Posture × InstallState |
| Description string | Refract from PRVerdict |
| SHA, repo, check context name | GitHub |
| Required? | GitHub rulesets (Enforced detection) |
| Unavailable | GitHub API down → do not invent Pass |

### 6. Interaction rules

| | |
|--|--|
| Consent | None on check alone |
| Automatic | Publish/update on analysis complete; set Pending during run |
| After Accept | Check → Pending → new conclusion |
| Failure | Stay Error/Fail; never Healthy |

### 7. Edge cases

| Case | Spec |
|------|------|
| GitHub unavailable | Last known or Error; no silent Pass |
| Partial analysis | Error or Needs judgment — not Healthy |
| Required check missing (not Enforced) | Installed path; comment still works |
| Repo disconnected | Check absent/fail; web shows disconnect |

### 8. Invariants (EXP-A)

One Refract check · description = Verdict language · never score · Healthy = quiet Pass.

---

# EXP-B — PR comment (Verdict surface)

### 1. Purpose

| | |
|--|--|
| **User question** | Am I safe to merge? If not, which Signature — Accept or Dismiss? |
| **Why it exists** | Primary human decision surface (Dependabot clarity + GitHub review culture) |
| **Never here** | Confidence charts; billing; detector catalog; proposal inbox; chatbot; second Refract comment; “Instance” labels; confidence % |

### 2. Entry points

| From | Context |
|------|---------|
| PR conversation (auto comment) | Full PR + files |
| Check “Details” | Same PR |
| Notification | Deep link to comment |

### 3. Complete state model

| State | Visible | Hidden | Primary | Secondary | Forbidden | Copy |
|-------|---------|--------|---------|-----------|-----------|------|
| **Empty** | Prefer not stay empty — publish Analyzing… | — | — | — | Fake Healthy | — |
| **Loading** | Analyzing… | Accept | — | — | Speculative Correct | Calm |
| **Pending** | Analyzing… | Actions | Wait | Quiet Overview link | Accept | Same as check |
| **Healthy** | One Healthy line | Everything else | — | — | Lists, CTAs, celebration | Silence |
| **Needs judgment** | Verdict + Signature rows as **Advisory** + short why | Accept | Dismiss optional | Expand why | Accept on Advisory | Advise ≠ failure |
| **Corrections ready** | Verdict + Signature + **Correction** + Evidence rollup + **Accept** | Scores | **Accept** | Dismiss; expand Evidence; view diff; partial chips | Accept-all unless safe set; auto-accept | Precise |
| **Error** | Error + cause class | Healthy | Retry | **Override** if Strict+error | Soft green | Fail closed |
| **Permission / fork / no commit** | Advisory/diff; no Accept or disabled Accept + reason | Fake Accept | Dismiss / manual | — | Fake fully-ready Accept | P1-G |
| **First-time** | Same states; optional one quiet “how Accept works” once | Tour wall | — | — | Force web | — |
| **Applying / post-Accept** | Analyzing… / Updating check… | “Applied” until verified | Wait | — | Success copy on fail | — |

**Hierarchy (fixed):** Verdict → Signature attribution → items → Correction + Evidence → Accept/Dismiss(/Override) → check/gate line (Enforced-aware).

### 4. Component composition

**Verdict** · **Signature** (name + path; Act as Correct/Advisory) · **Correction** · **Evidence** · **Accept** · **Dismiss** · **Override** (rare) · **Check** status line · Diff (via expand/link) · optional quiet link to Overview/Repository.

### 5. Data requirements

| Need | Source |
|------|--------|
| PRVerdict, Instances→Signature/Act, Correction diffs, Evidence grades | Refract |
| PR metadata, permissions, draft/fork | GitHub |
| InstallState / Posture | Refract (+ GitHub for Enforced) |
| Historical Outcomes | Not required on PR |
| Unavailable Evidence | Grade `unknown`; withhold Correct |

### 6. Interaction rules

| Action | Consent | Next |
|--------|---------|------|
| Accept | Required | Bot commit → Applying → Analyzing… → new Verdict + Check |
| Dismiss | Soft | Recompute Verdict |
| Override | Explicit, rare | Lift Strict error block; not Healthy; not Dismiss |
| Expand Evidence / Diff | None | Disclosure only |
| Automatic | Detect, package, comment upsert, check update | — |

**Failure after Accept:** never “applied”; Error / Needs judgment; Check fails closed.

### 7. Edge cases

| Case | Spec |
|------|------|
| Correction commit fails | Failed lifecycle; Error copy; Accept may retry if still available |
| User dismisses all Correct-ready | Recompute → Healthy or Needs judgment |
| New push mid-Accept | Invalidate stale Correction; restart Pending |
| Partial analysis | Error / Needs judgment |
| GitHub comment API fail | Check still carries conclusion if possible; no silent Healthy |

### 8. Invariants (EXP-B)

PR is where Accept lives · one comment updated in place · Healthy almost invisible · Evidence beats scores · no web required.

---

# EXP-C — Overview (web home)

### 1. Purpose

| | |
|--|--|
| **User question** | Is trust in AI-speed change improving? |
| **Why it exists** | Confidence narrative from Outcomes — memory, not merge factory |
| **Never here** | Accept; live Correction inbox; scores/%; dashboards; MCP/billing heroes; chatbot; fake curve |

**Navigation label is Overview. Confidence is not a UI place name.**

### 2. Entry points

| From | Context |
|------|---------|
| App rail **Overview** | Authenticated user |
| Post-login default | If cold start cleared |
| Quiet PR link | Optional |

### 3. Complete state model

| State | Visible | Hidden | Primary | Secondary | Forbidden | Copy |
|-------|---------|--------|---------|-----------|-----------|------|
| **Empty / first-time / cold start** | **Not enough merge history yet** + CTA to Repositories / install / open PR | Curve | Go to Repositories / Require check path | — | Synthetic Confidence | Honest |
| **Loading** | Skeletons for lead + chart | Numbers | — | — | Fake AI progress | — |
| **Healthy org period** | Calm lead + flat/good Avoided vs shipped | Alerts spam | Read | — | Fireworks | Quiet pride |
| **Needs attention** | Lead + curve + **Needs attention** list | Inbox | Open GitHub PR / repo | — | Accept in Overview | Sparse |
| **Corrections ready** (elsewhere) | Appear only as attention rows linking out | Inline Accept | Follow link | — | Merge here | — |
| **Error** | Load failure + Retry | Green empty chart | Retry | — | — | — |
| **Permission** | Limited repos note | — | Reconnect GitHub | — | — | — |

### 4. Component composition

Lead sentence (Confidence/Outcomes read) · **Avoided vs shipped** chart · **Common patterns** / **Top signatures** · **Needs attention** · no Accept/Dismiss/Override.

### 5. Data requirements

| Need | Source |
|------|--------|
| Outcomes aggregate, Signature tallies, attention pointers | Refract memory |
| Live PR Accept state | Not required (links only) |
| GitHub | Optional for deep links |
| Unavailable history | Cold-start empty — not a gauge |

### 6. Interaction rules

Read-only for merge decisions · clicks leave to GitHub or Repository · no consent for code · after Accept elsewhere, Overview updates only when Outcomes exist (often post-merge).

### 7. Edge cases

No outcomes → cold start · disconnected repos → attention/install · partial Outcome attribution → Neutral / omit from curve until clear.

### 8. Invariants (EXP-C)

Editorial not dashboard · no scores · cold start forbids fake Confidence · Attention links out for action · Overview is the place; Confidence is the model.

---

# EXP-D — Repositories

### 1. Purpose

| | |
|--|--|
| **User question** | Which repositories are under control / need attention? |
| **Why it exists** | Place-finding; InstallState scanning |
| **Never here** | Instance inbox; health sort; score columns; Accept |

### 2. Entry points

App rail · cold-start default · Jump to… · Install flow exit sometimes.

### 3. Complete state model

| State | Visible | Hidden | Primary | Secondary | Forbidden |
|-------|---------|--------|---------|-----------|-----------|
| **Empty** | Connect/install CTA | Monitoring copy | Install / add repo | — | “Monitor health” |
| **Loading** | Row skeletons | — | — | — | — |
| **Healthy list** | Rows: name · Installed/Enforced · calm trend | Open-issue counts as sort key | Open repo | Add repo | Score |
| **Needs attention** | Attention-first sort | — | Open repo / PR link if present | — | — |
| **Error** | Retry | — | Retry | — | — |
| **Permission** | Reconnect GitHub | — | Connect | — | Fake Enforced |
| **First-time** | Empty or single repo | Tour | Add/install | Sample if allowed | Transforms home |

### 4. Component composition

Repository rows · **Installed** / **Enforced** · attention affordance · add-repo action.

### 5. Data requirements

Repo list + InstallState + attention flags from Refract; GitHub for connection; Outcomes optional for trend word.

### 6. Interaction rules

Select → Repository · no merge consent · automatic refresh of install badges when known.

### 7. Edge cases

Disconnected mid-list · App installed but repo not selected · sample repo labeled honestly.

### 8. Invariants (EXP-D)

Attention ≠ issue count · no inbox · forward empty state.

---

# EXP-E — Repository (Overview · History · Merge checks)

Treat as **one experience, three regions**.

### 1. Purpose

| | |
|--|--|
| **User question** | What is this repository’s live status, history, and merge-check setup? |
| **Why it exists** | Per-repo memory + Install/Strictness utility; **not** where merges happen |
| **Never here** | Becoming a PR product or PR inbox; Instance/Correction lists as the primary repo surface; detector settings; score history; permanent Corrections inbox. Open PR Verdicts appear **only as links out to GitHub**. |

### 2. Entry points

Repositories row · Jump to… · PR quiet link · Install success.

Context: `repoId`, InstallState, Posture.

### 3. State model by region

#### Overview tab

| State | Visible | Hidden | Primary | Secondary | Forbidden |
|-------|---------|--------|---------|-----------|-----------|
| **Empty open PRs** | Installed/Enforced · calm “no open PRs needing Refract” | Fake work; Instance lists | Open GitHub | Merge checks | Invent Instances; local Accept inbox |
| **Loading** | Skeletons | — | — | — | — |
| **Needs attention / Corrections ready** | Links to open PRs with Verdict phrases | Inline Accept; embedded Correction queue | Open on GitHub | Interim Corrections only if EXP-H live | Accept on web as default |
| **Error** | Analysis/install error note | Healthy badge lie | Retry / reconnect | — | — |
| **Permission / disconnected** | Disconnected state | Enforced claim | Reconnect | — | — |
| **First-time** | Installed + “Open a PR” | Dashboard | GitHub | Require check later | Demo inbox as success |

#### History tab

| State | Visible | Hidden | Primary | Forbidden |
|-------|---------|--------|---------|-----------|
| **Empty** | No Outcomes yet | Fake events | Point to merges | Backfill from scores |
| **Loading** | Skeletons | — | — | — |
| **Success** | Events · Avoided/Shipped/Neutral · Signatures | Edit/delete history | Scan | Mutable “fix” |
| **Error** | Retry | — | Retry | — |

#### Merge checks (utility)

| State | Visible | Hidden | Primary | Secondary | Forbidden |
|-------|---------|--------|---------|-----------|-----------|
| **Installed** | Strictness · Require check CTA · honesty copy | “Protected”; title “Posture” | Require check | Change Strictness | Lie Enforced |
| **Enforced** | Enforced badge · Strictness | — | Adjust Strictness | — | — |
| **Permission** | Cannot read ruleset | — | Explain / docs | — | Fake Enforced |
| **First-time** | Balanced default explained briefly | Posture quiz | — | — | Settings maze |

### 4. Component composition

**Installed/Enforced** · Verdict links (phrases) · History / Outcome rows · **Signature** names in history · **Merge checks** (Strictness = Posture concept) · **Require check** · optional interim **Corrections**.

### 5. Data requirements

| Need | Source |
|------|--------|
| InstallState, Posture, HistoryEvents, Outcomes | Refract |
| Open PR list + links | GitHub + Refract Verdict cache |
| Enforced detection | GitHub rulesets/required checks |
| Unavailable ruleset | Show Installed only; don’t claim Enforced |

### 6. Interaction rules

Strictness change → may revalidate open PRs (Pending on those PRs) · Require check → GitHub native flow · never Accept here as default · History append-only.

### 7. Edge cases

Ruleset API incomplete → unknown Enforced = treat as Installed for copy · repo rename · EXP-H visible only with interim banner.

### 8. Invariants (EXP-E)

Action on GitHub · History is memory · Merge checks ≠ detector catalog · Posture concept without “Posture” chrome title · **Repository is not a PR inbox**.

---

# EXP-F — Account

### 1. Purpose

| | |
|--|--|
| **User question** | Who am I / plan / keys? |
| **Why it exists** | Utility (Stripe Account pattern) |
| **Never here** | Product story; Overview widgets; Accept; Signature browsing |

### 2. Entry points

Account menu · Jump to… · Billing deep links.

### 3. Complete state model

| State | Visible | Primary | Forbidden |
|-------|---------|---------|-----------|
| **Empty profile fields** | Editable defaults | Save | — |
| **Loading** | Skeletons | — | — |
| **Success** | Profile · Billing · Integrations · Danger | Save / Manage billing | Marketing heroes |
| **Error** | Inline + toast | Retry | — |
| **Permission / billing fail** | Honest Stripe/GitHub errors | Retry | Soft success |
| **First-time** | Minimal profile | Continue | Forced tour |

Danger: hard confirm. Integrations: demoted MCP/API — not peer to Overview.

### 4. Component composition

Account sections only — no Verdict/Correction/Evidence.

### 5. Data requirements

User profile, plan, keys from Refract (+ Stripe/GitHub OAuth). No Outcomes required.

### 6. Interaction rules

Save profile · external billing · revoke keys with confirm · no merge automation.

### 7. Edge cases

Plan limit reached → Billing, not Overview panic · GitHub disconnect → affect Install elsewhere.

### 8. Invariants (EXP-F)

Utility only · back target Overview or Repositories per landing rule · no score chrome.

---

# EXP-G — Install flow

### 1. Purpose

| | |
|--|--|
| **User question** | How do I get first merge-time value? |
| **Why it exists** | Bind GitHub App + repo; exit to PR path |
| **Never here** | Detector tour; multi-pillar setup; demo inbox as definition of success; fake Enforced |

### 2. Entry points

Signup · gated until install complete · Repositories empty CTA · Account reconnect.

### 3. Complete state model

| State | Visible | Hidden | Primary | Secondary | Forbidden |
|-------|---------|--------|---------|-----------|-----------|
| **Empty / first-time** | Install GitHub App · then pick repo | Pillar chooser | Install | Sample (secondary) | “Onboarding” brand walls |
| **Loading** | Connecting… / Installing… | Progress theater that implies analysis done | — | — | Fake AI progress |
| **Pending App approval** | Wait/instruction | — | Open GitHub | — | Claim Installed early |
| **Healthy success** | Installed · next: open a PR / go to Repository Overview | Celebration dashboard | Open GitHub / Repository | Require check later | Land on Corrections inbox |
| **Needs attention** | Missing repo selection | — | Pick repo | — | — |
| **Error** | OAuth/permission errors | Soft success | Retry | — | — |
| **Permission denied** | Precise scopes | — | Retry with App | — | — |

### 4. Component composition

Install / connect actions · repo picker · **Installed** confirmation · optional sample · **no** Verdict/Accept.

### 5. Data requirements

GitHub App install + repo membership from GitHub; Refract project bind; Posture default Balanced; InstallState Installed.

### 6. Interaction rules

Automatic: create bind, default Posture · Consent: GitHub OAuth/App install · After success: Repository Overview or explicit “open a PR” — **not** web Accept loop.

### 7. Edge cases

User installs App but grants zero repos · org admin required · sample vs real dual path (sample clearly labeled).

### 8. Invariants (EXP-G)

Installed ≠ Enforced · first value = first PR Verdict · no configuration maze.

---

## Cross-cutting interaction map (Accept)

```text
EXP-B Accept
  → bot commit (automatic after consent)
  → EXP-A + EXP-B → Analyzing… / Pending
  → success: new Verdict (often Healthy or remaining items)
  → failure: Error / Needs judgment; never “applied”
  → merge later → Outcome → EXP-C/E History/Overview update
```

Dismiss → recompute Verdict only (no commit).  
Override → Strict+error only; not Healthy; not Dismiss.

---

## Global edge-case matrix

| Case | EXP-A | EXP-B | EXP-C | EXP-D/E | EXP-G |
|------|-------|-------|-------|---------|-------|
| GitHub unavailable | No Pass | Error/stale honesty | Links may fail | Disconnect UI | Error |
| Partial analysis | Error/Needs judgment | Same | — | — | — |
| Correction fails | Fail | Failed copy | — | — | — |
| User dismisses | Update | Recompute | Later Outcomes | — | — |
| Required check missing | Installed semantics | Corrections ready copy | — | Require check CTA | — |
| Repo disconnected | Missing/fail | — | Attention | Badge/reconnect | Re-install |
| No outcomes yet | — | — | Cold start | History empty | — |

---

## Product invariants (all designers & engineers)

1. **Healthy is almost invisible** — one line + quiet Pass.  
2. **GitHub PR is the primary decision surface** — Accept/Dismiss live there.  
3. **Web is memory and merge-check posture** — not where merges are decided.  
4. **No dashboards, scores, confidence %, chatbots, proposal inboxes, detector catalogs, fake AI progress.**  
5. **Locked concepts unchanged** — UI labels follow naming principles; contracts keep GateEffect, Posture, Instance, etc.  
6. **Evidence bounds claims** — unknown/contradicted never become success.  
7. **Installed ≠ Enforced** — copy and emotion match.  
8. **Accept → commit → revalidate** is one meaning; UI says Analyzing…/Updating check….  
9. **One Refract check + one summary comment** (updated in place).  
10. **Cold start forbids synthetic Confidence** on Overview.  
11. **Advise/Advisory is not product failure.**  
12. **Repository is not a PR inbox** — links out only.  
13. **If Figma invents a state not in this spec or UX_FLOWS, stop.**

---

## 12. Canonical User Journeys

### Journey 1 — First value

**Path:** New user → Install → Repository → First PR → Verdict → Merge → Outcome  

| | |
|--|--|
| **User intent** | Get real merge-time value with minimal setup — see whether Refract helps on an actual PR. |
| **Entry point** | Signup / empty Repositories / Install CTA. |
| **States encountered** | Install: empty → loading → Installed (not Enforced). Repository Overview: first-time / empty open PRs. PR: Analyzing… → Healthy \| Corrections ready \| Needs judgment \| Error. After merge: Outcome recorded; Overview may still be cold start. |
| **Surfaces** | **EXP-G** Install → **EXP-D** Repositories (optional) → **EXP-E** Repository Overview → **EXP-A** Check + **EXP-B** comment → (merge on GitHub) → Outcome → later **EXP-C** Overview / **EXP-E** History. |
| **Allowed actions** | Install App; bind repo; open/sync PR; wait; Accept/Dismiss only if Verdict requires; merge on GitHub; optionally Require check later. |
| **Forbidden actions** | Land on a proposal/Corrections inbox as “success”; claim Enforced/Protected; fake Confidence curve; force web Accept; detector configuration; celebrate Healthy with lists. |
| **Trust principles preserved** | Installed ≠ Enforced; first value = first PR Verdict; Healthy stays quiet; Evidence/Accept only when Correct-ready; Outcomes — not scores — begin memory. |

---

### Journey 2 — Correction acceptance

**Path:** PR → Corrections ready → Evidence → Accept → Bot commit → Updating check → New Verdict  

| | |
|--|--|
| **User intent** | Inspect a ready Correction and consent to land it on the PR branch safely. |
| **Entry point** | GitHub PR (comment and/or Check details) showing **Corrections ready**. |
| **States encountered** | Corrections ready → (optional Evidence expand / diff) → Accept → Applying → Analyzing… / Updating check… → verified new Verdict (often Healthy or remaining items) \| failed → Error / Needs judgment. |
| **Surfaces** | **EXP-B** (primary decision) · **EXP-A** (Pending → new conclusion) · GitHub diff/PR · web **not required**. **EXP-C/E** update only later via Outcomes/History if relevant. |
| **Allowed actions** | Expand Evidence; view diff; partial inclusion chips; **Accept**; **Dismiss**; wait through revalidation. |
| **Forbidden actions** | Auto-accept; Accept on Advisory; “applied” on commit/revalidate failure; requiring Overview to Accept; score/confidence %; second Refract comment; treating Repository as the Accept surface. |
| **Trust principles preserved** | Diff + Evidence = consent; Accept → bot commit → revalidate is one meaning; fail closed; Check description matches Verdict; silence only after true Healthy. |

---

### Journey 3 — Failure and recovery

**Path:** PR → Error → Retry → Recovery or Override path  

| | |
|--|--|
| **User intent** | Understand that Refract could not complete an honest Verdict, then recover without fake green. |
| **Entry point** | PR Check/comment in **Error** (analysis, infra, permission, or revalidation failure). |
| **States encountered** | Error → Pending/Analyzing… on retry → terminal Verdict \| or Strict+error → **Override** (lifts enforcement only) without becoming Healthy \| permission path → reconnect/install (EXP-G/D/E). |
| **Surfaces** | **EXP-A** · **EXP-B** · on permission: **EXP-G** / **EXP-E** / Account as needed · **not** Overview inventing success. |
| **Allowed actions** | Retry / re-run check; read error cause; **Override** only when Strict+error; reconnect GitHub; Dismiss unrelated Advisories if present — Override ≠ Dismiss. |
| **Forbidden actions** | Mapping Error → Healthy; soft Pass after crash; Override creating Healthy or dismissing Instances; hiding missing Evidence as success; fake AI progress. |
| **Trust principles preserved** | Unknown/Error fail closed; Override rare and explicit; Installed honesty if check can’t publish; recovery re-enters Analyzing… then a real Verdict. |

---

## Related documents

- [`PRODUCT_INTERFACE_ARCHITECTURE_PROPOSAL.md`](./PRODUCT_INTERFACE_ARCHITECTURE_PROPOSAL.md)  
- [`UX_FLOWS_AND_STATE_MODEL.md`](./UX_FLOWS_AND_STATE_MODEL.md)  
- [`PRODUCT_EXPERIENCE_STRATEGY.md`](./PRODUCT_EXPERIENCE_STRATEGY.md)  
- [`PRODUCT_EXPERIENCE_DEFINITION.md`](./PRODUCT_EXPERIENCE_DEFINITION.md)  
- [`PR_PRODUCT_CONTRACT.md`](./PR_PRODUCT_CONTRACT.md) · [`GATE_POSTURE.md`](./GATE_POSTURE.md) · [`VALIDATION_CONTRACT.md`](./VALIDATION_CONTRACT.md) · [`CONFIDENCE_MODEL.md`](./CONFIDENCE_MODEL.md) · [`CORE_OBJECTS.md`](./CORE_OBJECTS.md)
