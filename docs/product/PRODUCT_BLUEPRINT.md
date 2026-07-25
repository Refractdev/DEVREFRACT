# Refract — Product Blueprint

> **Status:** Highest authority · source of truth for what Refract is  
> **Owner:** Product (CPO)  
> **Audience:** Product, Design, Engineering, Leadership  
> **Authority:** If any other document conflicts with this blueprint, **this document wins**. Change it only with explicit Product sign-off.

This blueprint defines the product — identity, philosophy, principles, architecture, UX vision, application structure, and how we decide. It is not an implementation plan, not a design-token sheet, and not a copy deck.

| Companion | Responsibility |
|-----------|----------------|
| [`FOUNDATION_LOCKS.md`](./FOUNDATION_LOCKS.md) | Registry of locked founder decisions (mechanism law index) |
| [`PRODUCT_VISION_LONG_TERM.md`](./PRODUCT_VISION_LONG_TERM.md) | Post-v1 destination: repository integrity under trust law |
| [`ROADMAP.md`](./ROADMAP.md) | Horizons after Engine 0.5 |
| [`VALIDATION_CONTRACT.md`](./VALIDATION_CONTRACT.md) · [`CORRECTION_SYSTEM.md`](./CORRECTION_SYSTEM.md) · [`GATE_POSTURE.md`](./GATE_POSTURE.md) · [`PR_PRODUCT_CONTRACT.md`](./PR_PRODUCT_CONTRACT.md) · [`LAUNCH_SCOPE.md`](./LAUNCH_SCOPE.md) · [`SIGNATURE_MODEL.md`](./SIGNATURE_MODEL.md) · [`SIGNATURE_CATALOG_V1.md`](./SIGNATURE_CATALOG_V1.md) · [`CONFIDENCE_MODEL.md`](./CONFIDENCE_MODEL.md) · [`REPOSITORY_INTELLIGENCE.md`](./REPOSITORY_INTELLIGENCE.md) · [`CORE_OBJECTS.md`](./CORE_OBJECTS.md) · [`INTELLIGENCE_PHILOSOPHY.md`](./INTELLIGENCE_PHILOSOPHY.md) | Mechanism contracts (subordinate; binding) |
| [`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md) | How we execute the blueprint in the codebase |
| [`DESIGN_PRINCIPLES.md`](./DESIGN_PRINCIPLES.md) | How we think about product UX |
| [`COPY_GUIDELINES.md`](./COPY_GUIDELINES.md) | How Refract speaks |

---

## Table of contents

0. [Non-Negotiables](#0--non-negotiables)
1. [Product Identity](#1--product-identity)
2. [Product Principles](#2--product-principles)
3. [Product Architecture](#3--product-architecture)
4. [UX Vision](#4--ux-vision)
5. [Experience Flows](#5--experience-flows)
6. [Application Structure](#6--application-structure)
7. [What Was Removed and Why](#7--what-was-removed-and-why)
8. [Transformation Intent](#8--transformation-intent)
9. [Decision Framework](#9--decision-framework)

---

# 0 — NON-NEGOTIABLES

Internal company laws. Short. Immutable. Not debated in standups.

1. **The PR is the product.** Value lives where merge decisions already happen.
2. **The web app exists to build trust and present integrity memory — not to become a second review inbox.** Findings Accept stays GitHub-native. Web may show Confidence, Plans, and repository posture. If Web becomes the place people triage raw issue floods, we have failed.
3. **We never compete with GitHub.** We augment the pull request; we do not replace the platform.
4. **We never rebuild GitHub.** No second inbox, no second review UI, no second source control.
5. **We optimize for confidence, not issue count.** Debt avoided beats issues shown.
6. **Silence is a feature.** A healthy PR earns one green line — not a report. Silence applies only after a proven Healthy verdict — never after incomplete analysis.
7. **Every feature must remove work from developers.** If it adds triage, configuration, or context switching, it does not ship.
8. **Correct when safe; otherwise Advise or Refuse.** Every finding aspires to a safe, ready correction. An incomplete finding is Advise or Refuse — never a hallucinated fix. Hierarchy: Correct → Advise → Refuse. See [`CORRECTION_SYSTEM.md`](./CORRECTION_SYSTEM.md).
9. **AI-generated structural debt is our primary problem.** Commodity lint and style are not our job. **Security is a first-class integrity domain under the same trust model** (Evidence, Act descend, scarce Correct) — phased; never Sonar-style CVE spam. See [`PRODUCT_VISION_LONG_TERM.md`](./PRODUCT_VISION_LONG_TERM.md).
10. **One question per page.** If a screen answers two questions, split it or cut it.
11. **Opinionated beats configurable.** We decide what “production-ready” means; users choose posture, not rule catalogs.
12. **Trust is more valuable than coverage.** One confident false positive costs more than ten missed detections.
13. **Remove before adding.** Product entropy is the internal enemy. When in doubt, cut.
14. **Never claim more than evidence allows.** Healthy, “tests still pass,” and confidence trends require proof. See [`VALIDATION_CONTRACT.md`](./VALIDATION_CONTRACT.md).
15. **Never attribute to a named agent without strong provenance.** Default voice: “This change…”. Heuristic “looks like AI” attribution is forbidden. See [`LAUNCH_SCOPE.md`](./LAUNCH_SCOPE.md).
16. **Never auto-apply a correction without explicit Accept.** Accept lands a bot commit on the PR branch. **Exception:** explicit smoke/benchmark mode may auto-apply **Tier A only**.
17. **The PR remains the production gate.** Whole-repo understanding and Improvement Plans may surface on Web; production mutation stays Accept-gated (GitHub-first).
18. **Validate before Deliver; rollback on failure.** After apply, project-class Evidence when available; failed validation must not be narrated as success.

---

# 1 — PRODUCT IDENTITY

## Product name

**Refract.**

## Category

Refract does not compete in an existing category. It creates one:

> **AI Code Integrity** — the discipline of ensuring that code generated by AI reaches production as healthy as if a staff engineer had written it.

External and internal one-liner:

> **Refract is the immune system for AI-generated code.**

### Why this category needs to exist

For fifty years, writing code was the slow, expensive step. Tools — IDEs, linters, CI, review — assumed writing was scarce and review comparatively cheap.

AI inverted that. A developer with Cursor, Copilot, Claude Code, Bolt, or Lovable produces in a day what used to take a week. Review still happens at human speed. Volume into the repository grew ~10×; judgment capacity did not. **Nobody is guarding the new bottleneck.**

### Why existing categories are insufficient

- **Linters (ESLint, Biome):** style and local errors. They do not understand architectural patterns or distinguish AI-written code from human-written code.
- **Static analysis / code quality (SonarQube, Codacy, DeepSource):** built for the era when writing was the bottleneck. They *measure*; they do not *fix*. They know nothing about AI codegen failure modes.
- **AI code review (CodeRabbit):** comments generically — more text for a human who already cannot read everything. It aggravates the bottleneck.
- **AI coding tools (Cursor, Copilot):** they are the *source* of the problem. They will not be the impartial judge of their own output.

### Why traditional quality tools optimize the wrong variable

They optimize for *finding* and *measuring*, because review attention used to be abundant. Today attention is the scarce resource. A tool that produces more findings for humans to triage optimizes the wrong variable.

### Why AI-generated code creates a new risk

AI optimizes for “works now,” not “evolves well.” It writes locally correct, globally incoherent code — and does so with confidence that fools reviewers. The debt is **plausible debt**: it compiles, tests pass, it reads fine, and it is structurally wrong in repeatable ways:

- `useEffect` with missing dependencies, stale closures, or no cleanup
- state explosion (many `useState` where a reducer belongs)
- business logic inside UI components
- direct API/`fetch` calls inside components
- architectural layer violations (UI importing data/DB layers)
- duplicated blocks across files because the agent never saw the rest of the repo
- generic naming, missing error boundaries, missing timeouts

These are not style nits. They are the seeds of the “month 6” collapse — teams using AI move slower than before, and nobody knows why.

## What Refract does

- Understands the **specific patterns** of AI-generated technical debt.
- **Corrects** them — proposes the fix as committable, test-verified diffs.
- **Guards the merge** — decides whether AI-authored change is safe to enter the main branch.
- **Builds trust over time** — shows whether a team’s relationship with AI-written code is improving or eroding.

## What Refract does not do

- It is **not** a better linter.
- It is **not** a modern SonarQube.
- It is **not** a metrics dashboard.
- It is **not** a generic AI review bot.
- It is **not** a security scanner product — security findings are one *kind* of AI debt inside a single verdict, not a separate pillar.
- It is **not** a tool that only finds problems.
- It is **not** a tool that blames developers — it speaks of what *the AI* did.
- It is **not** a configuration platform.

## What competitors misunderstand

Competitors believe the job is to **surface more information to the human**. In the AI era, human attention is scarcest. The job is the opposite: **remove work** — detect, understand, and safely fix — so humans spend judgment only where judgment is required. Volume of findings is a vanity metric from the old era.

## Fundamental belief

> **AI should be allowed to write at machine speed only if something reviews at machine speed. Refract is that something.**

## One-sentence product definition

> **Refract is the immune system for AI-generated code — it catches, at the moment of merge, the debt AI leaves behind, and fixes it before it reaches production.**

## Product manifesto

We were not founded to build another code-analysis dashboard. We were founded because AI broke the fifty-year balance between writing and reviewing software, and someone has to guard the new bottleneck.

The product that deserves to exist is smaller, more opinionated, and nearly invisible. It lives in the pull request. It corrects instead of complaining. It knows how AI fails better than the AI knows itself. And it makes a developer feel something no other tool offers today: **protected.**

We measure ourselves by debt avoided, not by issues shown. We treat trust as sacred — one confident false positive costs more than ten missed detections. We stay silent when the code is healthy, because silence is a feature. And we never make the developer leave the place where they already work.

We refuse to be six products. We refuse to be enterprise-configurable. We refuse to be a place the developer has to visit. We are one sharp thing, delivered in the flow, backed by an intelligence that compounds with every pull request it sees.

## Core promise

> **Install Refract, and code written by AI reaches production as healthy as if your best engineer wrote it — without you having to review it at human speed.**

This is the **manifesto promise**, not the operational definition of the Healthy ✓ verdict. Healthy ✓ is defined in [`VALIDATION_CONTRACT.md`](./VALIDATION_CONTRACT.md) (analysis complete; no open Correct-class items; no blocking needs-judgment; no validation failure; no engine error). It does **not** mean bug-free, fully secure, or literally staff-engineer equivalent.

## v1 product honesty

Category ambition is global (**AI Code Integrity**). **v1 shipping contract** is narrower:

- **Stack:** React + TypeScript-first (Next.js / React-like first-class). Qualify product claims accordingly.
- **Host:** GitHub-first wedge (not a sworn forever monopoly). Engine stays conceptually host-agnostic.
- Details: [`LAUNCH_SCOPE.md`](./LAUNCH_SCOPE.md).

---

# 2 — PRODUCT PRINCIPLES

These principles override convenience, precedent, and “how other SaaS do it.” Every decision is judged against them. The [Non-Negotiables](#0--non-negotiables) are the short form; this section is the operating explanation.

## 1. The PR is the center of gravity

**Statement.** Refract acts where decisions already happen: the pull request. The developer never leaves their workflow because of us.

**Why.** Context switching is the tax that kills developer tools. The PR is the chokepoint every change passes through, regardless of which agent or editor produced it, and it is where review already happens.

**In practice.** Detection, explanation, correction, approval, and the merge gate all live inside GitHub. The web app creates *understanding and confidence* — never an inbox of problems to hunt.

**If violated.** We become “another dashboard,” time-to-value collapses, and we fall back into the commoditized category we exist to escape.

## 2. Correct, don’t only report

**Statement.** Every detected problem **aspires** to a safe, ready correction. When a safe deterministic correction is not possible, we **Advise** or **Refuse** — we do not invent a fix.

**Why.** In a world of code overflow, one more opinion is noise; a correction is relief. The value chain is **Detection → Understanding → Safe correction → Merge confidence** — reporting alone stops at step one. A fake fix destroys trust faster than silence.

**In practice.** Hierarchy: **Correct → Advise → Refuse**. Corrections are deterministic transforms (v1). Runtime may only **descend** Act (Correct→Advise), never elevate without an approved transform. See [`CORRECTION_SYSTEM.md`](./CORRECTION_SYSTEM.md) and [`INTELLIGENCE_PHILOSOPHY.md`](./INTELLIGENCE_PHILOSOPHY.md).

**If violated.** We become a worse CodeRabbit — more text for an overloaded human to read — or worse, a confident wrong patch.

## 3. Zero configuration

**Statement.** Refract works the moment it is installed. It has opinions instead of settings.

**Why.** Every configuration field is a decision we push onto the user and a barrier to the “aha” moment. Deciding what “production-ready” means is *our* job.

**In practice.** No rule catalogs, no numeric thresholds, no per-detector toggles, no guidelines JSON at onboarding. The single allowed knob is **gate posture** (relaxed → balanced → strict), with a sensible default.

**If violated.** We become enterprise-slow, generic, and paralyzing; the “aha” dies in a settings screen.

## 4. AI-specific intelligence

**Statement.** Refract specializes in how AI agents create debt. Everything a linter already does well is not our job.

**Why.** This is our only defensible differentiation and the source of a compounding data advantage.

**In practice.** We lead with AI-pattern detectors (state explosion, effect misuse, prop drilling, layer violations, API-in-component, duplicated logic, missing error boundaries/timeouts, generic naming). We do not ship commodity checks that ESLint/Biome do better.

**If violated.** We dilute the one thing that makes us un-copyable and slide back into “just another linter.”

## 5. Trust over metrics

**Statement.** The product optimizes for one question: *“Can I trust AI writing my code, and is that trust improving?”*

**Why.** Findings, scans, dashboards, and activity graphs are vanity metrics from the old era. They measure our activity, not the user’s outcome.

**In practice.** The web app’s headline is a human-readable confidence read and a trend, never a count. The star metric is **debt avoided vs. debt shipped**, not issues found.

**If violated.** We optimize to scare instead of to help, and we rebuild the generic dashboard by accident.

## Supporting principles (also non-negotiable)

- **Silence is a feature.** A clean PR is one green line, not a report — only after proven Healthy.
- **Blame patterns / the change, not the human.** Never “you wrote bad code.” Default: “This change introduces…”. Named tools (Cursor, Copilot, …) only with strong provenance. “The agent” is category voice, not factual authorship without evidence.
- **Reversible by default.** Every correction is a revertible bot commit; never a destructive action; never auto-applied.
- **Agent- and editor-agnostic.** We work without requiring a specific IDE. We analyze human PRs too. Agnostic ≠ invent which tool wrote the code.
- **One visual language everywhere.** Surfaces that deliver value obey the same design system. No exceptions.
- **When in doubt, remove.** Product entropy is our greatest internal threat.
- **We maintain, we don’t author.** Corrections reconnect code to abstractions that already exist. We do not invent greenfield architecture for the user.
- **Accumulates history, not mystical learning.** Every protected PR adds outcome history. “Architecture understanding” is rediscovered at analysis time. See [`REPOSITORY_INTELLIGENCE.md`](./REPOSITORY_INTELLIGENCE.md).
- **Installed ≠ Enforced.** Analysis can deliver first value when the App is installed. “Protected” / “guarded merges” requires the Refract check to be required on the branch. See [`GATE_POSTURE.md`](./GATE_POSTURE.md).
- **One-off exception = PR Dismiss.** No standing exception catalogs in settings.

---

# 3 — PRODUCT ARCHITECTURE

Refract is three concentric layers. Value travels outward: the engine works in silence → the PR delivers the action → the cockpit builds understanding and trust.

## Layer 1 — Intelligence Engine (invisible)

The intelligence. It is never a surface the user configures or browses.

**Responsibilities:**

- AI-pattern **detection via deterministic static analysis** (AST / structural rules) mapped to curated **Signatures**
- Emission of **Instances** (concrete occurrences)
- Classification into **Correct / Advise / Refuse**
- Generation of **deterministic** corrections (transforms) — not generative code authorship in v1
- Validation evidence (typecheck, tests when present, exposure checks as applicable)
- Risk evaluation feeding posture (what blocks vs warns)

**LLM role (v1):** optional **copy/explanation enrichment only**. The LLM never creates Instances, never authors Correction diffs, never decides debt.

**Why the user does not interact with this layer.** The engine’s job is to remove work, not add it. Exposing its knobs would violate zero-configuration. Mechanism contracts: [`INTELLIGENCE_PHILOSOPHY.md`](./INTELLIGENCE_PHILOSOPHY.md), [`SIGNATURE_MODEL.md`](./SIGNATURE_MODEL.md), [`SIGNATURE_CATALOG_V1.md`](./SIGNATURE_CATALOG_V1.md).

The engine **accumulates outcome history** across PRs (repo-level). It does not mystically “learn architecture” via hidden memory.

## Layer 2 — PR Experience (primary surface)

The pull request is where Refract acts and where ~90% of usage and 100% of the “aha” happen.

**How Refract appears inside GitHub:**

- A **status check** on the PR (the gate).
- A **single summary comment** — never a wall of line-by-line comments.

**Ideal PR information hierarchy:**

1. **Verdict** — one sentence at the top. Healthy PR: *“Refract — AI-written code is healthy ✓”* (only when Healthy is proven per Validation Contract) and nothing more.
2. **What this change did** — per problem, human language, pattern-attributed: *“This change puts the API call inside the component and duplicates fetch logic that already exists in `useUser`.”* (Named agents only with provenance.)
3. **The correction** — deterministic diff ready when Act=Correct and C8 evidence allows; “tests still pass” **only** if tests actually ran and passed; otherwise typecheck / no-tests packaging.
4. **The approval** — Accept (bot commit on the PR branch) or Dismiss (PR-scoped human responsibility). Partial Accept allowed.
5. **The gate** — Pass / Warn / Block under posture. The words “merge blocked” only when **Enforced**.

**Approval flow.** Accept applies the correction as a **Refract bot** commit on the PR branch; full revalidation follows; the gate re-evaluates. Default gesture is Accept of a non-overlapping ready set; finer-grained partial Accept is available. MCP is optional forward edge — never required.

PR machine: [`PR_PRODUCT_CONTRACT.md`](./PR_PRODUCT_CONTRACT.md).

**What appears:** verdict, problems grouped by Signature, ready Correction when Act=Correct, gate status.  
**What does not appear:** style nits, rule codes, severity charts, line-by-line intent walls, security-as-headline.

**How we avoid becoming another review bot:**

- Group by **Signature**, not by file or rule.
- **Correct** when safe; otherwise Advise/Refuse honestly.
- **One** comment, updated in place.
- Speak of structural risk, never whitespace.
- Default voice **“This change…”** — alliance without false authorship claims.

## Layer 3 — Trust Cockpit (web application)

The web app is not a dashboard. It is the answer to a question.

**Purpose.** Understanding and confidence over time — things a single PR cannot express.

**The main question:** *“Can I trust AI writing my code, and is that trust improving?”*

**The main experience — the Confidence Home:**

- **Human-readable summary** at the top, from outcomes (not vanity counts):
  > *“Your confidence in AI-speed change is growing. This month structural debt was avoided on 38 instances before merge; 3 shipped without correction. Dominant pattern: Fetch-in-Component.”*
- **Confidence** means trust that AI-speed change is landing without accumulating our structural Signature debt — from **Avoided / Shipped / Neutral** outcomes. See [`CONFIDENCE_MODEL.md`](./CONFIDENCE_MODEL.md).
- **Confidence curve** — Avoided vs Shipped dynamics over time (formula `Avoided/(Avoided+Shipped)` is an allowed expression, not the definition). Never “issues found” as headline. No 0–100 gauge in v1.
- **AI signatures** — curated catalog frequencies in *this* repo: *Fetch-in-Component (14 instances)*, not “14 issues”.
- **Needs attention** — PRs that still need human judgment, linking back to GitHub.

**Why this replaces dashboards.** A dashboard answers *“how many?”* Refract answers *“can I trust?”* Cold start: no trend claims until enough complete-analysis merges (N=5).

---

# 4 — UX VISION

Product feeling and interaction intent. Detailed product-thinking principles live in [`DESIGN_PRINCIPLES.md`](./DESIGN_PRINCIPLES.md). Visual tokens and component specs live elsewhere and must serve this vision — never the reverse.

## Personality

A company that builds *the immune system for AI-generated code* must feel **precise, calm, intelligent, premium, and trustworthy**. A healthy immune system is silent; so is our UI. Message order: **confidence → precision → intelligence → simplicity.** Security and speed are consequences, not the pitch.

Balance of technical / professional / human:

- **Structure is technical** — monospace for code and numbers; engineering density where code lives.
- **Finish is professional** — one coherent system, hairlines, deliberate rhythm, generous whitespace.
- **Voice is human** — sentences, not jargon; “the AI did this,” not “error E203.” Humanity lives in copy and narrative; precision lives in layout.

**Avoid:** generic SaaS dashboards, noisy enterprise tools, grids of cards, decorative graphs, overwhelming configuration, fake progress animations, vanity counters.

## Design references (borrow, don’t copy)

- **Linear** — speed, keyboard-first, opinionated, zero chrome. Do not copy: it *is* the workspace; ours is the PR.
- **Vercel** — one view answers one question; state at a glance. Do not copy: deployment-centric IA.
- **Stripe** — editorial quality, typography as hierarchy, trust through clarity. Do not copy: sprawling docs surface.
- **Raycast** — invisible until summoned, instant, craft in details. Do not copy: launcher paradigm.
- **Sentry** — rich, actionable detail; being *pulled* to the app by a reason. Do not copy: metric-heavy project overviews.
- **GitHub** — workflow integration; we augment the PR. Do not rebuild the platform.

Unifying lesson: **the best developer-tool apps are narrow, pulled destinations — not broad, pushed hubs.**

## Interaction intent (summary)

- One content column; hierarchy from typography and space, not from boxes.
- Dense where there is code; editorial where there is narrative.
- Color communicates *state of protection*, never decoration.
- Only meaningful motion: correction entering the PR, confidence curve settling. Zero fake progress.
- Minimal intentional components: summary sentence, confidence curve, signature item, needs-attention line, PR verdict block.

---

# 5 — EXPERIENCE FLOWS

## New user onboarding

**Marketing landing → Create account → GitHub App install → Repository selection → First PR → First value moment.**

1. **Landing / first contact.** One sentence — *“The immune system for AI-generated code”* — and a clear path into the product (sign up / get started).
2. **Account.** Web signup / sign-in via **Supabase email + password**. Not GitHub OAuth. Identity ≠ repo access.
3. **GitHub App install.** User installs [DevRefract on GitHub](https://github.com/apps/devrefract), then picks repositories on Web → state **Installed**. Product routes stay gated until App + ≥1 repo.
4. **First value.** Refract analyzes an open PR (or next push) and posts a verdict inside GitHub — without requiring enforcement yet. Accept / Dismiss stay on the Check.
5. **Enforce (optional single CTA).** Make the Refract check **required** → state **Enforced** / guarded merges. Not a posture quiz; not a settings maze.
6. **First wow.** Ready correction Accept, or honest Healthy ✓ — never a synthetic finding. If analysis fails, calm error — never fake green.

**How we reduce time-to-value.** Demonstrate before we ask. The magic appears in minutes, inside the flow, with no setup.

**What we never ask:** thresholds, which rules to enable, the definition of “production-ready,” team structure, or anything that delays the first detection.

## Developer experience (daily)

- **Before PR:** nothing to do. Protection is passive. (Optional: editor via MCP for those who opt in.)
- **During PR:** one-line verdict; problems attributed to the AI; corrections ready as diffs.
- **After correction:** one click applies the fix as a commit; the gate turns green. The developer never left GitHub.
- **What they feel:** protected, not corrected — language blames the AI; the fix is already done.

## Tech lead experience (weekly)

- **Questions:** Is the team accumulating AI debt? Where? Which agent or pattern is worst? Which PRs need me?
- **What they see:** confidence curve, dominant AI signatures, needs-attention list.
- **Decisions:** adjust gate posture; talk about a recurring Signature; **Dismiss** on a PR as a one-off (not a settings exception catalog).
- **Why it matters:** turns diffuse fear (“are we rotting?”) into a clear reading.

## Engineering manager experience (monthly)

- **Prove AI’s value:** AI sped us up and we kept the codebase healthy — because Refract avoided N% of the debt.
- **Measure confidence:** quarterly curve, exposure by team/repo.
- **Justify investment:** one-sentence narrative and a trend, delivered by email/Slack. Defends the AI-tooling budget by answering “is AI helping or sinking us?”

---

# 6 — APPLICATION STRUCTURE

Four navigable areas, one dominant. Everything else was absorbed, moved to the PR, or removed. There is no “products” menu — there is a question (*can I trust?*) and the material to answer it.

## Confidence *(home)*

- **Purpose:** main cockpit; default view.
- **User:** tech lead (weekly), manager (monthly); developer rarely.
- **Main question:** *“Can I trust AI writing my code, and is that trust improving?”*
- **Components:** human-readable summary; confidence curve (debt avoided vs. shipped); AI signatures; needs-attention list.
- **Must never exist here:** issue-count as the star metric, generic bar charts, dozens of cards, tables without actions.

## Repositories

- **Purpose:** overview of connected repos and entry into each repo’s history.
- **User:** tech lead, manager.
- **Main question:** *“Which repos are under control and which are drifting?”*
- **Components:** minimal list — name · state · trend arrow.
- **Must never exist here:** per-row KPIs, count badges, dead columns.

## Repository History

- **Purpose:** temporal record of one repo.
- **User:** tech lead; occasionally a curious developer.
- **Main question:** *“What has the AI done to this repo over time, and what did we fix?”*
- **Components:** timeline of PRs, corrections applied, dominant signatures.
- **Must never exist here:** live metric widgets, configuration.

## Posture & Installation

- **Purpose:** single configuration surface plus GitHub App management.
- **User:** tech lead / admin.
- **Main question:** *“How strict do I want the guardian, and which repos are protected?”*
- **Components:** posture selector (relaxed → balanced → strict); installed-repo management.
- **Must never exist here:** numeric thresholds, per-category rules, guidelines JSON, exception editors.

## Account

- **Purpose:** billing and team essentials.
- **User:** admin/owner.
- **Main question:** *“Who is on the plan and what am I paying?”*
- **Components:** billing, members, the indispensable minimum.
- **Must never exist here:** anything that belongs to the product experience rather than administration.

**Pages that do not exist:** Security (pillar), Activity (page), Transforms (web inbox as primary product), Govern/Team, Guidelines editor, Alerts, Reports/Export, Help-as-page, standalone MCP/CLI destinations. Responsibilities folded into the verdict, the PR, the cockpit, or removed.

**Canonical vocabulary:** Signature, Instance, Act (Correct/Advise/Refuse), Correction, Evidence, PRVerdict, GateEffect, Posture, InstallState (Installed/Enforced), Outcome (Avoided/Shipped/Neutral), HistoryEvent, Repository. See [`CORE_OBJECTS.md`](./CORE_OBJECTS.md).

Retire user-facing: proposal, transform, hunk, drift, rail, gate mode, Projects (prefer Repositories).

---

# 7 — WHAT WAS REMOVED AND WHY

A permanent record so these decisions are never silently re-litigated.

## Generic dashboard (as the product’s center)

- **Why it existed:** we copied “code analysis = dashboard + metrics.”
- **Why it was wrong:** forces context switching; replicates the commoditized category.
- **Why removing improves Refract:** frees identity; forces value into the PR.

## Security product pillar

- **Why it existed:** attempt to be a platform of six co-equal products.
- **Why it was wrong:** security is a *kind* of AI debt, not a separate product.
- **Why removing improves Refract:** folds into the single verdict; strengthens one sharp thing.

## Activity dashboard

- **Why it existed:** “SaaS has an activity page with KPIs and a feed.”
- **Why it was wrong:** KPI strip answers “how many?”; temporal value belongs to the cockpit.
- **Why removing improves Refract:** useful history feeds the confidence curve; vanity disappears.

## Governance area (roles, policies, team analytics, org activity)

- **Why it existed:** early enterprise bet.
- **Why it was wrong:** targets buyers we have not earned; dilutes developer-first focus.
- **Why removing improves Refract:** win developers first; enterprise returns later, pulled by them.

## Generic detectors (~17 commodity checks)

- **Why they existed:** “more detections = more value.”
- **Why they were wrong:** commodity (ESLint/Biome do them better); dilute differentiation.
- **Why removing improves Refract:** subtraction *increases* differentiation — we become “the ones who understand AI.”

## Complex settings

- **Why they existed:** “flexibility = power.”
- **Why they were wrong:** every knob violates zero-configuration.
- **Why removing improves Refract:** collapses to a single posture decision; opinion becomes a service.

## Manual thresholds (numeric quality-gate score)

- **Why they existed:** mimic SonarQube-style gates.
- **Why they were wrong:** asking a user to pick a number is asking them to do our job.
- **Why removing improves Refract:** posture expresses intent without arbitrary numbers.

## Excessive reports

- **Why they existed:** “enterprise wants exports.”
- **Why they were wrong:** unread reports are surface area, not value.
- **Why removing improves Refract:** a single weekly/monthly summary that *pulls* people to the cockpit.

## Old terminology

- **Why it existed:** accreted renames (issues → fixes → transforms; monitor → insights → activity).
- **Why it was wrong:** invented vocabulary raises cognitive load and signals an unsettled product.
- **Why removing improves Refract:** one clear noun per concept communicates a settled product.

---

# 8 — TRANSFORMATION INTENT

Product intent only. Sequencing, files, tickets, and acceptance criteria live in [`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md). Do not turn this section into a backlog.

