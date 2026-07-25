# Refract — Product Experience Strategy & UX Vision

**Audience:** Product, Design, Engineering — pre-redesign  
**Status:** Direction-setting (not UI, not tickets)  
**Evidence base:** Current UI/UX audits (Transforms-centered inbox, monitoring leftovers, trust friction) + locked product constitution (PR-native immune system, Signature/Instance/Correction/Evidence/Outcome)

**Authority:** Subordinate to [`PRODUCT_BLUEPRINT.md`](./PRODUCT_BLUEPRINT.md) and [`FOUNDATION_LOCKS.md`](./FOUNDATION_LOCKS.md). Defines *what Refract should become as a world-class developer experience* before IA/surface definition. Downstream: [`PRODUCT_EXPERIENCE_DEFINITION.md`](./PRODUCT_EXPERIENCE_DEFINITION.md).

**Official vocabulary:** Signature · Instance · Correction · Evidence · Outcome · Verdict · Gate · Confidence.

---

## 1. First principles

A senior engineer does not open Refract to “manage findings.” They open it because **AI is writing code faster than review can absorb structural debt**, and they need a system that catches repeatable failure modes **before merge** — without becoming another opinionated linter dashboard.

**Problem they believe it solves:**  
“AI-speed change introduces plausible structural debt. Refract makes that debt visible as named patterns, correctable when safe, and gated honestly at the PR.”

**Why they return:**  
Not for a score. Because Refract **remembers outcomes** — debt avoided vs shipped — and because the PR surface keeps paying rent every time they push.

**Why they trust it with code:**  
Because the unit of trust is **inspectable diff + graded evidence**, not a percentage. Because Correct is rare and earned. Because the product admits what it does not know.

**Why they recommend it:**  
“Install it, open a PR, Accept a real fix, merge with a gate that means something.” Colleague-to-colleague, not “check out our transforms inbox.”

### Emotional transformation

| From | To | How the experience creates it |
|------|-----|-------------------------------|
| Uncertainty | Confidence | Named Signatures + Outcomes over time — not gauges |
| Manual investigation | Intelligent assistance | Curated detection → ready Correction when C8 holds; otherwise Advise |
| Technical debt accumulation | Continuous improvement | Avoided vs Shipped as the story of the repo |
| AI skepticism | AI trust | Blame the AI pattern, prove the fix, never fake “tests pass” |

**Mechanism:** Trust is sequential — **see pattern → inspect evidence → Accept on the PR → revalidate → remember Outcome**. Skip a step and the product becomes either theater or a findings graveyard.

---

## 2. Product identity

### Thesis (one sentence)

**Refract is the immune system for AI-generated code — and the repository integrity engine that makes AI-speed change safe to ship.**

Not a linter. Not SonarQube. Not an aggressive auto-refactor bot.  
**Is** repo integrity under a trust model — without becoming score spam or a findings graveyard.

### Category it belongs to

**Trustworthy repository improvement** with a **PR-native production gate** and deterministic Correct / Plan approval for React/TypeScript on GitHub.

### Categories it must avoid

| Avoid | Why |
|-------|-----|
| Findings inbox / issue tracker | Trains triage habit over trust |
| Health / drift / score dashboard | False confidence; contradicts Outcomes-as-Confidence |
| Generative “AI teammate that writes fixes” | Breaks trust model; deterministic Correct only |
| ChatOps code assistant | Conversation is not the workflow |
| Enterprise governance suite | Dilutes the wedge |
| Generic linter UI | Generics demoted; Signatures are the vocabulary |
| Sonar-style issue floods | Coverage theater ≠ trustworthy improvement |

### What makes it unique

1. **Signature catalog as product language** (not detector names).  
2. **Act discipline** — Correct only when Evidence/C8 allows; descend, never inflate.  
3. **Primary Accept on the PR**, with bot commit + full revalidate.  
4. **Confidence = Outcomes** (Avoided / Shipped / Neutral), cold-started honestly.  
5. **Installed ≠ Enforced** — honesty about what “protected” means.

### What adjacent products misunderstand

- **Review bots** optimize for comment volume and vibe checks; Refract optimizes for **named structural debt and shippable Correct**.  
- **AI IDE agents** optimize for authoring; Refract optimizes for **immune response at merge**.  
- **Quality dashboards** optimize for charts; Refract optimizes for **decision under uncertainty at the PR**.  
- **Auto-refactor tools** optimize for throughput; Refract optimizes for **trust under blast-radius laws**.

