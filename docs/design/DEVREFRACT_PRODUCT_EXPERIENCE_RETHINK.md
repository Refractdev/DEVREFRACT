# DevRefract — Product Experience Rethink (historical)

> **Status:** Historical vision · craft principles still useful  
> **IA status:** **Superseded.** Web navigation and page map live in [`DEVREFRACT_UI_UX_REVIEW.md`](./DEVREFRACT_UI_UX_REVIEW.md) and `apps/web`.  
> **Owner:** Product Design + UX (archive)  
> **Authority:** Does **not** override product law or the current Web UI Spec. Where this file says “remove the sidebar / Ledger-only,” ignore it for implementation.  
> **Scope originally:** UI, UX, IA, flows, design-system application.  
> **Keep from this doc:** silence as success, sentence-first, Accept on GitHub, Confidence line as brand graphic, progressive depth, anti–AI-purple craft.

**Do not implement from this file’s navigation sections (§4, §11–12 IA proposals).** Use the Web UI Spec.

---

## What still applies

| Idea | Still true? |
|------|-------------|
| DevRefract is a verdict, not a dashboard of findings | Yes |
| Silence is the primary Healthy success state | Yes |
| Counts never as vanity heroes | Yes |
| Action on GitHub; understanding on web | Yes |
| Confidence line as the one brand chart | Yes |
| Progressive disclosure; StateBlock honesty | Yes |
| Install should feel like value, not ceremony | Yes (shipped as “watching `{repo}`”) |
| Remove persistent sidebar; one Ledger + ⌘K only | **No** — superseded for daily UX |
| Repositories / Account cease to be pages | **No** — both exist; Account → Settings |

---

## Current Web IA (pointer)

```
Sidebar: Overview · Repositories · Pull requests · Insights · Settings
⌘K: accelerator
Accept / Dismiss: GitHub only
```

Full map: [`DEVREFRACT_UI_UX_REVIEW.md`](./DEVREFRACT_UI_UX_REVIEW.md).

---

# Original content below (archive)

> The sections that follow are the founding-designer rethink as written. Read for craft intent. Do not treat §4 navigation or “what to remove/reconstruct” as the live product plan.

---

# 0 — The sentence this product must earn

> **"I stopped reading AI diffs line by line, because something reads them at machine speed — and I trust it."**

Every screen, every word, every animation either moves a developer toward that sentence or it is noise. The whole discipline of this document is subtraction in service of that one feeling.

---

# 1 — Why Linear, Vercel, Supabase and Raycast feel inevitable

Not to copy them — to understand the physics of why they feel *inevitable*, and borrow the principles.

- **Linear** — it has *opinions instead of settings*. It is fast enough that the tool disappears and only the work remains. A Linear screenshot is unmistakable because of restraint, not decoration. **Borrow:** speed as a feature, keyboard-first, zero chrome, strong opinions, dense but calm surfaces. *(Shipped: sidebar + ⌘K accelerator — not ⌘K-only.)*
- **Vercel** — one glance answers one question: *did it ship, is it live, is it fast*. State is legible without reading. There is no hunting. **Borrow:** clear states, technical truth shown simply, the feeling of professional infrastructure.
- **Supabase** — calm infrastructure on the surface; full depth one click down. It never front-loads its power; it reveals it when you reach for it. **Borrow:** depth without chaos, progressive disclosure, developer-first organization.
- **Raycast** — invisible until summoned. Zero chrome. The craft lives in the milliseconds and in details you only notice because they never break. **Borrow:** command-driven power without visual pollution — as acceleration, not as the only map.

**The unifying law:** the best developer tools are **narrow, pulled destinations — never broad, pushed hubs.** They hide complexity not by removing power, but by making the right thing the *only visible thing at that moment*.

*Note:* An early draft of this rethink argued that any left sidebar was “sidebar-of-everything.” The shipped product keeps a **small, familiar product sidebar** (Overview · Repositories · Pull requests · Insights · Settings) and rejects multi-pillar Security/Govern/Activity IA — see Design System and Web UI Spec.

---

# 2 — Experience philosophy

Three beliefs drive every pixel.

1. **DevRefract is a verdict, not an app.** The atom of the experience is one calm, structural sentence about a specific change — a named Signature, in a specific file, with a clear Act. The web app is the **memory of every verdict** — expressed today as Overview, history, and Insights, not a findings inbox.

2. **Silence is the primary success state.** A healthy PR earns one green line and nothing else. The UI must be comfortable showing *almost nothing*. Most tools fear empty space; ours is built on it. Silence is not absence — it is protection made visible by its calm.

3. **The interface should disappear.** Like Raycast and Linear, the craft is in speed, keyboard, and restraint. When the tool is invisible and only the judgment remains, we have won.

The emotional target on every surface, in the words of the Design System: *"This system understands code. It isn't trying to impress me. It shows only what matters. I can trust it."*

---

# 3 — UI / UX principles

