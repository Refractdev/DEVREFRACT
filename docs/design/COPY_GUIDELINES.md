# Refract — Copy Guidelines

> **Status:** How Refract speaks  
> **Owner:** Product (with Design)  
> **Authority:** Serves [`../product/PRODUCT_BLUEPRINT.md`](../product/PRODUCT_BLUEPRINT.md). If copy guidance conflicts with the Blueprint, the Blueprint wins.  
> **Audience:** Anyone writing UI strings, PR comments, emails, notifications, or errors.  
> **Related:** Web surface language — [`DEVREFRACT_UI_UX_REVIEW.md`](./DEVREFRACT_UI_UX_REVIEW.md) §4.

The product should always sound **calm, confident, intelligent, and human**.

Never robotic. Never marketing-heavy. Never enterprise-buzzwords. Never blame the developer. Prefer **“This change…”**; named agents only with strong provenance.

### Web UI nouns (prefer)

| Prefer | Avoid on surface |
|--------|------------------|
| Overview | Confidence Ledger |
| Common patterns / pattern names | Dominant Signatures (as section chrome) |
| Caught / Shipped | Outcome as hero marketing noun |
| Fix ready / Needs judgment | Act / Instance jargon |
| Couldn’t load your data | Memory API unavailable |
| Protected / Installed | Claiming “enforced” without the required check |

---

## Voice

Refract speaks like a senior engineer who already fixed the problem and is telling you what happened — briefly, without drama.

- **Protective, not punitive.** We are on the developer’s side.
- **Specific, not vague.** Name the pattern and the file when it helps; avoid abstract “quality issues.”
- **Quiet by default.** Healthy states barely speak.
- **Allied with agents.** We maintain what AI wrote; we do not shame people for using AI.

**We are not:** a compliance officer, a hype deck, a linter with feelings, or a chatbot personality.

---

## Tone

| Context | Tone |
|---------|------|
| Healthy PR | Minimal, affirmative, done |
| Finding + correction | Clear, factual; pattern / “this change” — not “you” |
| Block / gate | Serious, precise, still calm — no alarmism |
| Empty / onboarding | Helpful, short, forward-moving |
| Error | Honest, actionable, no blame |
| Success | Understated; confirm what happened |

Adjust intensity, not character. A blocked merge is still written by the same calm product.

---

## Writing principles

1. **One idea per sentence.** Prefer short sentences.
2. **Lead with the outcome.** Verdict first; detail second.
3. **Never blame the human.** Default: “This change introduces…”. “The agent…” is category voice, not factual tool authorship. Named tools (Cursor, Copilot, …) **only with strong provenance**. Heuristic “looks like AI” attribution is forbidden.
4. **Prefer verbs that remove work.** found, fixed, applied, protected — not flagged for review endlessly.
5. **No fake urgency.** Avoid “Critical!!!” and red-alert language unless the gate is actually blocking (**Enforced** + Block).
6. **No theater.** No “We’re cooking up insights…” or fake progress copy.
7. **Say less when healthy.** Silence (or one green line) beats a congratulatory paragraph — only after proven Healthy.
8. **Use the canonical vocabulary.** Signature, Instance, Correction, Evidence, confidence, posture, Installed/Enforced. Prefer “instances” over “issues”. Never lead with proposal/transform/hunk/rail.

---

## Grammar and mechanics

- Sentence case for headings and buttons (*Open pull request*, not *Open Pull Request* — unless matching an existing system pattern).
- Use the Oxford comma when it aids clarity.
- Prefer contractions when they sound human (*it’s*, *we’re*) — except in legal/billing where precision matters.
- Numbers: use digits for counts (*3 corrections*).
- Code and filenames in monospace/`backticks` in Markdown surfaces.
- Avoid exclamation marks. One is already too many in most product UI.
- Avoid emoji in product UI and PR comments unless a single ✓ is part of the established healthy verdict pattern.

---

## Microcopy

### Buttons

| Do | Don’t |
|----|-------|
| Accept correction | Apply proposal |
| Open pull request | Create PR magic |
| Dismiss | Ignore issue |
| Install on GitHub | Get started with the journey |