**Decision:** The web app is a **Trust Cockpit** — Confidence, Plans, Understanding memory — not a second review inbox. The PR remains the **production Accept gate**. Findings Accept stays GitHub-native.

---

## 3. Inspiration — principles extracted, not skins

| Reference | Principle Refract adopts | Refract equivalent of maturity |
|-----------|--------------------------|--------------------------------|
| **Linear** | Opinionated workflow; keyboard for speed; ruthless hierarchy | One primary verb path: see Instance → Accept/Dismiss → merge. No competing pillars. |
| **Supabase** | Calm infra; show the mechanism; docs-grade clarity | Evidence grades and Enforced/Installed stated plainly; no mystical AI |
| **Vercel** | Complex ops feel inevitable and legible | Deploy-like clarity for gate states: pending / healthy / corrections ready / error — never score soup |
| **GitHub** | Review culture; evidence in the diff | Accept lives where review already happens; bot commit is a first-class citizen of that culture |
| **Raycast** | Command speed for experts | Power users act without hunting; defaults remain silent for healthy PRs |
| **Apple** | Restraint; remove | If a surface doesn’t move Confidence or a merge decision, it doesn’t ship |

**Maturity test:** A healthy PR is almost silent. A risky PR is **precise**, not loud.

---

## 4. Design philosophy — chosen, not balanced into mush

| Axis | Choice | Trade-off accepted |
|------|--------|-------------------|
| Energy | **Calm** | Less “AI magic”; more surgical seriousness |
| AI visibility | **Invisible intelligence, visible evidence** | Less personality chrome; more inspectability |
| Relationship | **Guardian of the merge**, not a teammate chat | Won’t feel “fun”; will feel reliable |
| Mode | **Collaboration on Accept**; automation on detect/propose | No fully autonomous merge in v1 |
| Density | **Dense where code is; spacious where judgment is** | Diffs can be tight; verdict language must breathe |
| Tone | **Technical-first, approachable in hierarchy** | Juniors learn via Signature names + short why; seniors via Evidence |

**Feel in one line:** Refract should feel like a **precise instrument that stays quiet until the merge is at risk.**

---

## 5. Trust model

### How Refract earns trust

1. **Named failure modes** (Signatures) that match lived AI-code pain.  
2. **Diff as the contract** — Accept means this change, not a black-box rewrite.  
3. **Evidence grades** (`proven` / `qualified` / `unknown` / `contradicted`) on claims.  
4. **C8 packaging** — Correct is scarce; Advise is honest.  
5. **Revalidate after Accept** — gate updates from reality, not optimism.  
6. **Outcomes memory** — “we avoided this class N times” beats any gauge.  
7. **G7 honesty** — never say “merge blocked” unless Enforced.

### How Refract communicates uncertainty

- Prefer **unknown / needs judgment / Advise** over soft greens.  
- Incomplete analysis → **error / needs_judgment**, never Healthy.  
- Skipped tests → **unknown**, never “tests still pass.”

### What AI explains

- **What Signature** matched (product name).  
- **Why it matters** in one short structural sentence.  
- **What the Correction does** (maintain, don’t author).  
- **What Evidence supports** (and what is missing).

### What creates real confidence

Inspectable diff · Signature identity · Act clarity · Evidence · post-Accept revalidate · Outcome history.

### What creates false confidence (reject from the experience)

| Pattern | Decision |
|---------|----------|
| Proposal **% confidence** | **Out** as user-facing Confidence |
| Health **score / threshold gate** | **Out** as product truth |
| Issue-count dashboards as headline | **Out** |
| “Applying changes” theater for mere approve | **Out** |
| Absolute safety FAQ claims | **Out** unless operationally true |
| Risk numbers without definition | **Out** or demote to internal |

**Approval flows:** Human Accept/Dismiss on the PR is sacred. Dashboard Accept may exist as power-user mirror during strangler — it must not remain the **definition** of Refract.

**Automated actions:** Detect and propose may be automatic. **Correct landing on the branch** requires Accept (or explicitly scoped auto-approve later — not the v1 identity).

---

## 6. Ideal mental model

**When Refract finds something, the user thinks:**  
“There’s an instance of *Fetch-in-Component* on this PR — a known AI structural failure.”

