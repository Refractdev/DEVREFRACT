# DevRefract — Design System

> **Status:** Official visual & UX contract for DevRefract V2  
> **Audience:** Product, Design, Engineering  
> **Authority:** Subordinate to product constitution and architecture docs. Wins for **visual language and interface feel**. Does not redefine product law (Signatures, Verdict, Confidence).  
> **Scope:** Identity, principles, tokens intent, component philosophy, PR experience design.  
> **Related Web IA:** [`DEVREFRACT_UI_UX_REVIEW.md`](./DEVREFRACT_UI_UX_REVIEW.md) (matches `apps/web`).  
> **Not:** React components, CSS files, pages, Figma frames, or implementation tickets.

**Philosophy:** Simple outside, deep inside.  
**Guiding question:** *Does this make AI-generated code safer to ship?*  
If a visual choice does not increase clarity, trust, or speed of merge decisions, it does not ship.

---

## 0. Nature of this document

This is a **product decision**, not a moodboard.

Anyone designing or reviewing DevRefract UI must obey this contract. Inspiration from Linear, Vercel, and Supabase is allowed as **craft reference** — never as a skin to copy.

**Desired feel:** Developer infrastructure product — precise, trustworthy, quiet, technical, premium.

**Forbidden feel:** Generic SaaS dashboard · AI-app template · “made by prompt” · analytics clone.

---

# 1. Design Philosophy

## 1.1 Core statement

> **Simple outside, deep inside.**

The interface shows only what a developer needs to decide or understand. Depth lives in the Engine and in Evidence — not in chrome.

## 1.2 What the UI must transmit

| Quality | Meaning in UI |
|---------|----------------|
| **Trust** | Claims match Evidence; no decorative certainty |
| **Precision** | Exact Signatures, paths, states — not vague “issues” |
| **Calm** | Healthy is quiet; attention is scarce |
| **Engineering** | Feels like a tool used every day, not a landing page |
| **Quality** | Restraint, alignment, typography — craft over spectacle |

DevRefract **does not shout**. It earns authority by being correct and quiet.

## 1.3 Less / more

| Less | More |
|------|------|
| Cards | Hierarchy |
| Charts | Space |
| Metrics for their own sake | Typography |
| Loud colour | Relevant information |
| Feature chrome | Decision clarity |

## 1.4 One-page / one-question law

Every screen answers **one** human question. If it answers two, split or cut.

Examples:

- Overview → *Can I trust AI-speed change here — and what needs me?*  
- Repositories → *Which repos are connected / need attention?*  
- Pull requests → *What has DevRefract reviewed?*  
- Insights → *How is trust trending?*  
- Settings / repository protection → *How is GitHub connected, and is the check required?*  
- PR summary (GitHub) → *Am I safe to merge — and what do I Accept or Dismiss?*  

---

# 2. Visual Identity

## 2.1 Direction

**Dark-first.** Light mode may exist later as a secondary theme with the **same hierarchy** — never a different product personality.

References for craft (not cloning):

- **Linear** — density discipline, keyboard culture, ruthless hierarchy  
- **Vercel** — state legibility, minimal chrome, sentence-level clarity  
- **Supabase** — developer aesthetic, calm infra, mechanism when trust matters  
- **Cursor Dashboard** — Inter, fill elevation, nav/menu rhythm (not billing/vanity KPIs)  

## 2.2 Colour system

### Intent

Colour **means state**, never decoration.

### Base direction

- Near-absolute black canvas  
- Deep grey surfaces  
- Soft white / off-white text  
- Hairline borders at low opacity  

### Avoid

- Generic SaaS blue as brand identity  
- AI purple / indigo glow aesthetics  
- Rainbow gradients  
- Random accent colours per page  

### Semantic roles

| Role | Use |
|------|-----|
| **Neutral** | Backgrounds, surfaces, text, borders — the default world |
| **Success** | Proven Healthy, Avoided outcomes, proven claims — **sparingly** |
| **Warning** | Needs judgment, Warn gate, pending work that needs eyes |
| **Danger** | Real Error, Enforced Block, contradicted evidence — **only when true** |

Never colour something “important” just to make the UI feel alive.

### Official colour tokens (names — values chosen at implementation)