## Phase 1 — Foundation and Removal

**Objective.** Erase the old product identity so the new one can exist without contradiction.

- Kill dashboard-as-destination; remove Govern, Security-as-pillar, and Activity-as-nav.
- Collapse settings toward posture; retire old vocabulary from the primary surface.
- Demote commodity detectors from the primary path; keep AI-specific intelligence.
- One visual language on remaining surfaces.

**What not to build:** anything new; no “just one more detector” exceptions.

## Phase 2 — PR-First Experience

**Objective.** Make the GitHub PR the core product: verdict + correction + gate, with install → protected PR onboarding.

- Correction-in-PR becomes default behavior.
- One-line verdict and single summary comment; AI attribution as official voice.
- GitHub App as the single installation entry.
- Time-to-first-value measured in minutes, in-flow.

**What not to build:** line-by-line comment walls; configuration prompts; gate blocks based on guesses; a web inbox of findings as the product.

## Phase 3 — Category Creation (Trust Cockpit)

**Objective.** Build the Confidence Home and the accumulated intelligence competitors cannot copy.

- Confidence curve replaces count metrics.
- AI signatures become category vocabulary.
- Team experiences (weekly/monthly summaries) serve leads and managers.

**What not to build:** generic dashboards; a six-product platform; premature RBAC/SSO/Govern.

---

# 9 — DECISION FRAMEWORK

Every proposed feature, page, flow, or setting must pass these questions. Attach the answers to the proposal.

1. **Does this increase trust in AI-generated code?** If it only increases activity or output, it fails.
2. **Does this reduce friction?** If it adds a step, a decision, or a context switch, justify it against Principles 1 and 3 — or cut it.
3. **Does this belong in the PR or in the cockpit?** If it belongs in neither, it probably should not exist. The PR is for action on a concrete change; the cockpit is for understanding over time.
4. **Does this create unique AI intelligence?** If a generic linter or review bot could do it equally well, it dilutes us (Principle 4).
5. **Would removing this make the product clearer?** If yes, remove it.

**Rule.** A feature that fails these questions does not get built — regardless of how important it feels or how common it is in other SaaS. When two options both pass, choose the one that removes more work from the human and adds less surface to the product.

---

*End of Product Blueprint. Changes require Product (CPO) sign-off. Locked mechanism decisions: [`FOUNDATION_LOCKS.md`](./FOUNDATION_LOCKS.md). Contracts live alongside this file. Execution: `IMPLEMENTATION_PLAN.md`. Design thinking: `DESIGN_PRINCIPLES.md`. Voice: `COPY_GUIDELINES.md`.*