**When Refract recommends a change, the user thinks:**  
“Here’s a deterministic correction I can inspect; Evidence says it’s ready — or it’s advisory only.”

**When the user approves a change, the user understands that:**  
“Refract will commit this correction to the PR branch and re-check the gate.”

**When Refract executes something, the user knows that:**  
(Internal “execute” dies in user language.) They know: **“The accepted correction is being applied and verified.”**

**When Refract delivers something, success means:**  
“The PR reflects the correction, the verdict updated, and — on merge — an Outcome is recorded.”

**Vocabulary users own:** Signature, Instance, Correction, Accept/Dismiss, Verdict, Gate, Outcome, Confidence (trend of Outcomes).  
**Vocabulary users should not need:** Proposal, Transform, Hunk (as product noun), Health Score, Issue (as product noun), Execute-as-stage.

---

## 7. AI personality

**Primary relationship: Guardian of the merge.**

Secondary flavor: **strict code reviewer** for structural AI debt — never a pair-programmer that authors new design.

| Dimension | Decision |
|-----------|----------|
| How much AI speaks | **Minimal.** Healthy PR ≈ one calm line. Unhealthy PR ≈ hierarchy: verdict → Signature → Correction → action. |
| How much AI explains | **Enough to decide Accept/Dismiss** — not essays. |
| When AI asks permission | **Always before code lands** (Accept). Dismiss is human too. |
| When AI acts automatically | Detection, classification, packaging Correct when C8 met, commenting/checking, bot commit **after** Accept, revalidate. |
| Limitations | Explicit Advise/Refuse; never elevate Act silently; security advisory-only in v1 (never Block for Confidence). |

**Personality anti-pattern:** Chatty anthropomorphic agent. Refract is a **system with judgment points**, not a character.

---

## 8. Experience principles (~18)

1. **The PR is the product.** If value requires leaving GitHub for the default path, the experience has failed.  
2. **Evidence beats confidence.** Developers trust inspection, not AI self-scores.  
3. **Silence is a feature.** Healthy means quiet; noise is a bug.  
4. **Signatures are the language.** Detectors are implementation; users never live in detector-names.  
5. **Correct is scarce.** Over-correcting destroys trust faster than under-correcting.  
6. **Descend, never inflate.** Runtime may weaken Act; only product may strengthen it.  
7. **Blame the pattern, not the person.** AI-attribution voice; no developer shaming.  
8. **One verdict hierarchy.** Verdict → attribution → Correction → Accept → Gate — always that order.  
9. **Installed ≠ Enforced.** Copy and emotion must match GitHub reality.  
10. **Fail closed on claims.** Unknown and error never cosplay as Healthy.  
11. **Outcomes define Confidence.** No Confidence Home before Outcome data.  
12. **Diff is the unit of consent.** Accept is consent to a specific change.  
13. **Revalidate is part of Accept.** Landing a commit without refreshing the gate is incomplete.  
14. **Web app builds trust over time.** It does not compete with the PR as the action surface.  
15. **Configuration is failure.** First value needs no detector theater.  
16. **Density follows the artifact.** Code is dense; judgment chrome is calm.  
17. **Power without jargon.** Keyboard and speed yes; internal pipeline stage names no.  
18. **Every metric must answer a merge or trust question.** Vanity counts are product debt.  
19. **Strangler honesty.** Legacy Proposal/Issue may exist internally; they must not define user belief.  
20. **Restraint over roadmap chrome.** Unbuilt pillars (Activity, Govern, Security UI) must not haunt copy.

---

## 9. Attention hierarchy

### Always visible (when relevant)

- **PRVerdict** (or honest pending/error)  
- Whether **Corrections are ready** vs advisory-only  
- **GateEffect** meaning under current Posture + InstallState  
- The **diff** when deciding Accept  

### Appear when needed

- Signature detail and short why  
- Evidence breakdown  
- Dismiss / Override (Strict+error)  
- Posture / Enforce CTA  
- Outcome/Confidence narrative (after cold start)  

### Hidden by default

- Detector internals  
- Generic lint findings  
- Raw pipeline stages (propose/execute as user nouns)  
- Historical scorecharts  
- MCP/API (power, not main plot)  

### Valuable but distracting (quarantine)

- Open-issue counts as primary ranking  
- Health deltas  
- Multi-filter proposal taxonomies  
- Batch “Accept All” ceremony  
- Dual Scan/Rescan chrome  