| Token | Role |
|-------|------|
| `background` | App canvas (near-black) |
| `surface` | Elevated panels only when needed (prefer borders over cards) |
| `border` | Hairlines; subtle by default |
| `text.primary` | Primary readable text |
| `text.secondary` | Supporting meta |
| `text.muted` | Tertiary / timestamps / inactive |
| `accent` | Focus, links, primary actions — **restrained**, not a glow theme |
| `success` | Positive terminal states |
| `warning` | Attention without false emergency |
| `danger` | Blocking / failed / contradicted |

**Implementation rule:** Tokens are CSS variables (or equivalent). Raw hex does not scatter through product UI. Exact hex values are an implementation detail subordinate to this meaning map.

### Accent policy

Accent appears on:

- Primary action (Accept when Correct-ready)  
- Active nav  
- Focus rings  
- Text links  

Accent does **not** paint entire pages, hero blobs, or “AI magic” gradients.

---

# 3. Typography

## 3.1 Character

Technical · modern · extremely readable. Closer to Linear/Vercel/Cursor dashboard craft than to marketing sites.

## 3.2 Font direction

| Role | Direction |
|------|-----------|
| **UI sans** | **Inter** — neutral product UI (Cursor dashboard craft). Not a “display” or futuristic face. |
| **Mono** | **JetBrains Mono** — paths, SHAs, Signature IDs, counts, kbd |

### Avoid

- Futuristic / sci-fi fonts  
- Marketing display type inside the app  
- Excess bold weight competing with content  
- Mixed decorative type families  

## 3.3 Hierarchy

| Level | Use | Weight guidance |
|-------|-----|-----------------|
| **Verdict / lead sentence** | Apex of PR and Overview | Medium — the hero is the **sentence**, not a giant title |
| **Section labels** | Quiet grouping | Regular / medium, muted |
| **Body** | Explanations, Signature why | Regular |
| **Meta** | Times, SHAs, counts of instances | Smaller, muted, mono where technical |
| **Signature names** | Product titles (`Fetch-in-Component`) | Medium; Title Case product names |

**Sentence case** for UI chrome and buttons.  
No exclamation-mark culture.  
No emoji as typography.

## 3.4 Density of type

- Narrative surfaces (Overview): editorial measure, breathing room  
- Lists / History: medium density  
- Diffs / paths: dense allowed  

---

# 4. Layout Principles

## 4.1 Structure

- Few elements  
- Generous space  
- Perfect alignment  
- Professional density where information is dense (diffs, history rows)  

## 4.2 Cards & chrome

**Default: no cards.**

Cards (or bordered action blocks) only when they **bound a decision** (Accept block, Require check). If removing a border/shadow/background does not hurt understanding, remove it.

No card grids as “dashboard identity.”

## 4.3 Navigation philosophy

Web App is **first-class product UI** (trust memory + entry + settings), not a metrics cockpit and not optional chrome. Paired with GitHub App action UI — see ecosystem law in [`../experience/WEB_APP_SCREEN_INVENTORY.md`](../experience/WEB_APP_SCREEN_INVENTORY.md). Live Web IA: [`DEVREFRACT_UI_UX_REVIEW.md`](./DEVREFRACT_UI_UX_REVIEW.md).

Craft bar: **Linear / Vercel / Supabase** (reference, not clone). Shell pages do not satisfy this contract.

### Primary destinations (sidebar)

| Surface | One question |
|---------|----------------|
| **Overview** | Can I trust AI-speed change — and what needs me now? |
| **Repositories** | Which repos are connected / need attention? |
| **Pull requests** | What has DevRefract reviewed? (read-only → GitHub) |
| **Insights** | How is trust trending? Which patterns recur? |
| **Settings** | Identity, GitHub, access, preferences, billing |

Repository history and merge protection live **on the repository page** (scroll sections), not as peer sidebar pillars.

### Entry destinations

| Surface | One question |
|---------|----------------|
| **Login** | Who am I entering as? (email/password — not GitHub OAuth) |
| **Install / bind** | How do I attach GitHub repos? |
| **Empty / error / loading** | What is true right now, and what next? |

### Nav rules