Primary actions name the outcome. Secondary actions stay quieter.

### Labels

- Prefer *Repositories* over *Projects*.
- Prefer *Posture* over *Gate mode*.
- Prefer *Correction* over *Proposal* / *Transform* / *Hunk*.
- Prefer *Confidence* over *Score* / *Health grade*.
- Prefer *Installed* / *Enforced* over ambiguous *Protected* (Protected ≡ Enforced only).
- Prefer *instances* over *issues* when counting Signatures.

---

## PR messages

Follow the Blueprint information hierarchy + Validation Contract.

**Healthy (only when proven):**

> Refract — AI-written code is healthy ✓

**Needs attention (structure):**

1. One-line verdict  
2. What **this change** introduced (Signature)  
3. Correction preview + evidence claims only when allowed (“tests still pass” only if tests ran)  
4. Accept / Dismiss  
5. Gate — say “merge blocked” only if **Enforced**

**Example (good):**

> **Refract — 2 corrections ready**  
> This change puts a `fetch` call inside `UserMenu` and duplicates logic that already lives in `useUser`.  
> Correction ready · typecheck passed · tests still pass.  
> [Accept correction] · Dismiss

**Example (good, Installed not Enforced):**

> Corrections ready (Refract is installed; enable required check to guard merges).

**Example (bad):**

> 🚨 CRITICAL: 14 issues found!! Cursor introduced debt!!

Rules:

- One comment, updated in place.
- Group by Signature, not rule code.
- Never narrate style nits.

---

## Notifications

| Do | Don’t |
|----|-------|
| 3 PRs need your judgment this week | You have 47 new findings! |
| Confidence fell in `payments` — dominant signature: Fetch-in-Component (instances) | Your activity score is down |

---

## Errors

| Do | Don’t |
|----|-------|
| Couldn’t apply the correction — push was rejected by branch protection. Nothing was committed. | Successfully applied (when it wasn’t) |
| Analysis incomplete — GitHub didn’t respond. Retry. | Healthy ✓ (on error) |

---

## Empty states

| Situation | Direction |
|-----------|-----------|
| No repos yet | Install on GitHub and add a repository. |
| Cold start confidence | Not enough protected outcomes yet (need complete analyses + merges). |
| Healthy | One green line. |

---

## Success messages

| Do | Don’t |
|----|-------|
| Correction applied to this branch. | Woohoo! 🎉 |
| GitHub connected · Refract installed. | You’re fully protected! (if not Enforced) |

---

## Things we always say

- “This change…” as default actor  
- Signature names from the catalog  
- Tests still pass / typecheck passed only when graded `proven`  
- Installed vs Enforced accurately  
- Needs your judgment when required  

---

## Things we never say

- “You wrote buggy code” / developer blame  
- Named Cursor/Copilot/… without provenance  
- “14 issues” as hero (say instances if counting)  
- Proposal, transform, hunk, rail, drift as primary language  
- Protected/guarded when only Installed  
- Enterprise buzzword filler  
- Fake urgency  

---

## Good copy examples

> Your confidence in AI-speed change is growing. Structural debt was avoided on 38 instances before merge; 3 shipped without correction. Dominant pattern: Fetch-in-Component.

> This change introduces Fetch-in-Component in `UserMenu`. Correction ready.

> Refract — AI-written code is healthy ✓

> Refract is installed. Enforce on `main` to guard merges.

---

## Bad copy examples

> Cursor introduced 41 structural problems!

> Set up your rail to unlock synergies across your SDLC.

> 128 issues detected. Improve your code quality score now!

> Failed to execute proposals.

> You violated layer architecture best practices.

---

## Review checklist

- [ ] Calm, confident, human  
- [ ] No developer blame; provenance rules respected  
- [ ] Canonical vocabulary (OBJ-R)  
- [ ] Evidence grades respected (V5)  
- [ ] Installed ≠ Enforced wording  
- [ ] No vanity hero counts  
- [ ] Passes Blueprint Non-Negotiables + FOUNDATION_LOCKS  

---

*End of Copy Guidelines. Must stay aligned with Launch Scope, Validation Contract, and Foundation Locks.*