**Attention law:** At any moment the user should know **(1) am I safe to merge, (2) if not, what Signature, (3) what do I Accept or Dismiss.** Everything else is secondary.

---

## 10. Ideal journey (narrative — no screens)

A developer hears Refract is the thing that catches AI structural debt at merge. They install it on GitHub, attach a repo, and open or sync a PR. Within the flow they already live in, Refract speaks once: either calm health, or a precise verdict naming a Signature they recognize from AI-speed work. If a Correction is ready, they read a short why, inspect the diff, and Accept. The correction lands as a revertible bot commit; the gate re-evaluates; they merge with a clear conscience. Over weeks, they stop asking “how many issues?” and start noticing that **debt avoided is climbing** — Confidence as memory, not a dial. When they open the web app, it feels like a **first-class product** (Linear/Vercel craft) — the immune system’s long-term chart and account home — not an unsorted inbox and not optional chrome. They recommend Refract because a teammate can Accept on the PR **and** understand Web memory without vanity dashboards.

**Feeling arc:** relief that someone is watching structural AI failure modes → respect for restraint when Refract Advises instead of faking a fix → habit of deciding on the PR → quiet pride in Outcomes.

---

## 11. Anti-vision — what Refract must never become

| Anti-experience | Why it kills Refract |
|-----------------|----------------------|
| Dashboard of meaningless metrics / health scores | Recreates today’s audit failure mode; Confidence fraud |
| Chatbot that replaces review | Wrong object of attention; unverifiable consent |
| Fake certainty (% , “all green” on skip) | One lie ends adoption |
| Noisy automation / comment spam | Uninstall reflex |
| Enterprise settings maze / exception catalogs | Delays the wedge; invites politics over engineering |
| Hiding Accept behind AI autonomy | Trust death |
| Restoring Security/Govern/Activity as peer pillars | Dilutes identity into “platform” mush |
| Generative Correct as default | Blast-radius + authorship violations |
| Web inbox as forever home | Fights GitHub-native gravity and constitution |
| Configuration-as-product | Punishes the exact users drowning in AI output |

---

## 12. Strategic decisions (locked for design)

1. **Identity:** Merge-time immune system — not Transforms product.  
2. **Primary surface:** GitHub PR.  
3. **Secondary surface:** Trust Cockpit (Outcomes/Confidence), after data exists.  
4. **Trust primitive:** Evidence + diff, never confidence %.  
5. **AI role:** Guardian, not teammate chat.  
6. **Emotional promise:** From AI skepticism to earned AI trust via Outcomes.  
7. **Maturity aesthetic:** Calm, precise, silent when healthy — Linear discipline + Vercel state clarity + GitHub review culture.  
8. **Kill list for experience:** Score-as-truth, monitoring vanity, proposal-% , apply-theater, multi-pillar IA, false “protected.”

### Trade-off we explicitly accept

**Fewer “wow” moments and fewer ready fixes** in exchange for **trust that compounds**. A product that over-corrects will look busier in demos and die in production. Refract chooses the opposite.

---

## 13. How a future designer should use this

Before any screen:

1. Does this reinforce **PR-as-product** or pull gravity back to an inbox?  
2. Does it increase **inspectable trust** or **false confidence**?  
3. Does it use **Signature / Verdict / Outcome** language or legacy pipeline nouns?  
4. Would a healthy repo stay **quiet**?  
5. Does it survive the **anti-vision** list?

If unclear, re-read the thesis: **Refract is the merge-time immune system for AI-generated code.**

That is what Refract should become. Everything else is scaffolding, strangler, or noise.

---

## Related documents

- [`PRODUCT_EXPERIENCE_DEFINITION.md`](./PRODUCT_EXPERIENCE_DEFINITION.md) — IA, navigation, surfaces, interactions, components, visual language  
- [`PRODUCT_BLUEPRINT.md`](./PRODUCT_BLUEPRINT.md)  
- [`DESIGN_PRINCIPLES.md`](./DESIGN_PRINCIPLES.md)  
- [`CORE_OBJECTS.md`](./CORE_OBJECTS.md)  
- [`CONFIDENCE_MODEL.md`](./CONFIDENCE_MODEL.md) · [`PR_PRODUCT_CONTRACT.md`](./PR_PRODUCT_CONTRACT.md) · [`GATE_POSTURE.md`](./GATE_POSTURE.md)