- **One question per surface.** If a screen answers two questions, split it or cut it.
- **Typography and space are the hierarchy — not boxes.** Borders and rhythm over cards.
- **Counts are never the hero.** The lead is always a human sentence. Numbers are support, never the headline.
- **Keyboard-first.** `⌘K` to go anywhere; `j/k` on lists where implemented; outbound to GitHub for Accept.
- **Progressive depth.** Show the calm summary; reveal Evidence, diffs, and per-instance detail only on reach.
- **Honesty over polish.** Cold start says we stay quiet until we can be honest.
- **Motion only when it means something.** Verdict settling, correction landing, the confidence line resolving.
- **Action lives on GitHub; understanding lives on web.** The web never grows Accept / Dismiss buttons.

---

# 4 — New navigation architecture (SUPERSEDED)

> **Do not implement.** Live IA is the sidebar model in [`DEVREFRACT_UI_UX_REVIEW.md`](./DEVREFRACT_UI_UX_REVIEW.md).

Original proposal (archive): remove persistent sidebar; one Confidence Ledger; repos as scope filter; Account behind ⌘K; ⌘K as primary navigation.

**Why it was superseded:** daily developers need glanceable destinations (Linear/Vercel). ⌘K remains; it is not the only map.

---

# 5 — Complete user journeys

**A. Developer shipping a PR (daily, GitHub only).**  
Open PR → check + comment → Healthy = quiet / Risky = named pattern + correction → **Accept** on GitHub. The developer need not open the web mid-flight.

**B. Tech lead (weekly, pulled).**  
Notification or link → lands on Overview or a scoped repository with context → opens the PR on GitHub.

**C. Manager (monthly, passive).**  
Email or digest: one sentence plus the confidence-line image. Rarely clicks.

**D. First-time installer.** Connect → pick repos → “watching `{repo}`” — see Web UI Spec §5.

---

# 6 — Ideal onboarding

Original ideal: demonstrate before we ask (first screen = real verdict on real code).

**Shipped approximation:** install → pick → **“DevRefract is now watching `{repo}`.”** + clear next step. Retro-analysis of a real PR remains a desirable stretch, not a blocker for IA.

---

# 7 — GitHub ↔ Web as one product

1. **Identical verdict language** on PR comment and web rows where possible.  
2. **Continuity links** carry context (deep links improve over time).  
3. **Division of labor:** GitHub = act now; Web = understand over time.  
4. **Shared pattern names** as vocabulary glue.

---

# 8 — Design system direction

Still current — formalized in [`DEVREFRACT_DESIGN_SYSTEM.md`](./DEVREFRACT_DESIGN_SYSTEM.md):

| Token | Value / intent |
|-------|----------------|
| Canvas | near-black `#050505`; surfaces `#0e0e0e`–`#141414` |
| Accent | bone / warm off-white `#d6d3cd` |
| State | muted sage / amber / rose — never neon |
| Type | IBM Plex Sans · IBM Plex Mono for patterns, paths, counts |
| Structure | hairline borders; borders over cards; ~6px radii |
| Motion | meaningful settle only |

**The one brand graphic — the Confidence line.** Avoided/Caught rising; Shipped falling. No axis clutter.

---

# 9 — Component philosophy

Product components speak DevRefract’s language; primitives stay underneath.

- **Verdict** — typographic object where a review is shown  
- **Signature / pattern** — mono name + human status  
- **ConfidenceLine** — the single chart  
- **VerdictRow** — one activity line  
- **StateBlock** — pending / cold-start / error / offline  
- **CommandPalette** — accelerator  

Retire as identity: generic KPI grids, severity rainbows, findings-inbox home.

---

# 10 — States and key interactions

- **Pending:** *“Analyzing…”* — never success-green theater  
- **Healthy:** one quiet line  
- **Cold start:** honest promise, not empty tiles  
- **Needs judgment / fix ready:** accent on GitHub Accept when Correct-ready  
- **Error:** honest cause + retry  
- **Accept:** continuous motion on GitHub (bot commit + gate + same comment)

---

# 11 — What to remove (partially superseded)

| Original ask | Status |
|--------------|--------|
| Persistent sidebar | **Kept** (product sidebar; not multi-pillar SaaS) |
| Repositories page | **Kept** |
| Repository tabs | **Removed** — single scroll page |
| Account as nav pillar | **Became Settings** |
| Decorated login manifesto | **Calmed** |
| Big KPI hero panels | **Removed** |
| Body radial glow | **Removed** |
| Repo-picker as only aha | Softened — demo screen after pick |

---

# 12 — What to reconstruct (status)

| Original ask | Status |
|--------------|--------|
| Confidence Ledger as only home | → **Overview** with sections |
| Command palette as primary nav | → **Accelerator** |
| Install-as-demonstration | Partially — watching `{repo}` |
| ConfidenceLine brand graphic | **Shipped** |
| Unified verdict typography with GitHub | Ongoing craft |
| Context-carrying deep links | Ongoing |

---

# 13–15 — Archive notes

Earlier sections challenged Blueprint page enumeration and argued for Ledger-only IA. **Product decision:** keep a small familiar sidebar; keep craft principles from this rethink; do not collapse the product to one surface.

Final craft sentence that still holds: *Simple outside. Deep inside. Surface is the enemy* — subtraction of noise, not subtraction of findable product areas.

---

*End of Product Experience Rethink (historical). Obey [`DEVREFRACT_UI_UX_REVIEW.md`](./DEVREFRACT_UI_UX_REVIEW.md) for live Web IA.*
