# Cursor.com — Complete UI/UX Design System & Visual Design Document (2026)

> **Scope:** Full visual design documentation of `cursor.com` — the marketing website for Cursor (by Anysphere Inc.). Covers every public page, every component, every state, every animation, and every layout pattern as of July 2026.

---

## Table of Contents

1. [Site Overview](#1-site-overview)
2. [Design Philosophy](#2-design-philosophy--visual-identity)
3. [Color System](#3-color-system)
4. [Typography](#4-typography)
5. [Spacing & Layout](#5-spacing--layout-system)
6. [Navigation System](#6-navigation-system)
7. [Footer](#7-footer)
8. [Button System](#8-button-system)
9. [Card System](#9-card-system)
10. [Form Elements & Inputs](#10-form-elements--inputs)
11. [Interactive Product Demo System](#11-interactive-product-demo-system)
12. [Homepage (/) — Full Section-by-Section Breakdown](#12-homepage---full-section-by-section-breakdown)
13. [Agents Page (/product) — Full Breakdown](#13-agents-page-product--full-breakdown)
14. [Cloud Page (/cloud) — Full Breakdown](#14-cloud-page-cloud--full-breakdown)
15. [Mobile Page (/mobile) — Full Breakdown](#15-mobile-page-mobile--full-breakdown)
16. [Automations Page (/automate) — Full Breakdown](#16-automations-page-automate--full-breakdown)
17. [CLI Page (/cli) — Full Breakdown](#17-cli-page-cli--full-breakdown)
18. [Bugbot Page (/bugbot) — Full Breakdown](#18-bugbot-page-bugbot--full-breakdown)
19. [Changelog Page (/changelog) — Full Breakdown](#19-changelog-page-changelog--full-breakdown)
20. [Blog Page (/blog)](#20-blog-page-blog)
21. [Pricing Page (/pricing)](#21-pricing-page-pricing)
22. [Enterprise Page (/enterprise)](#22-enterprise-page-enterprise)
23. [Animation & Transition System](#23-animation--transition-system)
24. [Responsive Design Strategy](#24-responsive-design-strategy)
25. [Accessibility](#25-accessibility)
26. [Iconography](#26-iconography)
27. [Imagery & Media](#27-imagery--media)
28. [Internationalization](#28-internationalization)
29. [CSS Architecture](#29-css-architecture)

---

## 1. Site Overview

| Attribute | Value |
|---|---|
| **Domain** | cursor.com |
| **Framework** | Next.js (React) with Turbopack bundler |
| **Styling** | Tailwind CSS + CSS Modules + CSS Custom Properties |
| **Font Loading** | 3 variable fonts via CSS Modules |
| **Image Hosting** | Vercel Blob Storage (`ptht05hbb1ssoooe.public.blob.vercel-storage.com`) |
| **Video Hosting** | Mux (`image.mux.com`) |
| **Hosting** | Vercel |
| **Analytics** | Conceptual Analytics + Google Tag Manager (GTM-M2R7938W) |
| **Script Management** | next/script with `self.__next_s` internal queue |
| **Internationalization** | 10 locales (en-US, zh-CN, ja, zh-Hant, es, fr, pt-BR, ko, de, hi) |
| **Theme** | Light / Dark with `prefers-color-scheme` detection + manual toggle via `data-theme` attribute on `<html>` |
| **Meta Theme Color** | `#f7f7f4` (light), `#14120b` (dark) |
| **DPL ID** | `dpl_A1BSevZK2SmRSGCobe86ERx7BfJp` (per-deployment identifier used in Next.js) |
| **Schema.org** | JSON-LD for Organization, WebSite, SoftwareApplication, FAQPage |

---

## 2. Design Philosophy & Visual Identity

### Core Principles

- **Warm minimalism** — Backgrounds are warm off-whites (`#f7f7f4`), never pure white. Dark mode uses warm near-black (`#14120b`), never pure black. The warmth prevents the "hospital white" feel common in dev tools.
- **Product-as-hero** — Every page's primary visual is an **interactive product simulation** (not a screenshot, not an illustration). The product is the hero.
- **Typography-driven hierarchy** — Three distinct typefaces (geometric sans, monospace, serif) create information layering without relying on heavy color usage.
- **Material depth through cards** — Cards, flyouts, and overlays use numbered background levels (`card-02`, `card-03`, `card-04`) and multi-layered shadows to create spatial hierarchy.
- **Monochrome-first chrome** — The UI chrome is nearly colorless. All visual richness comes from the product demos: terminal ANSI colors, syntax-highlighted code diffs, painted wallpaper art.
- **Painted wallpaper art** — Custom landscape paintings (not photos, not gradients) serve as atmospheric backgrounds behind product demos. Each section can define light/dark variants via `--layered-media-bg-light` and `--layered-media-bg-dark`.

### Brand Voice Through Design

| Quality | Visual Manifestation |
|---|---|
| **Precision** | Berkeley Mono for code-like elements; fine `0.5px` borders; exact alignment |
| **Craft** | Realistic product simulations with working OS chrome, functioning URL bars, active agent conversations |
| **AI-native** | Terminal outputs, diff views, agent status indicators, model selectors shown inline |
| **Developer-first** | Keyboard shortcuts displayed (`⌘K`), CLI commands in hero, GitHub PR integration shown |
| **Premium** | Custom typography (not system fonts), painted wallpapers (not stock photos), generous whitespace |

---

## 3. Color System

### 3.1 Theme Architecture

The site uses CSS custom properties with `data-theme` attribute switching. A script in `<head>` handles initialization:

```js
((themeAttr, storageKey, fallbackTheme, themesArr, _, themeMap, useClass, setColorScheme) => {
  let docEl = document.documentElement;
  function applyTheme(themeVal) {
    // maps "light" / "dark" to appropriate CSS
    docEl.setAttribute(themeAttr, themeVal);
    docEl.style.colorScheme = themeVal;
  }
  // checks localStorage -> "system" -> prefers-color-scheme
})(/* params: data-theme, marketing-theme, system, [light,dark], null, null, true, true */)
```

### 3.2 Color Token Reference

All colors are semantic tokens — no hex values appear in component code (except wallpaper backgrounds and special cases).

| Token | Light (approx) | Dark (approx) | CSS Class/Usage |
|---|---|---|---|
| **Page Background** | `#f7f7f4` | `#14120b` | `bg-theme-bg` — warm off-white |
| **Primary Text** | `#26251e` | `#edecec` | `text-theme-text` |
| **Secondary Text** | derived ~60% opacity | same | `text-theme-text-sec` — dates, meta, secondary labels |
| **Tertiary Text** | derived ~40% opacity | same | `text-theme-text-ter` — footer, placeholder |
| **Border 01** | derived | derived | `border-theme-border-01` — heavier borders (rare) |
| **Border 02** | derived | derived | `border-theme-border-02` — dividers, card borders, nav borders |
| **Card Background** | derived | derived | `bg-theme-card` — base surface |
| **Card 02** | derived | derived | `bg-theme-card-02` — dropdowns, secondary cards |
| **Card 02 Hex** | derived (hex explicit) | derived | `bg-theme-card-02-hex` — where hex is needed |
| **Card 03** | derived | derived | `bg-theme-card-03` — tertiary surfaces |
| **Card 03 Hex** | derived | derived | `bg-theme-card-03-hex` — tab active states |
| **Card 04 Hex** | derived | derived | `bg-theme-card-04-hex` — send button background |
| **Card Hover Hex** | derived | derived | `bg-theme-card-hover-hex` — sidebar row hover |
| **Bg Hover** | derived | derived | `hover:bg-theme-bg-hover` — general hover surface |
| **Product Chrome** | derived | derived | `bg-theme-product-chrome` — demo window title bar |
| **Product Editor** | derived | derived | `bg-theme-product-editor` — demo editor surface |
| **Product ANSI Green** | derived | derived | `text-theme-product-ansi-green` — +diff lines |
| **Product ANSI Red** | derived | derived | `text-theme-product-ansi-red` — -diff lines |
| **Removed Line BG** | derived | derived | `--color-theme-product-removed-line-background` |
| **Inserted Line BG** | derived | derived | `--color-theme-product-line-inserted-line-background` |
| **Card-03 Pattern** | derived | derived | `bg-[image:var(--color-theme-card-03)]` — wallpaper image |

### 3.3 Special Background Layers

Feature sections use a two-layer media approach. Light and dark variants are stacked absolutely, with CSS controlling visibility per theme:

```html
<div class="media-light absolute inset-0 z-0" style="background-color:#D9D5CF"></div>
<div class="media-dark absolute inset-0 z-0" style="background-color:#4A443B"></div>
```

Per-section overrides via inline style:
```html
style="--layered-media-bg-light:#D9D5CF;--layered-media-bg-dark:#4A443B"
```

The `.media-dark` div is only visible in dark mode via CSS:
```css
[data-theme="dark"] .media-dark { display: block; }
[data-theme="dark"] .media-light { display: none; }
```

### 3.4 ANSI / Terminal Colors (Product Demo Use)

| Token | Light Mode | Dark Mode | Usage |
|---|---|---|---|
| `--color-theme-product-ansi-green` | Green (e.g. `#28a745`) | Green | `+` added lines in code diffs |
| `--color-theme-product-ansi-red` | Red (e.g. `#d73a49`) | Red | `-` removed lines in code diffs |
| `--color-theme-product-removed-line-background` | Subtle red tint | Subtle red tint | Background of `-` lines |
| `--color-theme-product-line-inserted-line-background` | Subtle green tint | Subtle green tint | Background of `+` lines |

### 3.6 Focus & Interaction Ring

```css
focus-visible:focus-visible /* Custom ring on keyboard focus only (not mouse click) */
```

Applied to all interactive elements: buttons, links, inputs, nav items.

---

## 4. Typography

### 4.1 Font Loading

Three variable fonts loaded via CSS Modules in `<html>`:

```html
<html class="cursorgothic_71ba3fd8-module__Sj65MG__variable
             berkeleymono_82e21e43-module__aDRXRq__variable
             eb_garamond_f923f39e-module__8qwdia__variable">
```

The CSS module classes expose `font-variation-settings` for variable weight access.

### 4.2 Font Specifications

| Font | Identifier | Style | Variable Axis | Primary Use |
|---|---|---|---|---|
| **Cursor Gothic** | `cursorgothic_...` | Geometric sans-serif | Weight (100–900) | UI text, headings, navigation, buttons, body copy |
| **Berkeley Mono** | `berkeleymono_...` | Monospace | Weight | Code blocks, terminal output, product demo UI, line numbers, diffs |
| **EB Garamond** | `eb_garamond_...` | Old-style serif | Weight | Long-form editorial content, changelog body prose |

### 4.3 Type Scale — Marketing Classes

| Class | Approx Size | Weight | Element Usage |
|---|---|---|---|
| `type-md-lg` | ~2rem / 32px+ | Bold (700) | Hero headline — largest text on the site |
| `type-lg` | ~1.5rem / 24px+ | Semibold (600) | Section headings, changelog titles, mobile nav items |
| `type-base` | ~1rem / 16px | Regular (400) | Paragraphs, dates, description text |
| `type-sm` | ~0.875rem / 14px | Regular (400) | Sub-navigation, card body, meta info |
| `type-sm-medium` | ~0.875rem / 14px | Medium (500) | Agent sidebar section headers |

### 4.4 Type Scale — Product Demo Classes

All use Berkeley Mono (monospace):

| Class | Size | Usage |
|---|---|---|
| `type-product-base` | ~13px | Chat text, sidebar items, file names, terminal output |
| `type-product-sm` | ~11px | Secondary labels, timestamps, file tabs, agent status |
| `type-product-sm-medium` | ~11px medium | Section headers inside agent sidebar |
| `type-product-lg` | ~15px | User prompt text in chat bubble |

### 4.5 Typography Utility Classes

| Class | Effect | Used On |
|---|---|---|
| `text-balance` | Balanced wrapping (no orphans) | Headings |
| `truncate` | Single-line truncation with `...` | Agent task names, repo names |
| `tabular-nums` | Monospaced numbers | Timing (10m, 45m), line numbers, counters |
| `whitespace-pre` | Preserve whitespace | Code blocks, diffs |
| `tracking-tight` | Tight letter spacing | Monospace text |
| `leading-snug` | Compact line height | Dense UI text |
| `leading-relaxed` | Open line height | Bug descriptions, paragraphs |
| `font-berkeleymono` | Force Berkeley Mono | Code elements |
| `font-semibold` | Semi-bold weight | Labels, emphasis |
| `text-pretty` | Pretty text wrapping | General body |

### 4.6 Prose Content Styling

Long-form content (changelog, blog) uses a `.prose` container:

```html
<div class="prose prose--block">
  <h2>Heading</h2>
  <p>Paragraph with <a href="#">link</a> and <code>inline code</code>.</p>
  <ul>
    <li>List item with <strong>bold</strong></li>
  </ul>
</div>
```

Prose includes:
- Responsive heading scale (h1–h6)
- Bullet lists with proper indentation
- Code inline: `px-1 py-0.5 rounded bg-theme-card-02-hex text-[12px] font-berkeley-mono`
- Blockquotes with border-left accent
- Links with underline color using `text-decoration-color`
- Images with border-radius via `media-border-container`
- Videos in `figure` with `aspect-ratio:16/9`

### 4.7 Inline Code Style

```html
<code class="px-1 py-0.5 rounded bg-theme-card-02-hex text-[12px] font-berkeley-mono">
  Object.assign
</code>
```

---

## 5. Spacing & Layout System

### 5.1 Site Header

```css
--site-header-height: /* ~56–64px derived from header content */
--site-sticky-top: calc(var(--site-header-height) + /* offset */)
```

The body offset is: `pt-[var(--site-header-height)]`

### 5.2 Spacing Token Reference

| Token | Approx Value | Example |
|---|---|---|
| `g0.75` | ~6px horizontal | `gap-x-g0.75` — CTA button gap |
| `g1` | ~8px horizontal | `gap-x-g1` — button group gap, nav gap |
| `g2` | ~16px horizontal | `px-g2`, `gap-x-g2` — page padding |
| `v1` | ~24px vertical | `mb-v1` — standard margin below headings |
| `v2` | ~48px vertical | `mb-v2` |
| `v2.5` | ~60px vertical | `mb-v2.5` — section heading to content |
| `v3` | ~72px vertical | `mb-v3` — large heading spacing |
| `v5` | ~120px vertical | `mb-v5` — changelog article spacing |
| `v3/12` | ~6px (3/12 of unit) | `py-v3/12` — nav item padding |
| `v2.5/12` | ~5px (2.5/12 of unit) | `py-v2.5/12` — subnav item padding |
| `v1.5` | ~36px | `w-v1.5 h-v1.5` — icon container |

### 5.3 Section Pattern

```html
<section class="section bg-theme-bg text-theme-text">
  <div class="container">
    ...
  </div>
</section>
```

Variants:
| Class | Usage |
|---|---|
| `section` | Standard section with vertical padding |
| `section--longform` | Long-form content (changelog with wider spacing) |
| `section--breadcrumb` | Breadcrumb only (minimal padding) |

### 5.4 Container

```css
.container {
  max-width: 1200px; /* approx */
  margin-inline: auto;
  padding-inline: var(--page-padding, 1rem);
}
```

### 5.5 Max-Width Constraints

| Class | Max Width | Usage |
|---|---|---|
| `max-w-prose` | ~65ch (520px) | Standard readable text width |
| `max-w-prose-medium-wide` | ~75ch (600px) | Slightly wider text blocks |
| `max-w-[48rem]` | 768px | Changelog article content column |
| `max-w-[14em]` | ~224px | Constrained description on mobile page |
| `max-w-[320px]` | 320px | Browser URL bar, agent sidebar |

### 5.6 Vertical Rhythm (Homepage)

```
[Site Header — fixed, z-50, h(var(--site-header-height))]
[Section: Hero]       text area `mb-v2.5` → full-width demo
[Section: Timeline]   vertical list of milestones
[Section: Feature 1]  "Agents turn ideas into code"
[Section: Feature 2]  "Works autonomously, runs in parallel"
[Section: Feature 3]  "In every tool, at every step"
[Section: Feature 4]  "Automate repetitive work"
[Section: Testimonials] 6 quote cards
[Section: Model Selector] grid of model tiles
[Section: Enterprise] text + full-width photo
[Section: Changelog]  4 link entries
[Section: Blog]       4 card entries
[Footer]
```

### 5.7 Grid Systems

**Page-level grid (changelog):**
```css
.grid-cursor {
  display: grid;
  gap-y: 0;
}
```
- Mobile: `col-span-full` single column
- Desktop: date in `xl:col-end-7` (left ~25%), content in `xl:col-start-7 xl:col-end-19` (center ~50%), right ~25% empty

**Header grid:**
```css
grid-cols-[1fr_auto_auto] lg:grid-cols-[auto_1fr_auto]
```
Mobile: `[Logo] [empty] [CTA buttons]`
Desktop: `[Logo] [centered nav] [CTA buttons]`

**Feature grid:** Standard `lg:grid-cols-2`, `xl:grid-cols-3` as needed.

---

## 6. Navigation System

### 6.1 Desktop Header

```html
<header id="site-header" class="bg-theme-bg px-g2 fixed top-0 left-0 z-50 w-full">
  <div class="relative z-2 container grid h-[var(--site-header-height)]
       grid-cols-[1fr_auto_auto] items-center lg:grid-cols-[auto_1fr_auto]">
```

Layout:

```
Mobile:  [Logo] ______ [Sign in] [Contact] [Download] [hamburger]
Desktop: [Logo] ______ [Product ▼] [Enterprise] [Pricing] [Resources ▼] ______ [Sign in] [Contact] [Download]
```

#### Logo

```html
<a aria-label="Homepage" href="/home"
   class="focus-visible:focus-visible relative top-[0.2rem] left-[-2px] inline-flex">
  <svg fill="none" class="w-[95.37px] lg:w-[95.75px]"
       viewBox="0 0 2193 545" xmlns="http://www.w3.org/2000/svg">
    <g fill="currentColor">
      <!-- Hexagon mark + "CURSOR" wordmark rendered as SVG paths -->
    </g>
  </svg>
  <span class="sr-only">Cursor</span>
</a>
```

The wordmark appears as "CURSOR" (all caps) in the SVG, with letter "C" as a hexagon path with a cutout.

#### Desktop Nav Items (DOM)

```html
<nav class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" role="navigation">
  <ul class="flex items-center justify-center">
    <!-- Product dropdown -->
    <li class="relative">
      <a class="nav__btn" href="/product">Product</a>
      <button class="nav__btn-caret nav__btn-caret--sm icon-glyph-09"
              type="button" aria-label="Expand Menu" aria-expanded="false">
        <span class="nav__btn-caret__icon" aria-hidden="true">↓</span>
      </button>
      <div class="nav__sub-nav pt-v3/12 absolute top-full left-0">
        <div class="card card--sub-nav card--flyout type-sm shadow-[var(--shadow-flyout)]">
          <ul class="flex flex-col">
            <li class="min-w-[8rem]">
              <a class="nav__sub-nav__link py-v2.5/12" href="/product">Agents</a>
            </li>
            <li class="min-w-[8rem]">
              <a class="nav__sub-nav__link py-v2.5/12" href="/cloud">Cloud</a>
            </li>
            <li class="min-w-[8rem]">
              <a class="nav__sub-nav__link py-v2.5/12" href="/mobile">Mobile</a>
            </li>
            <li class="min-w-[8rem]">
              <a class="nav__sub-nav__link py-v2.5/12" href="/automate">Automations</a>
            </li>
            <li class="min-w-[8rem]">
              <a class="nav__sub-nav__link py-v2.5/12" href="/cli">CLI</a>
            </li>
            <li class="min-w-[8rem]">
              <a target="_blank" rel="noopener noreferrer"
                 class="nav__sub-nav__link py-v2.5/12"
                 href="https://cursor.com/marketplace">
                Marketplace<span class="nav__sub-nav__link__icon"> ↗</span>
              </a>
            </li>
            <li class="min-w-[8rem]">
              <a class="nav__sub-nav__link py-v2.5/12" href="/bugbot">Review</a>
            </li>
          </ul>
        </div>
      </div>
    </li>

    <!-- Direct link -->
    <li><a class="nav__link" href="/enterprise">Enterprise</a></li>
    <li><a class="nav__link" href="/pricing">Pricing</a></li>

    <!-- Resources dropdown (2-column grid) -->
    <li class="relative">
      <a class="nav__btn" href="/changelog">Resources</a>
      <button class="nav__btn-caret nav__btn-caret--sm icon-glyph-09"
              type="button" aria-label="Expand Menu" aria-expanded="false">
        <span class="nav__btn-caret__icon" aria-hidden="true">↓</span>
      </button>
      <div class="nav__sub-nav pt-v3/12 absolute top-full left-0">
        <div class="card card--sub-nav card--flyout type-sm shadow-[var(--shadow-flyout)]">
          <ul class="gap-x-g1 grid grid-cols-[repeat(2,auto)]">
            <li class="min-w-[8rem]"><a class="nav__sub-nav__link py-v2.5/12" href="/changelog">Changelog</a></li>
            <li class="min-w-[8rem]"><a class="nav__sub-nav__link py-v2.5/12" href="/blog">Blog</a></li>
            <li class="min-w-[8rem]"><a href="/docs" target="_blank" rel="noopener noreferrer" class="nav__sub-nav__link py-v2.5/12">Docs</a></li>
            <li class="min-w-[8rem]"><a class="nav__sub-nav__link py-v2.5/12" href="/community">Community</a></li>
            <li class="min-w-[8rem]"><a target="_blank" rel="noopener noreferrer" class="nav__sub-nav__link py-v2.5/12" href="https://cursor.com/help">Help<span class="nav__sub-nav__link__icon"> ↗</span></a></li>
            <li class="min-w-[8rem]"><a class="nav__sub-nav__link py-v2.5/12" href="/workshops">Workshops</a></li>
            <li class="min-w-[8rem]"><a target="_blank" rel="noopener noreferrer" class="nav__sub-nav__link py-v2.5/12" href="https://forum.cursor.com/">Forum<span class="nav__sub-nav__link__icon"> ↗</span></a></li>
            <li class="min-w-[8rem]"><a class="nav__sub-nav__link py-v2.5/12" href="/careers">Careers</a></li>
          </ul>
        </div>
      </div>
    </li>
  </ul>
</nav>
```

#### Dropdown States

| State | Visual |
|---|---|
| **Default** | Dropdown hidden |
| **Hover on `nav__btn`** | Dropdown visible, smooth reveal |
| **Caret icon** | `↓` arrow in `icon-glyph-09` |
| **Link default** | `text-theme-text` (inherits from parent) |
| **Link hover** | `hover:opacity-90` |
| **External link** | Appended `↗` in `nav__sub-nav__link__icon` |

#### CTA Buttons

```html
<div class="gap-g0.75 col-start-2 col-end-3 row-start-1 row-end-2 flex items-center justify-self-end
            lg:col-start-3 lg:col-end-[-1]">
  <!-- Sign in — always visible -->
  <a href="/dashboard" target="_blank" rel="noopener noreferrer" class="btn--quinary">Sign in</a>

  <!-- Contact — hidden on mobile -->
  <a class="btn btn--ghost btn--sm hidden lg:inline-flex" href="/contact-sales?source=navbar">
    <span class="xl:hidden">Contact</span>
    <span class="hidden xl:inline">Contact sales</span>
  </a>

  <!-- Download — hidden on small mobile -->
  <a class="btn btn--primary btn--sm max-sm:hidden" href="/download">Download</a>
</div>
```

### 6.2 Mobile Navigation

#### Hamburger Trigger

```html
<button type="button"
    class="focus-visible:focus-visible w-v1.5 h-v1.5 relative inline-flex cursor-pointer
           items-center justify-center after:absolute after:inset-[-0.5rem] after:content-['']
           ml-g1 -mr-[0.3rem]"
    aria-label="Open navigation" aria-expanded="false">
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"
       stroke-width="1.125" stroke="currentColor" width="100%" height="100%">
    <path stroke-linecap="round" stroke-linejoin="round"
          d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5"/>
  </svg>
</button>
```

The `after:inset-[-0.5rem]` creates an extended touch target beyond the visible icon.

#### Mobile Nav Overlay

```html
<nav class="bg-theme-bg px-g2 fixed inset-0 z-50 flex flex-col overscroll-contain
            transition-opacity pointer-events-none opacity-0"
     style="transition:opacity var(--duration) var(--ease-out-spring)"
     role="navigation">
```

States:
| State | Classes | Behavior |
|---|---|---|
| **Closed** | `pointer-events-none opacity-0` | Hidden, no interaction |
| **Open** | `pointer-events-auto opacity-100` | Full screen, scrollable, focus trapped |

Inside:
```html
<!-- Close button -->
<header class="type-lg mb-v3 flex h-[var(--site-header-height)] shrink-0 items-center justify-end">
  <button type="button" aria-label="Close navigation"
      class="focus-visible:focus-visible w-v1.5 h-v1.5 relative inline-flex cursor-pointer
             items-center justify-center after:absolute after:inset-[-0.5rem] after:content-['']
             z-51 -mr-[0.3rem]">
    <svg width="100%" height="100%" viewBox="0 0 24 24" fill="none" stroke-width="1.25"
         stroke="currentColor">
      <path d="M6 18L18 6M6 6l12 12" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
  </button>
</header>

<!-- Scrollable nav items -->
<div class="min-h-0 flex-1 overflow-y-auto">
  <ul class="flex flex-col">
    <!-- Expandable section -->
    <li class="relative">
      <button class="nav-sm-item type-lg focus-visible:focus-visible py-v3/12
                     flex w-full cursor-pointer items-center"
              type="button" aria-expanded="false">
        Product
        <span class="nav-sm-caret" aria-hidden="true"> →</span>
      </button>
      <!-- Sub-items rendered when expanded -->
    </li>
    <!-- Direct link -->
    <li>
      <a class="type-lg focus-visible:focus-visible py-v3/12 block"
         href="/enterprise">Enterprise</a>
    </li>
    <li>
      <a class="type-lg focus-visible:focus-visible py-v3/12 block"
         href="/pricing">Pricing</a>
    </li>
    <!-- Expandable section -->
    <li class="relative">
      <button class="nav-sm-item type-lg ..." type="button" aria-expanded="false">
        Resources <span class="nav-sm-caret">→</span>
      </button>
    </li>
  </ul>
</div>
```

### 6.3 Breadcrumb Navigation

Used on all sub-pages except root:

```html
<section class="section section--breadcrumb">
  <nav class="container">
    <ol class="flex items-center">
      <li><span class="text-theme-text-sec" aria-current="page">Page Name</span></li>
    </ol>
  </nav>
</section>
```

Single-item breadcrumbs showing only the current page name. Styled in `type-base` secondary text.

### 6.4 Skip Navigation

First focusable element in the header:

```html
<a href="#main" class="skipnav btn btn--sm">Skip to content</a>
```

- Visually hidden by default (`.skipnav`)
- Visible on keyboard focus (Tab to reach before nav)
- Links to `<main id="main">`

---

## 7. Footer

### 7.1 Footer DOM

```html
<footer>
  <div class="container">
    <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-8">
      <!-- Column 1: Product -->
      <div>
        <p class="text-theme-text-sec type-sm mb-4">Product</p>
        <ul class="space-y-2">
          <li><a href="/product">Agents</a></li>
          <li><a href="/business/teams">Teams</a></li>
          <li><a href="/enterprise">Enterprise</a></li>
          <li><a href="/pricing">Pricing</a></li>
          <li><a href="/bugbot">Code Review</a></li>
          <li><a href="/cli">CLI</a></li>
          <li><a href="/agents">Cloud Agents</a></li>
          <li><a href="/composer">Composer</a></li>
          <li><a href="https://cursor.com/marketplace" target="_blank">Marketplace ↗</a></li>
        </ul>
      </div>

      <!-- Column 2: Resources -->
      <div>
        <p class="text-theme-text-sec type-sm mb-4">Resources</p>
        <ul class="space-y-2">
          <li><a href="/download">Download</a></li>
          <li><a href="/changelog">Changelog</a></li>
          <li><a href="/docs">Docs</a></li>
          <li><a href="https://cursor.com/learn" target="_blank">Learn ↗</a></li>
          <li><a href="https://forum.cursor.com/" target="_blank">Forum ↗</a></li>
          <li><a href="https://cursor.com/help" target="_blank">Help ↗</a></li>
          <li><a href="/workshops">Workshops</a></li>
          <li><a href="https://status.cursor.com/" target="_blank">Status ↗</a></li>
        </ul>
      </div>

      <!-- Column 3: Company -->
      <div>
        <p class="text-theme-text-sec type-sm mb-4">Company</p>
        <ul class="space-y-2">
          <li><a href="/careers">Careers</a></li>
          <li><a href="/blog">Blog</a></li>
          <li><a href="/community">Community</a></li>
          <li><a href="/students">Students</a></li>
          <li><a href="/brand">Brand</a></li>
          <li><a href="/future">Future</a></li>
          <li><a href="https://anysphere.inc/" target="_blank">Anysphere ↗</a></li>
        </ul>
      </div>

      <!-- Column 4: Legal -->
      <div>
        <p class="text-theme-text-sec type-sm mb-4">Legal</p>
        <ul class="space-y-2">
          <li><a href="/terms-of-service">Terms of Service</a></li>
          <li><a href="/privacy">Privacy Policy</a></li>
          <li><a href="/data-use">Data Use</a></li>
          <li><a href="/security">Security</a></li>
        </ul>
      </div>

      <!-- Column 5: Connect -->
      <div>
        <p class="text-theme-text-sec type-sm mb-4">Connect</p>
        <ul class="space-y-2">
          <li><a href="https://x.com/cursor_ai" target="_blank">X ↗</a></li>
          <li><a href="https://www.linkedin.com/company/cursorai" target="_blank">LinkedIn ↗</a></li>
          <li><a href="https://www.youtube.com/@cursor_ai" target="_blank">YouTube ↗</a></li>
        </ul>
      </div>
    </div>

    <!-- Bottom bar -->
    <div class="flex flex-wrap items-center justify-between gap-4 pt-8 mt-8 border-t border-theme-border-02">
      <p class="type-sm text-theme-text-sec">© 2026 Anysphere, Inc.</p>
      <a href="/security" class="type-sm text-theme-text-sec hover:text-theme-text">
        🛡 SOC 2 Certified
      </a>
      <div class="type-sm text-theme-text-sec">
        <select aria-label="Language" class="bg-transparent border-0 cursor-pointer">
          <option>🌐 English</option>
          <option>简体中文</option>
          <option>日本語</option>
          <option>繁體中文</option>
          <option>Español</option>
          <option>Français</option>
          <option>Português</option>
          <option>한국어</option>
          <option>Deutsch</option>
          <option>हिन्दी</option>
        </select>
      </div>
    </div>
  </div>
</footer>
```

### 7.2 Footer Typography

- Column headings: plain `<p>` with `text-theme-text-sec type-sm` — muted, no semantic heading tag
- Links: default `text-theme-text`, hover shows `text-theme-text` with opacity
- External: appended `↗` Unicode character
- `©` line: `type-sm text-theme-text-sec`

---

## 8. Button System

### 8.1 Button Class Reference

| Class | Visual | Background | Text | Border | Usage |
|---|---|---|---|---|---|
| `btn` (default) | Filled solid | Brand color | White/contrast | None | Primary CTA |
| `btn--primary` | Same as `btn` | Same | Same | None | Alias |
| `btn--secondary` | Outlined | Transparent | Themed | 1px solid | Alternative action |
| `btn--ghost` | Text-only | Transparent | Themed | None | Low emphasis |
| `btn--quinary` | Subtle link | None | Themed secondary | None | "Sign in" |
| `btn--sm` | Compact | Reduced padding | Smaller text | Per variant | Header/inline use |
| `btn--leading-icon` | Icon+text | Same as btn | Same | Same | App Store button |
| `btn-icon` | Icon only | Container | Icon stroke | None | Icon buttons |

### 8.2 Button DOM Patterns

**Primary:**
```html
<a class="btn" href="/download">
  Download for macOS
  <div aria-hidden="true" class="btn-icon">
    <span class="icon-glyph-08">⤓</span>
  </div>
</a>
```

**Secondary:**
```html
<a class="btn btn--secondary" href="/contact-sales?source=hero_request_demo">
  Request a demo
  <div aria-hidden="true" class="btn-icon">
    <span aria-hidden="true">→</span>
  </div>
</a>
```

**Ghost (header):**
```html
<a class="btn btn--ghost btn--sm" href="/contact-sales?source=navbar">
  <span class="xl:hidden">Contact</span>
  <span class="hidden xl:inline">Contact sales</span>
</a>
```

**Quaternary (sign in):**
```html
<a href="/dashboard" class="btn--quinary">Sign in</a>
```

**Leading icon (App Store):**
```html
<a class="btn btn--leading-icon justify-center gap-2" href="https://apps.apple.com/...">
  <span class="inline-flex items-center justify-center gap-2 leading-none">
    <svg class="block size-[1.15em] shrink-0 -translate-y-[0.05em]">
      <!-- Apple logo path -->
    </svg>
    <span class="leading-none">iOS</span>
  </span>
</a>
```

### 8.3 Button Icon Element

```html
<div aria-hidden="true" class="btn-icon">
  <span class="icon-glyph-08" aria-hidden="true">⤓</span>
</div>
```

- Always `aria-hidden="true"`
- Inside `btn-icon` container for alignment

### 8.4 Button States

| State | Implementation |
|---|---|
| **Default** | Normal variant styling |
| **Hover** | Standard `hover:` opacity/background shift |
| **Focus** | `focus-visible:focus-visible` ring |
| **Active (click)** | `active:scale-95` on reaction buttons |
| **Disabled** | `disabled` attribute, visual dimming |
| **Loading** | Not used on marketing site |

---

## 9. Card System

### 9.1 Card Classes

| Class | Usage | Appearance |
|---|---|---|
| `card` | Generic surface | Themed background, border-radius |
| `card--sub-nav` | Navigation dropdown | Extended padding |
| `card--flyout` | Floating menus | Drop shadow via `shadow-[var(--shadow-flyout)]` |

### 9.2 Card Background Levels

| Level | Variable | Typical Use |
|---|---|---|
| `bg-theme-card` | Base surface | Default container |
| `bg-theme-card-02` | +1 depth | Dropdown menus, secondary panels |
| `bg-theme-card-02-hex` | +1 hex variant | Navigation flyouts, URL bar in demo |
| `bg-theme-card-03` | +2 depth | Tab active states, header on hover |
| `bg-theme-card-03-hex` | +2 hex variant | Tab pill active background |
| `bg-theme-card-04-hex` | +3 depth | Small send button circle |
| `bg-theme-card-hover-hex` | Hover state | Sidebar row hover background |

---

## 10. Form Elements & Inputs

### 10.1 Chat Input (Product Demo)

```html
<div class="border-theme-border-02 bg-theme-product-editor rounded-[var(--radius-lg)] border">
  <!-- Ghost placeholder -->
  <div class="text-theme-text-sec type-product-base w-full bg-transparent
              px-2 pt-2 pb-1.5 text-[13px]">
    Add a follow up...
  </div>
  <!-- Bottom bar with model selector + send -->
  <div class="px-2 py-2 pt-1">
    <div class="flex items-center justify-between">
      <button class="text-theme-text-sec type-product-sm hover:text-theme-text
                     flex cursor-pointer items-center gap-0.5 rounded-md
                     bg-transparent py-0.75 transition-colors">
        <span>Composer 2.5</span>
        <svg width="14" height="14" viewBox="0 0 14 14" class="h-3 w-3 opacity-60">
          <path d="M7.00342 9.62646C6.86377 9.62646 6.74023 9.57275 6.63818 9.4707L2.48096 5.2168..."/>
        </svg>
      </button>
      <button aria-label="Send message"
              class="bg-theme-card-04-hex text-theme-text-sec flex h-5 w-5 items-center justify-center rounded-full">
        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 256 256" fill="currentColor">
          <path d="M208.49,120.49a12,12,0,0,1-17,0L140,69V216a12,12,0,0,1-24,0V69L64.49,120.49a12,12,0,0,1-17-17l72-72a12,12,0,0,1,17,0l72,72A12,12,0,0,1,208.49,120.49Z"/>
        </svg>
      </button>
    </div>
  </div>
</div>
```

### 10.2 URL Bar (Browser Demo)

```html
<div class="border-theme-border-02 bg-theme-card-02-hex flex max-w-[320px] min-w-0 flex-1
            items-center justify-between gap-2.5 rounded-md border px-2.5 py-1">
  <!-- Lock icon (left) -->
  <span class="text-theme-text-ter shrink-0 opacity-40"
        style="font-family:CursorIcons16; font-size:12px; line-height:1; width:12px; height:12px; text-align:center">
    
  </span>
  <!-- URL text -->
  <span class="text-theme-text-ter min-w-0 flex-1 truncate text-center text-[11px] opacity-60">
    cursor.com/agents
  </span>
  <!-- Dropdown icon (right) -->
  <span class="text-theme-text-ter shrink-0 opacity-40"
        style="font-family:CursorIcons16; font-size:12px; line-height:1; width:12px; height:12px; text-align:center">
    
  </span>
</div>
```

### 10.3 Automation Builder (Textarea)

```html
<input class="w-full bg-transparent px-0 py-1 text-[13px] outline-none
              placeholder:text-theme-text-ter/40"
       placeholder="Enter prompt text... (type @ for tools & MCPs, / for skills and commands)">
```

### 10.4 "Add Trigger" Card

```html
<button class="flex items-center gap-2 w-full text-left border border-dashed
               border-theme-border-02 rounded-lg px-3 py-2.5
               text-theme-text-sec hover:text-theme-text hover:border-theme-text
               transition-colors cursor-pointer">
  <span class="text-lg leading-none">+</span>
  <span class="type-product-base">Add trigger</span>
</button>
```

---

## 11. Interactive Product Demo System

The most distinctive design element — a fully interactive, in-browser product simulation on every major page section, each tailored to the page's topic.

### 11.1 Container Architecture

```html
<div class="media-border-container relative grid grid-cols-1 grid-rows-1"
     style="--layered-media-bg-light:#D9D5CF; --layered-media-bg-dark:#4A443B">

  <!-- Layer 1: Wallpaper background -->
  <div class="z-1 col-span-full row-span-full overflow-hidden">
    <img alt="" decoding="async" data-nimg="fill"
         class="absolute inset-0 object-cover wallpaper-brightness-dark"
         sizes="100vw"
         srcSet="(640w ... 3840w)" />
  </div>

  <!-- Layer 2: Demo content -->
  <div class="z-20 col-span-full row-span-full h-full min-h-0">
    <div data-demo-pad-scope="..." class="no-drag-img relative w-full overflow-hidden
         select-none border-theme-border-02 rounded-xs"
         style="height:min(780px, 70vh); min-height:720px; --demo-pad:32px">

      <!-- OS Window -->
      <div class="group absolute rounded-[10px] overflow-hidden flex flex-col
                  bg-theme-product-chrome select-none"
           style="left:clamp(calc(var(--demo-pad) + 340px), 50%, calc(100% - var(--demo-pad) - 340px));
                  top:clamp(calc(var(--demo-pad) + 237.5px), 50%, calc(100% - var(--demo-pad) - 237.5px));
                  width:680px; min-width:420px; height:475px;
                  max-height:calc(100% - 2 * var(--demo-pad)); min-height:260px;
                  transform:translate(-50%, -50%) scale(1);
                  transform-origin:center center;
                  z-index:10;
                  box-shadow:0 28px 70px rgba(0,0,0,0.14), 0 14px 32px rgba(0,0,0,0.1),
                             0 0 0 1px var(--color-theme-border-02)">
        ...
      </div>
    </div>
  </div>
</div>
```

### 11.2 Demo Window Specs

| Property | Value |
|---|---|
| **Border radius** | `10px` (outer) |
| **Title bar height** | `h-7` (28px) |
| **Traffic light size** | `h-2.5 w-2.5` (10px) |
| **Traffic light color** | `bg-theme-border-02` (same as borders) |
| **Shadow** | 3-layer: `0 28px 70px rgba(0,0,0,0.14)`, `0 14px 32px rgba(0,0,0,0.1)`, `0 0 0 1px var(--color-theme-border-02)` |
| **Positioning** | `clamp(calc(var(--demo-pad) + offset), 50%, calc(...))` centered with `translate(-50%,-50%)` |
| **Scale** | `scale(1)` at origin `center center` |
| **Mobile padding** | `--demo-pad:16px` at ≤767px, `32px` otherwise |
| **Hover reveal** | Button fades in: `opacity-0 group-hover:opacity-100 transition-opacity duration-200` |

### 11.3 Title Bar DOM

```html
<div class="border-theme-border-02 relative flex h-7 items-center justify-between border-b px-2">
  <!-- Traffic lights -->
  <div class="flex items-center gap-1.5">
    <span class="inline-block h-2.5 w-2.5 rounded-full bg-theme-border-02"></span>
    <span class="inline-block h-2.5 w-2.5 rounded-full bg-theme-border-02"></span>
    <span class="inline-block h-2.5 w-2.5 rounded-full bg-theme-border-02"></span>
  </div>
  <!-- Window title -->
  <div class="type-product-base pointer-events-none absolute top-1/2 left-1/2
              -translate-x-1/2 -translate-y-1/2 truncate text-center opacity-70">
    Cursor Desktop
  </div>
  <!-- Right button (hidden, shown on hover) -->
  <div class="-mr-1 flex items-center">
    <button class="transition-opacity duration-200 type-product-base rounded px-2 py-1
                   text-theme-text-sec hover:bg-theme-bg-hover cursor-pointer
                   opacity-0 group-hover:opacity-100">
      Get Cursor
    </button>
  </div>
</div>
```

### 11.4 Demo Variants by Page

| Page | Window Title | Content | Window Size | Notes |
|---|---|---|---|---|
| **Homepage** | "Cursor Desktop" | Agent sidebar + browser preview + chat | 1080×620, min 420×260 | Full IDE layout |
| **Homepage (2nd)** | "Cursor CLI" | Terminal emulator | 680×475 | Agent runs in terminal |
| **Homepage (3rd)** | "Slack" | Slack message thread with bot | Custom | PR review in Slack |
| **/product** | "Cursor Desktop" | Editor + agent sidebar | 1080×620 | Plan mode UI |
| **/cloud** | Browser tab "cursor.com/agents" | 3-panel: sidebar/chat/remote desktop | 990px × calc(100%-96px) | Desktop browser chrome |
| **/mobile** | iPhone frame | iOS app screen | 300×650 (phone) | Not a desktop window |
| **/automate** | "Cursor Desktop" | Automation builder | 1080×620 | Triggers + instructions |
| **/cli** | Terminal | Agent CLI prompt | Custom | Shell output |
| **/bugbot** | "GitHub Pull Request" | PR review with code diff | 680×475 | GitHub PR simulation |

### 11.5 Cloud Agents Three-Panel Demo

```
┌────────────────────────────────────────────────────────────┐
│ Browser title bar: ● ● ●         cursor.com/agents         │
├──────────┬──────────────────────────┬──────────────────────┤
│          │                          │                      │
│ SIDEBAR  │ CHAT PANEL              │ REMOTE DESKTOP       │
│ 204px    │                          │                      │
│          │ ┌──────────────────────┐ │ ┌──────────────────┐ │
│ ThisWeek │ │ let's build an       │ │ │  wallpaper       │ │
│ Persona  │ │ onboarding flow...   │ │ │  background      │ │
│ End-to-  │ └──────────────────────┘ │ │                  │ │
│ end test │  [Composer 2.5 ▼] [↑]   │ │  ▲ Take control  │ │
│          │                          │ │  (on hover)      │ │
│ ThisMonth│  Add a follow up...      │ └──────────────────┘ │
│ Migrate  │                          │                      │
│ Rewrite  │                          │ [Git][Desktop][Term] │
│ Add      │                          │                      │
│ Port     │                          │                      │
│ Build    │                          │                      │
└──────────┴──────────────────────────┴──────────────────────┘
```

**Sidebar (204px fixed):**
- Logo header (small Cursor icon SVG)
- "This Week" section — 2 agent rows
- "This Month" section — 5 agent rows
- Each row: status dot + name (truncated with CSS mask: `mask-image:linear-gradient(to right, black 80%, transparent 100%)`)
- Active row has `bg-theme-card-hover-hex` and blue status dot
- Hover row: `hover:bg-theme-card-hover-hex/60`

**Chat panel (flexible):**
- Sticky header: "Persona onboarding flow" (font-medium)
- User message bubble: `bg-theme-card-02-hex rounded-[var(--radius-lg)] border px-2 py-2.5`
- Agent response area: conversation turn cards
- Empty space with fade gradient at scroll boundary

**Right panel (tabs):**
```html
<button type="button" aria-pressed="true"
    class="cursor-pointer rounded-full px-2 py-0.5 transition-colors
           bg-theme-card-03-hex text-theme-text">
  Desktop
</button>
<button type="button" aria-pressed="false"
    class="cursor-pointer rounded-full px-2 py-0.5 transition-colors
           text-theme-text-ter opacity-40 hover:text-theme-text hover:opacity-100">
  Terminal
</button>
```

Tab set: `Git`, `Desktop` (active), `Terminal`, `Files`, with expand button.

Desktop content: Wallpaper image with "Take control" overlay:
```html
<div class="absolute inset-0 z-25 flex cursor-pointer items-center justify-center">
  <div class="pointer-events-none flex items-center gap-1.5 rounded-full bg-black/50
              px-2.5 py-1.5 text-[12px] font-medium text-white backdrop-blur-[8px]
              transition-all scale-95 opacity-0 group-hover/desktop:scale-110
              group-hover/desktop:opacity-100">
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" class="-scale-x-100">
      <path d="M7.69329 6.51758..." fill="white"/>
    </svg>
    Take control
  </div>
</div>
```

### 11.6 Mobile Phone Frame

Used on `/mobile` page. Realistic iPhone mockup:

```html
<div class="relative h-[730px] w-full">
  <div class="absolute top-1/2 left-[calc(50%-150px)] -translate-y-1/2"
       style="width:300px; height:650px">

    <!-- Side buttons -->
    <div style="right:-3px; top:120px; height:42px; width:4px; border-radius:2px;
                background:linear-gradient(to right, #1c1c1e, #2c2c2e)"></div> <!-- power -->
    <div style="left:-3px; top:75px; height:20px; width:4px; border-radius:2px;
                background:linear-gradient(to left, #1c1c1e, #2c2c2e)"></div>  <!-- vol up -->
    <div style="left:-3px; top:105px; height:36px; width:4px; border-radius:2px;
                background:linear-gradient(to left, #1c1c1e, #2c2c2e)"></div> <!-- vol down -->
    <div style="left:-3px; top:150px; height:36px; width:4px; border-radius:2px;
                background:linear-gradient(to left, #1c1c1e, #2c2c2e)"></div> <!-- silent -->

    <!-- Phone body -->
    <div style="border-radius:44px; clip-path:inset(0 round 44px);
                contain:paint; padding:4px; background-color:#3a3a3c">
      <div class="bg-theme-product-editor border-theme-border relative h-full w-full overflow-hidden border"
           style="border-radius:40px; clip-path:inset(0 round 40px);">

        <!-- Notch -->
        <div class="absolute left-1/2 z-50 -translate-x-1/2 rounded-full bg-black"
             style="top:8px; width:96px; height:28px"></div>

        <!-- Screen content (iOS app UI) -->
      </div>
    </div>
  </div>
</div>
```

### 11.7 Bugbot GitHub PR Demo

Simulates a GitHub pull request review with code diff:

```
┌───────────────────────────────────────────────────────────┐
│ ● ● ●                              GitHub Pull Request    │
├───────────────────────────────────────────────────────────┤
│                                                           │
│  [cursor icon]  cursor  [bot]  reviewed 1 hour ago        │
│                                                           │
│  ┌─────────────────────────────────────────────────────┐  │
│  │ src/waymo/planner/route.ts                         │  │
│  │  4  const DEFAULT_ROUTE_OPTIONS = { maxSpeed:... };  │  │
│  │  5  export function planWaymoRoute(dest, opt) {    │  │
│  │  6 -  return planner.compute({...DEFAULT...});     │  │
│  │  6 +  return planner.compute(Object.assign(...));  │  │
│  │  7  }                                               │  │
│  └─────────────────────────────────────────────────────┘  │
│                                                           │
│  Route settings leak between riders                        │
│  Using Object.assign mutates the shared                    │
│  DEFAULT_ROUTE_OPTIONS object in place...                  │
│                                                           │
│  ❤️ 3                                                      │
└───────────────────────────────────────────────────────────┘
```

**Bot header:**
```html
<div class="flex items-baseline gap-1.5" style="font-size:13px">
  <span class="text-theme-text font-semibold">cursor</span>
  <span class="text-[10px] text-theme-text-ter/70 border-theme-border-02 rounded-full border px-1.5 py-0.5 leading-tight">bot</span>
  <span class="text-theme-text-ter/60">reviewed 1 hour ago</span>
</div>
```

**Diff lines:**
```html
<div class="flex">
  <!-- Line number -->
  <div class="w-8 min-w-[2rem] px-1 py-0.5 text-right select-none text-theme-text-ter/40 flex-shrink-0 tabular-nums"
       style="background:transparent">6</div>
  <!-- +/- indicator -->
  <div class="w-6 px-1 py-0.5 text-center select-none flex-shrink-0"
       style="color:var(--color-theme-product-ansi-red)">-</div>
  <!-- Code content -->
  <div class="flex-1 pl-1 pr-3 py-0.5 whitespace-pre min-w-0"
       style="background:var(--color-theme-product-removed-line-background);
              color:var(--color-theme-product-ansi-red)">
    return planner.compute({...DEFAULT_ROUTE_OPTIONS, ...options});
  </div>
</div>
<div class="flex">
  <div class="w-8 ... tabular-nums">6</div>
  <div class="w-6 ..." style="color:var(--color-theme-product-ansi-green)">+</div>
  <div class="flex-1 ..."
       style="background:var(--color-theme-product-line-inserted-line-background);
              color:var(--color-theme-product-ansi-green)">
    return planner.compute(Object.assign(DEFAULT_ROUTE_OPTIONS, options));
  </div>
</div>
```

**Bug comment:**
```html
<h4 class="text-theme-text font-semibold text-[15px] leading-snug mb-1.5">
  Route settings leak between riders
</h4>
<p class="text-[13px] text-theme-text leading-relaxed">
  Using <code class="px-1 py-0.5 rounded bg-theme-card-02-hex text-[12px] font-berkeley-mono">
  Object.assign</code> mutates the shared
  <code class="px-1 py-0.5 rounded bg-theme-card-02-hex text-[12px] font-berkeley-mono">
  DEFAULT_ROUTE_OPTIONS</code> object in place...
</p>
```

**Reaction button (with animated number):**
```html
<button class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full
              bg-theme-card-02-hex border border-theme-border-02 text-[12px]
              hover:bg-theme-card-03-hex hover:border-theme-border-02-5
              active:scale-95 cursor-pointer transition-all">
  <span>❤️</span>
  <span class="text-theme-text-ter tabular-nums">
    <number-flow-react><template shadowroot="open">3</template></number-flow-react>
  </span>
</button>
```

`<number-flow-react>` is a web component with Shadow DOM that animates number transitions.

---

## 12. Homepage (/) — Full Section-by-Section Breakdown

### 12.1 Hero Section

```
┌─────────────────────────────────────────────────────────┐
│  Cursor is your coding agent for building ambitious     │
│  software.                                              │
│                                                         │
│  [Download for macOS ⤓]  [Request a demo →]             │
│                                                         │
│  ┌─────────────────────────────────────────────────────┐│
│  │  Interactive Demo: Cursor Desktop                   ││
│  │  - Agent sidebar with tasks                         ││
│  │  - Browser preview showing Acme Labs site            ││
│  │  - Real-time demo content                           ││
│  └─────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────┘
```

```html
<section class="section bg-theme-bg text-theme-text">
  <div class="container">
    <div class="text-left mb-v2.5 max-w-prose">
      <h1 class="type-md-lg text-balance mb-v1">
        Cursor is your coding agent for building ambitious software.
      </h1>
      <div class="flex justify-start gap-x-g1 items-center">
        <div>
          <div class="hidden items-center md:flex">
            <a class="btn" href="/download">Download for macOS<div class="btn-icon"><span class="icon-glyph-08">⤓</span></div></a>
          </div>
          <div class="flex items-center md:hidden">
            <a class="btn" href="/login">Get started<div class="btn-icon"><span>→</span></div></a>
          </div>
        </div>
        <div class="hidden md:block">
          <a class="btn btn--secondary" href="/contact-sales?source=hero_request_demo">Request a demo<div class="btn-icon"><span>→</span></div></a>
        </div>
      </div>
    </div>
    <!-- Interactive Demo -->
    ...
  </div>
</section>
```

### 12.2 Research Timeline Section

```
┌─────────────────────────────────────────────────────────┐
│                                                         │
│  2026  Secure codebase indexing            Published     │
│  2026  Semantic search                     Published     │
│  2025  Reinforcement learning              Published     │
│  2024  Shadow workspaces                   Published     │
│  2024  Multi-agent collaboration           Published     │
│  2023  Context-aware completions           Published     │
│  2023  Intelligent code navigation         Published     │
│  2022  Fast inference optimization         Published     │
│  2022  Language model fine-tuning          Published     │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

Simple vertical list. Each row is: year (bold) | title | "Published" badge.

### 12.3 Feature: "Agents turn ideas into code"

```
┌─────────────────────────────────────────────────────────┐
│  Agents turn ideas into code                            │
│  Accelerate development by handing off tasks to Cursor, │
│  while you focus on making decisions.                   │
│  [Learn about agentic development →]                    │
│                                                         │
│  ┌─────────────────────────────────────────────────────┐│
│  │  Demo: Plan mode with "Mission Control"             ││
│  │  - feature-prd.md, presence.ts open                 ││
│  │  - Plan markdown with task list                     ││
│  │  - Composer 2.5 Build tab                           ││
│  └─────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────┘
```

### 12.4 Feature: "Works autonomously, runs in parallel"

```
┌─────────────────────────────────────────────────────────┐
│  Works autonomously, runs in parallel                    │
│  Agents use their own computers to build, test, and      │
│  demo features end to end for you to review.             │
│  [Learn about cloud agents →]                            │
│                                                         │
│  ┌─────────────────────────────────────────────────────┐│
│  │  Demo: "Acme Research Dashboard"                    ││
│  │  - Agent explored 12 files, 4 searches              ││
│  │  - Worked for 14m 22s                               ││
│  │  - Video recording thumbnail                        ││
│  │  - Agent: Opus 5                                    ││
│  └─────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────┘
```

### 12.5 Feature: "In every tool, at every step"

```
┌─────────────────────────────────────────────────────────┐
│  In every tool, at every step                            │
│  Cursor runs in your terminal, collaborates in Slack,    │
│  and reviews PRs in GitHub.                              │
│                                                         │
│  curl https://cursor.com/install -fsS | bash             │
│                                                         │
│  ┌──────────────────────┐  ┌──────────────────────────┐ │
│  │  CLI terminal demo   │  │  Slack integration demo  │ │
│  └──────────────────────┘  └──────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
```

### 12.6 Feature: "Automate repetitive work"

```
┌─────────────────────────────────────────────────────────┐
│  Automate repetitive work                                │
│  Set up always-on agents that run on schedules or        │
│  triggers to build, maintain, and fix your software.     │
│  [Learn about Automations →]                             │
│                                                         │
│  ┌─────────────────────────────────────────────────────┐│
│  │  Demo: Automation Builder                           ││
│  │  - Name: "Fix CI failures on main"                  ││
│  │  - Site: cursor.com, branch: main                   ││
│  │  - Triggers: [Add trigger] (empty state)            ││
│  │  - Instructions textarea with placeholder           ││
│  │  - Composer 2.5 model selector                      ││
│  │  - Tools: [Add Tool or MCP] (empty state)           ││
│  └─────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────┘
```

### 12.7 Testimonials Section

6 quote cards. Each:
```html
<blockquote>
  <p>"Quote text..."</p>
  <footer>
    <img src="/marketing-static/_next/image?url=assets/avatars/avatar.png&w=96&q=70"
         width="96" height="96" alt="Name" />
    <cite>Name</cite>
    <span>Title, Company</span>
  </footer>
</blockquote>
```

Quotes from:
1. Diana Hu — General Partner, Y Combinator
2. Jensen Huang — President & CEO, NVIDIA
3. Andrej Karpathy — CEO, Eureka Labs
4. Patrick Collison — Co-Founder & CEO, Stripe
5. shadcn — Creator of shadcn/ui
6. Greg Brockman — President, OpenAI

### 12.8 "Stay on the frontier" — Model Selector

```
┌─────────────────────────────────────────────────────────┐
│  Stay on the frontier                                    │
│  Use the best model for every task                       │
│  [Explore models ↗]                                     │
│                                                         │
│  ┌──────────────┐  ┌───────────┐  ┌───────────┐         │
│  │ Composer 2.5 │  │GPT-5.6 Sol│  │  Opus 5   │         │
│  ├──────────────┤  ├───────────┤  ├───────────┤         │
│  │Gemini 3.1 Pro│  │ Grok 4.5  │  │           │         │
│  └──────────────┘  └───────────┘  └───────────┘         │
│                                                         │
│  [Agent mode selector: Auto, Composer, GPT, Opus, ...]  │
└─────────────────────────────────────────────────────────┘
```

### 12.9 Repo List Section

```
┌─────────────────────────────────────────────────────────┐
│  Build with autonomous agents                            │
│  [Learn about cloud agents ↗]                            │
│                                                         │
│  All Repos:                                              │
│  Fix sign-in redirect on iOS       Working · cursor/mob  │
│  Add rate limits to public routes  Working · cursor/api  │
│  Cache repository search results   Working · cursor/web  │
│  Investigate flaky CI shard        Working · cursor/infr │
│  Retry failed billing webhooks     Working · cursor/back │
│  Polish usage chart loading state  Working · cursor/dash │
└─────────────────────────────────────────────────────────┘
```

Each row: task name (truncated) | status badge | repo name

### 12.10 Enterprise Section

```
┌─────────────────────────────────────────────────────────┐
│  Develop enduring software                               │
│  Trusted by over half of the Fortune 500 to accelerate   │
│  development, securely and at scale.                     │
│  [Explore enterprise →]                                  │
│                                                         │
│  ┌─────────────────────────────────────────────────────┐│
│  │  Full-width team photo                              ││
│  └─────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────┘
```

### 12.11 Changelog Preview

4 links:
```html
<a href="/changelog/router">Jul 22, 2026 · Cursor Router</a>
<a href="/changelog/slack-improvements">Jul 17, 2026 · Improvements to Cursor in Slack</a>
<a href="/changelog/side-chat">3.11 · Jul 10, 2026 · Side Chats and Conversation Search</a>
<a href="/changelog/team-marketplace-updates">3.10 · Jun 30, 2026 · MCPs and Organizations in Team Marketplaces</a>
```

### 12.12 Blog Preview

4 article cards with thumbnail, category, date, title, author info.

### 12.13 Trust Bar (Logos)

```
┌─────────────────────────────────────────────────────────┐
│  Trusted every day by teams that build world-class       │
│  software                                                │
│                                                         │
│  [Mercor logo]  [more logos...]                         │
└─────────────────────────────────────────────────────────┘
```

Each logo has light/dark variants.

---

## 13. Agents Page (/product) — Full Breakdown

### 13.1 Hero

```
┌─────────────────────────────────────────────────────────┐
│  Agents / Turn ideas into code                           │
│  Delegate implementation to focus on higher-level        │
│  direction.                                              │
│                                                         │
│  [Download for macOS ⤓]  [Try mobile agent →]           │
│                                                         │
│  ┌─────────────────────────────────────────────────────┐│
│  │  IDE demo with agent sidebar + editor + chat        ││
│  └─────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────┘
```

Breadcrumb: "1. Agents"

### 13.2 Platform Cards

3 horizontal cards:
- **Desktop** — "Manual to agentic coding, in one familiar editor." [Download →]
- **CLI** — "Run agents in any terminal, script, or editor." [Install →]
- **Other Surfaces** — "Start agents from GitHub, Slack, Linear, JetBrains..." [Add to Slack ↗]

Each with small inline demo.

### 13.3 Web & Mobile

Agent dashboard preview with "Today" and "This Week" groupings showing real task data.

### 13.4 Feature Grid

3-column: **Multiple models** (subagent visual), **Team rules**, **Fast codebase search**

### 13.5 Lifecycle Section

3 cards: **Plan**, **Design**, **Debug** — each with interactive mini-demo.

### 13.6 Tool Grid

3×2 grid: **Terminal**, **Add context**, **Git & checkpoints**

### 13.7 Extension Section

3-column: **Plugins**, **Skills**, **MCP**

### 13.8 Testimonials + Blog + Changelog + Footer

Same patterns as homepage.

---

## 14. Cloud Page (/cloud) — Full Breakdown

### 14.1 Hero

```
┌─────────────────────────────────────────────────────────┐
│  Cloud (breadcrumb)                                     │
│                                                         │
│  The next level of autonomy                             │
│  Cloud agents control their own computers to build      │
│  ambitious software.                                    │
│                                                         │
│  [Try cloud agents →]                                   │
│                                                         │
│  ┌─────────────────────────────────────────────────────┐│
│  │  3-panel demo (sidebar | chat | remote desktop)     ││
│  └─────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────┘
```

Structured data: `<script type="application/ld+json">` with SoftwareApplication schema.

---

## 15. Mobile Page (/mobile) — Full Breakdown

### 15.1 Hero (2-column)

```
┌─────────────────────────────────────────────────────────┐
│  Mobile (breadcrumb — hidden on this page)               │
│                                                         │
│  ┌──────────────────────┐ ┌──────────────────────────┐  │
│  │ Build from anywhere  │ │  ┌────────────────────┐   │  │
│  │                      │ │  │  iPhone Frame      │   │  │
│  │ Work with Cursor on  │ │  │  (300×650)         │   │  │
│  │ the go from the      │ │  │                    │   │  │
│  │ native mobile app    │ │  │  iOS app screen    │   │  │
│  │ on iOS. (PWA)        │ │  │  shown inside      │   │  │
│  │                      │ │  └────────────────────┘   │  │
│  │ [iOS] or QR code     │ │                           │  │
│  └──────────────────────┘ └──────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

### 15.2 Device Detection

Two states:
```html
<!-- On iOS: direct App Store button -->
<div class="mobile-ios-only">
  <a class="btn btn--leading-icon" href="https://apps.apple.com/app/cursor/id6767085653">
    <svg><!-- Apple logo --></svg><span>iOS</span>
  </a>
</div>

<!-- On other devices: QR code + App Store link -->
<div class="mobile-non-ios-only">
  <a href="https://apps.apple.com/..." class="mobile-app-qr-link">
    <img src="qr-code-mobile-final.png" width="150" height="150" />
  </a>
  <a class="btn btn--leading-icon w-[140px]" href="...">
    <svg><!-- Apple logo --></svg><span>iOS</span>
  </a>
</div>
```

### 15.3 Feature Sections

Each section pairs a description with either a screenshot or Mux video:
1. **Cloud agents on mobile** — Video (4:3). "Open the Cursor mobile app..."
2. **Remote Control** — Screenshot. "Take an agent you're running on your computer..."
3. **Live Activities and push notifications** — Video. "Track the status..."
4. **Artifacts and SCM** — Video. "Review demos, screenshots, logs..."

---

## 16. Automations Page (/automate) — Full Breakdown

### 16.1 Hero

```
┌─────────────────────────────────────────────────────────┐
│  Automate (breadcrumb)                                  │
│                                                         │
│  Automate away the busywork                             │
│  Set up always-on agents to build, maintain, and        │
│  fix your software automatically.                       │
│                                                         │
│  [View docs →]                                          │
│                                                         │
│  ┌─────────────────────────────────────────────────────┐│
│  │  Automation Builder Demo                            ││
│  │  - "Fix CI failures on main"                        ││
│  │  - Status: Inactive                                 ││
│  │  - Site: cursor.com, branch: main                   ││
│  │  - Triggers: [Add trigger] (dashed border)          ││
│  │  - Instruction area: placeholder text               ││
│  │  - Composer 2.5 ▼                                   ││
│  │  - Tools: [Add Tool or MCP] (dashed border)         ││
│  └─────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────┘
```

The trigger button style:
```html
<button class="flex items-center gap-2 w-full text-left border border-dashed
               border-theme-border-02 rounded-lg px-3 py-2.5
               text-theme-text-sec hover:text-theme-text hover:border-theme-text
               transition-colors cursor-pointer">
  <span class="text-lg leading-none">+</span>
  <span class="type-product-base">Add trigger</span>
</button>
```

---

## 17. CLI Page (/cli) — Full Breakdown

### 17.1 Hero

```
┌─────────────────────────────────────────────────────────┐
│  CLI (breadcrumb)                                       │
│                                                         │
│  An agent in every terminal                             │
│  Launch Cursor agents from the command line, or         │
│  connect your terminal to Cursor's cloud.               │
│                                                         │
│  [Install →]  [Read docs →]                             │
│                                                         │
│  ┌─────────────────────────────────────────────────────┐│
│  │  Terminal Demo                                      ││
│  │  ➜ cursor agent                                     ││
│  │  Cursor Agent ~/cursor/cursor-web · main            ││
│  │  → Plan, search, build anything                     ││
│  │  GPT-5.6 Sol · Extra High · Fast                    ││
│  │  / commands · @ files · ! shell                     ││
│  │  (cursor blinks)                                    ││
│  └─────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────┘
```

Terminal prompt style:
```html
<div class="flex items-center gap-1.5">
  <span class="text-theme-product-ansi-green">➜</span>
  <span class="text-theme-text font-semibold">cursor</span>
  <span class="text-theme-text">agent</span>
</div>
```

---

## 18. Bugbot Page (/bugbot) — Full Breakdown

### 18.1 Hero

```
┌─────────────────────────────────────────────────────────┐
│  Bugbot (breadcrumb)                                    │
│                                                         │
│  AI code review that catches real bugs                  │
│  Bugbot detects the hardest logic bugs with a low       │
│  false positive rate.                                   │
│                                                         │
│  [Try Bugbot for free →]                                │
│                                                         │
│  ┌─────────────────────────────────────────────────────┐│
│  │  GitHub PR Demo (680×475)                           ││
│  │  - "Route settings leak between riders"             ││
│  │  - Diff view with +/- lines                         ││
│  │  - cursor bot avatar + "reviewed 1 hour ago"       ││
│  │  - Bug description with inline code                 ││
│  │  - ❤️ 3 reaction button                              ││
│  └─────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────┘
```

### 18.2 FAQ Section (FAQPage Schema)

4 Q&A items with JSON-LD structured data.

---

## 19. Changelog Page (/changelog) — Full Breakdown

### 19.1 Layout

```
┌─────────────────────────────────────────────────────────────┐
│  Changelog                                                   │
│                                                              │
│  ┌──────────┬──────────────────────────────────────────────┐  │
│  │          │                                              │  │
│  │ Jul 22   │  Cursor Router                               │  │
│  │ 2026     │  Auto mode is now powered by Cursor Router.  │  │
│  │          │  [Mux video 16:9]                             │  │
│  │ (sticky) │  ## Optimization modes                       │  │
│  │          │  Select Auto, then choose how the router...   │  │
│  │          │  - **Intelligence:** Frontier quality...      │  │
│  │          │  [Mux video 16:9]                             │  │
│  │          │  ## Admin controls                            │  │
│  │          │  [Screenshot 800×450]                         │  │
│  │          │  ▼ Improvements (accordion)                   │  │
│  │          ├──────────────────────────────────────────────┤  │
│  │ Jul 17   │  Improvements to Cursor in Slack             │  │
│  │ 2026     │  ...                                         │  │
│  └──────────┴──────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### 19.2 Version Labels

```html
<span class="label">3.11</span>
```

Shown before the date on desktop, inline on mobile.

### 19.3 Date Layout

Desktop (xl+):
```html
<div class="col-span-full xl:col-end-7">
  <p class="text-theme-text-sec sticky top-[var(--site-sticky-top)] left-[-1px] inline-flex items-center">
    <a href="/changelog/router"><time>Jul 22, 2026</time></a>
    <span class="xl:hidden"> · </span>
    <a class="text-theme-text-sec xl:hidden" href="/changelog">Changelog</a>
  </p>
</div>
```

### 19.4 Article Divider

```css
.pb-v5.mb-v5.border-theme-border-02.border-b
```
Each article separated by a bottom border.

---

## 20. Blog Page (/blog)

### 20.1 Blog Card

```html
<article>
  <div class="media-border-container overflow-hidden">
    <img alt="..." loading="lazy" width="800" height="450" decoding="async"
         class="transition-opacity duration-[220ms] ease-[var(--ease-out-spring)]
                will-change-[opacity] opacity-0" />
  </div>
  <p class="text-theme-text-sec">Research · Jul 8, 2026</p>
  <h3 class="type-base font-semibold">
    <a href="/blog/grok-4-5">Introducing Grok 4.5</a>
  </h3>
  <p class="text-theme-text-sec type-sm">Cursor Team · 3 min read</p>
</article>
```

---

## 21. Pricing Page (/pricing)

Standard SaaS pricing page:
- Plan comparison table
- Plan name, price, key features
- CTA per plan tier
- Hobby (Free), Pro ($20/mo), Pro+ ($60/mo), Ultra ($200/mo), Teams ($40/user/mo), Bugbot ($40/user/mo add-on)

---

## 22. Enterprise Page (/enterprise)

Enterprise feature page covering:
- Security & compliance details
- SOC 2 certification
- Private deployment (on-prem, private cloud, Kubernetes, Docker)
- RBAC, SSO, audit logs
- Custom contracts and support tiers

---

## 23. Animation & Transition System

### 23.1 CSS Variables

```css
--duration: var(--transition-duration, 200ms);
--ease-out-spring: cubic-bezier(...spring values...);
```

### 23.2 Complete Transition Catalog

| Context | CSS | Timing | Trigger |
|---|---|---|---|
| **Mobile nav** | `transition-opacity` | `var(--duration) var(--ease-out-spring)` | Hamburger click |
| **Demo hover button** | `opacity-0 group-hover:opacity-100` | `duration-200` | Hover on demo group |
| **Image load** | `transition-opacity opacity-0 → opacity-1` | `220ms ease-[var(--ease-out-spring)]` | Image load event |
| **Cloud panel resize** | `transition: flex-grow 200ms ease-out, min-width 200ms ease-out, opacity 150ms ease-out 50ms` | 150–200ms | Panel toggle |
| **Demo dialog** | `transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)` | 300ms | Scroll/resize |
| **Button active** | `active:scale-95` | Instant | Click |
| **Reaction hover** | `transition-all` | Fast | Hover in/out |
| **Nav hover** | `transition-colors` | Standard | Hover |
| **Sidebar row hover** | `transition-colors` | Standard | Hover |
| **Accordion expand** | Radix UI spring animation | ~300ms | Click trigger |
| **Cloud agent list** | `transition-all group-hover:scale-105` | Fast | Hover on row |

### 23.3 Custom Keyframes

Defined per-section in `<style>` tags within the demo:

```css
@keyframes fadeIn {
  from { opacity: 0 }
  to { opacity: 1 }
}
@keyframes fadeSlideUp {
  from { opacity: 0; transform: translateY(2px) }
  to { opacity: 1; transform: translateY(0) }
}
@keyframes fadeSlideRight {
  from { opacity: 0; transform: translateX(-2px) }
  to { opacity: 1; transform: translateX(0) }
}
@keyframes barGrow {
  from { transform: scaleY(0) }
  to { transform: scaleY(1) }
}
@keyframes tilePopIn {
  from { opacity: 0; transform: scale(0.7) translateY(3px) }
  to { opacity: 1; transform: scale(1) translateY(0) }
}
```

---

## 24. Responsive Design Strategy

### 24.1 Breakpoint Reference

| Name | Width | Key Layout Changes |
|---|---|---|
| **Default** | < 640px | Single column, hamburger nav, stacked, hide desktop-only |
| **sm** | ≥ 640px | Minor text adjustments |
| **md** | ≥ 768px | Show "Download for macOS", hide "Get started", 2-col grids |
| **lg** | ≥ 1024px | Desktop nav appears, header grid changes, multi-col cards |
| **xl** | ≥ 1280px | Changelog 24-col grid, multi-panel demos, full CTA text |
| **min-[630px]** | ≥ 630px | Show cloud right panel |

### 24.2 Element Visibility

| Element | Visible Range |
|---|---|
| Hamburger button | `< lg` (below 1024px) |
| Desktop nav | `≥ lg` (1024px+) |
| "Download for macOS" | `≥ md` (768px+) |
| "Get started" | `< md` (below 768px) |
| "Contact" (short) | `≥ lg` and `< xl` |
| "Contact sales" (full) | `≥ xl` (1280px+) |
| Changelog date sidebar | `≥ xl` |
| Changelog inline category | `< xl` |
| Cloud right panel | `≥ min-[630px]` |
| Mobile phone frame side-by-side | `≥ lg` with `lg:grid-cols-2` |
| Mobile-only content | `< lg` |
| iOS direct App Store link | iOS device only |

### 24.3 Content Adaptation

```
Hero CTA:
  Mobile:  [Get started →]
  Desktop: [Download for macOS ⤓]  [Request a demo →]

Navigation:
  Mobile:  [Logo] + [hamburger] + [Sign in, Contact, Download]
  Desktop: [Logo] + [centered nav] + [Sign in, Contact (short), Download]
  xl+:     [Logo] + [centered nav] + [Sign in, Contact sales (full), Download]

Demo padding:
  Mobile (≤767px):   --demo-pad: 16px
  Desktop (≥768px):  --demo-pad: 32px

Changelog:
  Mobile:  [Date · Changelog] [Content] (stacked, date inline)
  Desktop: [Date (sticky left 25%)] [Content (centered 50%)] (side by side)

Cloud demo:
  <630px:  2 panels (sidebar + chat, no remote desktop)
  ≥630px:  3 panels (sidebar + chat + remote desktop)
```

---

## 25. Accessibility

### 25.1 ARIA & Semantic Features

| Feature | Implementation |
|---|---|
| **Skip navigation** | `<a href="#main" class="skipnav btn btn--sm">` — first focusable |
| **Screen reader only** | `.sr-only` class for icon-only content |
| **Semantic landmarks** | `<header>`, `<main id="main">`, `<nav role="navigation">`, `<article>`, `<section>`, `<footer>`, `<ol>`, `<ul>` |
| **ARIA labels** | `aria-label` on: hamburger, close, send, settings, expand, nav dropdowns |
| **ARIA expanded** | `aria-expanded="false"` on dropdowns and accordions |
| **ARIA live** | `aria-live="polite"` on dynamic demo content |
| **ARIA current** | `aria-current="page"` on breadcrumb |
| **ARIA hidden** | `aria-hidden="true"` on decorative SVG icons, button arrow icons |
| **Tab panels** | `role="tabpanel"`, `aria-labelledby="tab-..."` |
| **Accordion** | Radix UI Accordion with ARIA attributes |
| **Tab roles** | `role="tab"`, `role="tablist"` in pill navigation |

### 25.2 Focus Management

- `focus-visible:focus-visible` ring on all interactive elements (keyboard-only focus indication)
- Mobile nav: focus trapped inside overlay when open, Close button focusable
- Hamburger: anonymous `after:content-['']` with `inset-[-0.5rem]` extends hit area
- Skip nav: first focusable element, visible only on Tab focus

### 25.3 Color & Contrast

- All text meets WCAG AA on both themes
- `text-theme-text-sec` at ~60% opacity passes on the themed backgrounds
- `text-theme-text-ter` at ~40% opacity is used for low-importance content only
- Hover states increase contrast (`hover:text-theme-text`, `hover:opacity-100`)

### 25.4 Touch Targets

- Hamburger: `after:inset-[-0.5rem]` — extends beyond visible 24px icon
- Mobile nav items: `py-v3/12` vertical padding
- All buttons designed with minimum 44px touch target

---

## 26. Iconography

### 26.1 Custom Icon Font

```css
@font-face {
  font-family: 'CursorIcons16';
  src: url('/marketing-static/fonts/cursor-icons-16.woff2') format('woff2');
  font-weight: normal;
  font-style: normal;
  font-display: block;
}
```

Glyphs observed:
| Unicode | Visual | Size Used | Context |
|---|---|---|---|
| `` | Lock | 12px | URL bar — secure connection |
| `` | Chevron | 12px | URL bar — dropdown |
| `` | Live/activity | 14px | "Live Telemetry Pipeline" icon |
| `` | Check/circle | 14px | "Zero-Downtime Deploys" icon |
| `` | Shield/security | 14px | "Binary Protocol Parser" icon |

### 26.2 Inline SVG Icons

| Icon | Dimensions | Usage |
|---|---|---|
| **Hamburger** | 24×24 | Mobile nav trigger |
| **Close (X)** | 24×24 | Mobile nav close, modals |
| **Arrow left** | 14×14 | Browser back nav |
| **Arrow right** | 14×14 | Browser forward nav |
| **Refresh** | 14×14 | Browser reload |
| **Send** | 12×12 | Chat send button |
| **Settings (kebab)** | 18×18 | Window menu |
| **Checkmark circle** | 16×16 | Task completion indicator |
| **Spinner/sun** | 16×16 | In-progress tasks |
| **External link** | inline | ↗ marker on external links |
| **Apple logo** | 1.15em | App Store button |
| **Cursor logo** | 20×22 | Cloud sidebar header |

### 26.3 Glyph Classes

| Class | Glyph | Usage |
|---|---|---|
| `icon-glyph-08` | ⤓ | Download button icon |
| `icon-glyph-09` | ↓ | Dropdown caret (rotates on open) |
| `icon-glyph-11` | ↓/↑ | Accordion toggle (swap on open) |

---

## 27. Imagery & Media

### 27.1 Wallpaper Art

Custom painted landscape images across sections:

| Image | Filename | Used On |
|---|---|---|
| Hero city | `asset-cc24ca462279ca23250c.jpg` | Homepage hero, /product, /automate |
| Cloud agents | `cloud-agents-2.webp` | /cloud remote desktop |
| Bugbot | `asset-00a586c62c8782e65c0a.jpg` | /bugbot hero |
| Internal brand | `internal-brand-023-3291bb4c.jpg` | /automate section |
| Desktop wallpaper | `cursor-wallpaper.png` | Homepage demo preview |

### 27.2 Screenshots

- Standard size: 800×450px
- Format: WebP (via next/image automatic)
- Styled with `media-border-container` for rounded border + shadow
- Loading: `loading="lazy"` with fade transition

### 27.3 Video (Mux)

- Hosted at `image.mux.com/{PLAYBACK_ID}/thumbnail.jpg?time=0`
- Aspect ratios: 16:9 (standard), 4:3 (mobile demos)
- Poster background: `var(--theme-bg-sec, #1a1a1a)`
- Controls: custom player via `media-controller`

### 27.4 Avatars

| Size | Usage |
|---|---|
| 96×96 | Testimonial quotes |
| 48×48 | Blog authors |
| 32×32 | Producer icons, bot badges |

### 27.5 Logos (Customer Trust Bar)

Each customer logo has light theme + dark theme variants, served via `<picture>` or CSS:

```html
<img src="mercor.svg" class="block dark:hidden" />
<img src="mercor-dark.svg" class="hidden dark:block" />
```

---

## 28. Internationalization

10 locales via URL sub-paths:
```
/en-US/ (default, prefix optional)
/cn/  (Chinese Simplified)
/ja/  (Japanese)
/zh-Hant/  (Chinese Traditional)
/es/  (Spanish)
/fr/  (French)
/pt-BR/  (Portuguese Brazil)
/ko/  (Korean)
/de/  (German)
/hi/  (Hindi)
```

Each page includes:
```html
<link rel="alternate" hreflang="en-US" href="https://cursor.com/changelog" />
<link rel="alternate" hreflang="zh" href="https://cursor.com/cn/changelog" />
<!-- ... etc -->
```

Language switcher: Footer dropdown.

---

## 29. CSS Architecture

### 29.1 Layer Composition

1. **Tailwind CSS** — ~90% of styling via utility classes
2. **CSS Modules** — Component-scoped for navigation, demos, cards, fonts
3. **CSS Custom Properties** — Theming tokens, component variables
4. **Inline styles** — Dynamic values (positioning, transforms, background colors)

### 29.2 Class Naming Conventions

| Pattern | Example | Origin |
|---|---|---|
| BEM-like | `nav__btn`, `nav__sub-nav`, `nav__sub-nav__link__icon` | CSS Module |
| Variant suffix | `btn--primary`, `btn--sm`, `card--flyout` | Tailwind/CSS |
| State prefix | `group-hover:opacity-100`, `focus-visible:`, `data-[state=open]:`, `active:scale-95` | Tailwind |
| Component prefix | `agent-sidebar__row`, `nav-sm-item`, `skipnav`, `media-border-container` | CSS Module |
| Responsive prefix | `lg:grid-cols-3`, `max-xl:mx-auto`, `xl:col-start-7` | Tailwind |
| Theme prefix | `dark:hidden`, `light:opacity-100` | Tailwind |
| Product prefix | `type-product-base`, `text-theme-product-ansi-green` | Design system |

### 29.3 Key CSS Variables

```css
/* Layout */
--site-header-height
--site-sticky-top
--demo-pad: 32px / 16px

/* Colors */
--color-theme-bg
--color-theme-text
--color-theme-text-sec
--color-theme-text-ter
--color-theme-border-02
--color-theme-card
--color-theme-card-02
--color-theme-card-02-hex
--color-theme-card-03-hex
--color-theme-card-04-hex
--color-theme-card-hover-hex
--color-theme-product-chrome
--color-theme-product-editor
--color-theme-product-ansi-green
--color-theme-product-ansi-red
--color-theme-product-removed-line-background
--color-theme-product-line-inserted-line-background

/* Animation */
--ease-out-spring
--duration

/* Borders */
--radius-lg

/* Shadows */
--shadow-flyout

/* Media layers */
--layered-media-bg-light
--layered-media-bg-dark
```

---

*Document compiled July 2026. Based on live analysis of cursor.com across all public pages: `/`, `/product`, `/cloud`, `/mobile`, `/automate`, `/cli`, `/bugbot`, `/changelog`, `/blog`, `/pricing`, `/enterprise`. HTML source, CSS classes, inline styles, and DOM hierarchy extracted from production build `dpl_A1BSevZK2SmRSGCobe86ERx7BfJp`.*
