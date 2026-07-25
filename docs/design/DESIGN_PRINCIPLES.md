# Refract — Design Principles

> **Status:** Product design philosophy (not visual guidelines, not component docs)  
> **Owner:** Product + Design  
> **Authority:** Serves [`../product/PRODUCT_BLUEPRINT.md`](../product/PRODUCT_BLUEPRINT.md). If this document conflicts with the Blueprint, the Blueprint wins.  
> **Audience:** Anyone designing or reviewing a screen, flow, or interaction.  
> **Related:** Web IA — [`DEVREFRACT_UI_UX_REVIEW.md`](./DEVREFRACT_UI_UX_REVIEW.md).

This file answers: *How should Refract think about product UX?*  
It does **not** define colors, typography scales, or component APIs. Those belong in implementation design specs and must obey these principles.

---

## How to use

Before shipping a UI change, ask:

1. Which **one question** does this screen answer?
2. Which principle below does it strengthen — or break?
3. Would a quieter version remove more work for the developer?

If you cannot answer (1), do not ship the screen.

---

## Principles

### 1. One page should answer one question

Every page exists to resolve a single human question. Overview answers *“Can I trust AI-speed change here — and what needs me?”* Repositories answers *“Which repos are connected / need attention?”* Settings answers *“How is GitHub connected and how strict is protection?”*

When a page tries to answer two questions, users get neither answer with clarity. Split the page, demote the secondary content, or delete it.

**Anti-pattern:** A home that shows trust *and* a findings inbox *and* billing status.

---

### 2. Every screen must have a single primary purpose

Within that one question, there is one primary action or one primary read. Secondary actions exist, but they never compete visually or cognitively with the primary purpose.

Design the first five seconds: What should someone understand or do immediately? Everything else is subordinate.

**Anti-pattern:** Equal-weight buttons for “Open PR,” “Commit,” “Export,” and “Configure rules” on the same row.

---

### 3. Progressive disclosure

Show the minimum required to decide. Reveal detail only when the user opts in — expanding a signature, opening a diff, visiting Repository History.

Refract’s default mode is quiet. Depth is earned by intent, not dumped by default.

**Anti-pattern:** Full detector catalogs, severity matrices, and raw rule codes on first paint.

---

### 4. No vanity metrics

If a number does not change a decision, it does not belong on the surface. Issue counts, scan counts, “files touched,” and activity streaks are especially dangerous — they optimize for our busyness, not the user’s trust.

Prefer: debt avoided vs. shipped, trend direction, named signatures, PRs that still need a human.

**Anti-pattern:** KPI strips that look “alive” but never change behavior.

---

### 5. Every graph should support a decision

A chart is allowed only if it helps someone choose: tighten posture, talk to a teammate about a signature, or open a specific PR. Decorative sparklines and severity pie charts fail this test.

If the decision is unclear after looking at the graph, remove the graph and write a sentence instead.

**Anti-pattern:** A colorful severity distribution that leads nowhere.

---

### 6. Navigation should reduce cognitive load

Navigation is a map of the product’s mental model. Few destinations. Clear nouns. No co-equal pillars that imply six unrelated products.

Shipped Web sidebar: **Overview · Repositories · Pull requests · Insights · Settings**. ⌘K accelerates; it does not replace the map. Live IA: [`DEVREFRACT_UI_UX_REVIEW.md`](./DEVREFRACT_UI_UX_REVIEW.md).

**Anti-pattern:** Sidebar with Transforms, Security, Activity, and Govern as peers of Overview.

---

### 7. Empty states should teach

An empty state is not a blank void or a sad illustration. It teaches what Refract does and what happens next — install, connect a repo, wait for the next PR, or celebrate that AI-written code is healthy.

Healthy-empty (silence) and never-started-empty (onboarding) are different. Design both deliberately.

**Anti-pattern:** “No data yet” with no path forward.

---

### 8. Density where developers need precision

Code, diffs, and history deserve density: tight rows, monospace, exact alignment. Narrative surfaces (Overview, Insights, summaries) deserve editorial space: fewer elements, more breathing room, sentences over widgets.

Do not apply “minimalist emptiness” to diffs or “dashboard density” to trust narrative.

**Anti-pattern:** Card grids around a side-by-side diff; or a confidence page packed like a SOC dashboard.

---

### 9. Calm over flashy

Refract should feel like a precise instrument, not a launch trailer. Motion is rare and meaningful. Color marks protection state, not brand theater. Confidence is communicated through restraint.

Flashy UI signals insecurity. Calm UI signals control.

**Anti-pattern:** Fake progress bars, pulsing badges, gradient hero chrome inside the app shell.

---

### 10. Consistency over novelty

One design system. One interaction language. One vocabulary. Novelty for its own sake taxes trust — users wonder whether they are in the same product.

When introducing a pattern, prefer extending an existing one. New patterns require a reason stronger than “it looks fresh.”

**Anti-pattern:** Inline hex “special” page that ignores tokens and themes.

---

### 11. Remove visual noise

Borders, cards, badges, pills, and icons are costs. Keep them only when they carry information or affordance. If removing a container does not hurt understanding, remove it.

Hairlines and whitespace beat boxes. Typography and position beat decoration.

**Anti-pattern:** Nested cards with badge clusters and icon rows that restate the same status.

---

### 12. Every interaction should feel intentional

Hover, focus, keyboard, accept, dismiss — each should feel deliberate, fast, and reversible where stakes are high. No accidental primary actions. No mystery meat icons without labels where judgment is required.

Corrections especially: accepting a fix is a trust moment. The interaction must feel safe, clear, and undoable.

**Anti-pattern:** Destructive or merge-adjacent actions that look like secondary chrome.

---

## Screen checklist (use in review)

| Check | Pass? |
|-------|-------|
| One question stated in one sentence | |
| Single primary purpose visible in 5 seconds | |
| Progressive disclosure: detail is opt-in | |
| No vanity metrics | |
| Graphs (if any) drive a decision | |
| Nav does not invent a new product pillar | |
| Empty/healthy states are designed | |
| Density matches content type | |
| Calm; no fake motion | |
| Consistent with the rest of the product | |
| Visual noise minimized | |
| High-stakes actions feel intentional and reversible | |

---

## Relationship to other docs

| Document | Use when |
|----------|----------|
| [`PRODUCT_BLUEPRINT.md`](./PRODUCT_BLUEPRINT.md) | What the product is; Non-Negotiables; IA |
| **This file** | Whether a UI idea is good product design |
| [`COPY_GUIDELINES.md`](./COPY_GUIDELINES.md) | What the UI says |
| Implementation design specs (e.g. `DESIGN.md`) | Tokens, components, layout measurements |

---

*End of Design Principles. Update when Product and Design agree a principle is missing or wrong — never to justify a one-off exception.*