- Primary sidebar: **Overview · Repositories · Pull requests · Insights · Settings**  
- ⌘K is an **accelerator**, never the only map  
- No multi-pillar Security / Govern / Activity / Transforms nav  
- No “usage dashboard” co-equal with Overview  
- Auth and Install are **product screens**, not “whatever GitHub returns”  
- GitHub Check + comment are **designed UI**, same craft bar as Web

## 4.4 Layout anti-patterns

- Full dashboards packed with widgets  
- Multiple purposeless cards  
- Wide KPI strips  
- Nested panels that restate the same status  

---

# 5. Component Philosophy

## 5.1 Product components, not generic kits

Do **not** build a giant generic component library as identity.

Primitives (Button, Input, Dialog, Skeleton) may exist underneath. **Product meaning** is expressed with DevRefract concepts:

| Prefer | Avoid as product identity |
|--------|---------------------------|
| **Verdict** | GenericCard |
| **Signature** | StatsCard |
| **Instance** (internal; UI may say Signature + path) | AIWidget |
| **Correction** | DashboardPanel |
| **Evidence** | MetricTile |
| **Outcome** | HealthScoreBadge |
| **Gate line** | SeverityRainbow |
| **InstallState** (Installed / Enforced) | “Protected” fake badge |

The UI must **speak the product language**.

## 5.2 Composition rules

1. **Verdict-first** on every attention surface.  
2. **Progressive disclosure** — Evidence rollup → expand; Diff on intent.  
3. **Healthy = almost no components** — one line, quiet Pass.  
4. **Accept is primary only when Correct-ready.**  
5. Primitives compose product components; product components do not dissolve into generic cards.

## 5.3 shadcn / third-party primitives

Allowed as **primitive substrate** only. They must not dictate information architecture or visual personality (no default “SaaS template” look leaking into identity).

---

# 6. GitHub Experience Design

## 6.1 Law

The **pull request is the primary surface**. Web never steals default Accept.

## 6.2 What the developer must understand in ≤5 seconds

1. **What happened?** (Verdict)  
2. **Why?** (Signature — structural, named)  
3. **Can I Accept?** (Correction ready + Evidence)  
4. **What’s the risk / gate?** (Gate line; Enforced-aware)

## 6.3 Comment design

| Do | Don’t |
|----|-------|
| One comment, updated in place | Comment spam |
| Fixed hierarchy: Verdict → Signature → Correction → Evidence → Actions → Gate | Walls of text |
| Short structural sentences | 30 undifferentiated warnings |
| Inspectable Evidence grades | Confidence % badges |
| Calm Healthy one-liner | Celebration spam / “0 issues!” |

## 6.4 Check design

- Machine-readable twin of Verdict  
- Description = Verdict language, never score  
- Pending is honest (“Analyzing…”)  
- Failure never looks like success  

## 6.5 Voice in the PR

Aligned with copy guidelines: default **“This change…”**; no developer blame; named tools only with provenance; “merge blocked” only when Enforced.

---

# 7. Interaction Principles

## 7.1 Character

Inspired by Linear’s interaction culture:

- **Keyboard-friendly** where lists exist (j/k, Accept/Dismiss where Correct-ready)  
- **Fast** — no fake progress theater  
- **Predictable** — same patterns everywhere  
- **Minimal animation**  

Interactions should feel: **instant · precise · professional**.

## 7.2 Motion budget

Only meaningful motions:

1. Verdict update after revalidate  
2. Accept → pending → resolved  
3. Outcomes curve settling on Overview (subtle)  

### Banned motion

- Scan theater / “AI thinking” loops  
- Bounce, spring gimmicks  
- Fake apply progress for mere approve  
- Continuous pulsing badges  

## 7.3 Feedback

- Loading: skeleton or single pending line  
- Success: understated confirmation  
- Error: honest cause + retry — never soft green  
- High-stakes (Accept, Require check, Danger): intentional, reversible where possible  

---

# 8. States

States are **product language first**. Colour supports; it does not replace meaning.

Each state requires: **iconography + text + context**.

| State | Text (canonical) | Visual intent | Context required |
|-------|------------------|---------------|------------------|
| **Pending** | Analyzing… | Neutral / quiet activity — not success green | Analysis or revalidation in flight |
| **Healthy** | Healthy | Success sparingly; mostly silence | Proven Healthy only — one line |
| **Corrections Ready** | Corrections ready | Accent on Accept; warning if gate attention | Ready Correction + Evidence |
| **Needs Judgment** | Needs judgment | Warning | Advise / uncertainty — no Accept on Advise |
| **Blocked** | Corrections ready or merge-blocked language | Danger only when **Enforced** Block | Posture + Enforced honesty |
| **Error** | Error | Danger | Infra/incomplete — never Healthy |

### State laws

1. Colour alone is insufficient — always readable text.  
2. `Blocked` user copy respects Installed ≠ Enforced.  
3. Advisories do not break the Healthy one-liner by default.  
4. Unknown Evidence never paints as Success.  

---

# 9. Icons

## 9.1 Style

- Minimal line icons  
- Single system, consistent stroke  
- Meaning over decoration  

## 9.2 Use

- State markers (paired with text)  
- Nav affordances  
- Utility actions  

### Avoid

- Emoji as primary UI language  
- Generic illustrations / empty-state mascots as personality  
- Icon piles that restate badges and labels  
- Duotone “AI sparkle” motifs as brand  

Act chips are **text**: Correct / Advisory / Refuse — not traffic-light toys without labels.

---

# 10. What DevRefract should feel like

When a developer opens DevRefract — on GitHub or in the Web App — they should feel:

> **“This system understands code.”**  
> **“It is not trying to impress me.”**  
> **“It shows only what matters.”**  
> **“I can trust it.”**

On a healthy PR they should feel **protected silence** — not abandonment, not a report.

On a risky PR they should feel **surgical precision** — a named Signature, inspectable Evidence, a clear Accept or an honest Advise.

Over time in Overview they should feel **memory**, not anxiety metrics: debt Avoided vs Shipped, dominant Signatures, needs attention — calm and earned.

---

# 11. Explicitly avoid

The following are **contract violations** if they appear as product identity:

1. PowerBI-style dashboards  
2. Rainbow gradients  
3. AI purple aesthetics / glow meshes  
4. Excessive glassmorphism  
5. Huge hero cards inside the app  
6. Fake metrics / vanity KPIs / score gauges as Confidence  
7. Generic SaaS templates — **multi-pillar** sidebars (Security / Govern / Activity / Transforms as peers). A small product sidebar (Overview · Repositories · Pull requests · Insights · Settings) is **allowed and shipped**.  
8. Noisy animations and progress theater  
9. Unnecessary charts (charts only if they drive a decision — Caught/Shipped Confidence line is the allowed trust chart)  
10. Findings inbox as home  
11. Emoji-primary actions  
12. “Protected” language when only Installed  
13. Multi-pillar IA (Security / Govern / Activity as peers)  
14. Marketing display typography overpowering lead sentences / Verdict language  

---

# 12. Design QA gate (before any UI ships)

A screen or PR surface ships only if:

1. It answers **one question**.  
2. It uses **clear product language** on the surface (patterns, Caught/Shipped, Fix ready — not GenericCard / “memory API” jargon). Engine nouns may stay in types and docs.  
3. Healthy paths stay **quiet**.  
4. Colour encodes **state**, not decoration.  
5. Default Accept remains on **GitHub**.  
6. No item from §11 appears as identity.  
7. It would still feel like **developer infrastructure** with brand chrome removed.  

---

# 13. Relationship to other docs

| Document | Role vs this file |
|----------|-------------------|
| Product Blueprint / Experience Strategy | *What* the product is; this file is *how it looks and feels* |
| Architecture docs (`docs/architecture/`) | System structure; this file does not invent services |
| Copy Guidelines | Voice; this file owns visual/interaction contract |
| Implementation design tokens in code | Must obey this contract — never the reverse |

---

## Final statement

DevRefract’s visual system is a **quiet instrument**.

It borrows craft discipline from the best developer tools and refuses their wrong centers of gravity (issue trackers, deploy theater, chat magic). The brand is earned in the PR Verdict and in honest Outcomes — not in gradients.

This document is the **visual contract of DevRefract V2**. Change only with Product + Design sign-off.

---

*End of Design System.*
