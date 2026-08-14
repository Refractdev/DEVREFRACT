# Copy brief — Refract marketing site (live IA)

**What Refract is:** an app that refactors AI-generated code — and keeps that code production-ready.

Not a GitHub App. GitHub is how you connect repositories. Never lead with that. Never say “Refract is a GitHub App.”

**Brand:** Refract  
**If GitHub’s own screen shows a name:** DevRefract (don’t fight GitHub’s listing; don’t use it as the consumer brand)  
**Connect GitHub:** https://github.com/apps/devrefract/installations/new  
**Contact:** refractcode@gmail.com  
**CTAs:** Get started → app `/signup` · Sign in → app `/login`

**Voice:** short, concrete. No “unlock / seamless / next-gen / pipeline / AST / immune system / GitHub App.”

If a slot is not in the product: **CUT**.

---

## 0. Global chrome

### Nav (desktop)

**Copy**

| Slot | Copy |
|------|------|
| Logo | Refract → `/` |
| Home | **CUT** (logo already goes home) |
| Features ▾ | **Keep**, items below |
| Pricing | Pricing |
| Docs | Docs |
| Sign in | Sign in → app `/login` |
| Get started | Get started → app `/signup` |

Right side: **both**.

**Features dropdown**

| Current | Title | One-line desc | Live / Soon / CUT |
|---------|--------|----------------|-------------------|
| Pipeline | Refactor | Turns AI-generated code into cleaner code. | **Live** |
| Security | Security | Warns if credentials or dangerous code show up. Does not rewrite them. | **Live** (warn only) |
| Analytics | Over time | After enough work, you can see what got cleaner. | **Live** (no vanity stats) |
| MCP + CLI | — | — | **CUT** |
| Govern | — | — | **CUT** (do not mark Soon) |

**Notes**  
True: Refract is the app. It refactors when the change is safe; you approve.  
Not true: Refract = GitHub App. Keep hash `#pipeline` if the layout needs it; the label is **Refactor**.

---

### Footer

**Copy**

**Brand line**  
The app that refactors AI-generated code.

**Product**  
Product · Pricing  
CUT: Changelog, Roadmap, Home

**Resources**  
Docs · Help · Contact  
CUT: Status, API Reference

**Connect**  
CUT: Discord, X, Instagram  
Replace with: Connect GitHub → `https://github.com/apps/devrefract/installations/new`  
(Label is **Connect GitHub**, never “Install GitHub App.”)

**Tutorials**  
**CUT** the column.

**Legal**  
© Refract. Privacy · Terms

**Stack line**  
Built for React and TypeScript.

**Notes**  
GitHub is where your code lives. It is not the product name.

---

### Default SEO

**Copy**

- **Title:** Refract — Refactor AI-generated code  
- **Description:** Refract is the app that turns code written with AI into cleaner, production-ready software you can actually maintain.  
- **OG title:** Refactor AI-generated code  
- **OG description:** AI writes the first draft. Refract makes it production-ready.

---

## 1. `/` Home

### Hero

**Copy**

- **Eyebrow:** The app that refactors AI-generated code  
- **Headline:** AI-generated code, production-ready.  
- **Subhead:** Refract reads the project, refactors the mess, and gives you cleaner code — organized, consistent, and easier to keep.  
- **Primary CTA:** Get started → app `/signup`  
- **Secondary CTA:** See how it works → `/product`  
- **Trust line:** You approve every change. Refract never rewrites your project on its own.

**Hero visual** — a real refactor the product does (`fetch` inside a component → a hook).  
File: `src/components/ProductTeaser.tsx`

**BEFORE**

```tsx
export function ProductTeaser({ productId }: { productId: string }) {
  const [title, setTitle] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/products/${productId}`)
      .then((r) => r.json())
      .then((data: { title: string }) => setTitle(data.title));
  }, [productId]);

  return <div>{title ?? "…"}</div>;
}
```

**AFTER**

```tsx
export function ProductTeaser({ productId }: { productId: string }) {
  const { title } = useProductTeaserData(productId);
  return <div>{title ?? "…"}</div>;
}

function useProductTeaserData(productId: string) {
  const [title, setTitle] = useState<string | null>(null);
  useEffect(() => {
    fetch(`/api/products/${productId}`)
      .then((r) => r.json())
      .then((data: { title: string }) => setTitle(data.title));
  }, [productId]);
  return { title };
}
```

**Notes**  
True: this is a refactor Refract can apply when it’s safe, after you approve.  
Not true: the product is “a GitHub App.” Don’t put GitHub chrome in the hero.

---

### Manifesto

**Copy**  
AI writes the code. Refract makes it production-ready.

**Notes**  
Keep. One sentence. No body.

---

### Chapter 1 `id=pipeline`

**Copy**

- **Number:** 1  
- **Title:** It refactors the draft  
- **Description:** Refract looks at the project, finds the leftovers of fast generation, and turns them into cleaner code. When the refactor is safe, you approve it. When it isn’t, you get an explanation — not a reckless rewrite.  
- **Link label:** See the product → `/product#pipeline`

**Diff** — different from hero. Real refactor: timer with no cleanup.

File: `src/components/Ticker.tsx`

**BEFORE**

```tsx
export function Ticker() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setN((x) => x + 1), 1000);
  }, []);
  return <span>{n}</span>;
}
```

**AFTER**

```tsx
export function Ticker() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setN((x) => x + 1), 1000);
    return () => clearInterval(id);
  }, []);
  return <span>{n}</span>;
}
```

**Notes**  
True: fetch-in-UI, duplicate logic, dead state, leaking effects, and similar drafts.  
Not true: “Pipeline” as a product name. Don’t explain GitHub Checks here.

---

### Chapter 2 `id=security`

**Copy**

- **Keep?** Yes, rewritten. CUT the fake CLI / gate story.  
- **Title:** We warn. We don’t rewrite secrets.  
- **Description:** If a credential or dangerous code shows up, Refract says so. It will not rotate keys or invent a fix. You handle that.  
- **Link label:** CUT  
- **Visual:** CUT the CLI.

File: `src/api/client.ts`

```ts
export const STRIPE_KEY = "sk_live_…"; // left in the file
```

Caption: **Found. Not changed. Rotate it.**

**Notes**  
True: warn-only (secrets, eval, unsafe shell, string-built SQL, weak crypto).  
Not true: auto-fix, security product, CLI.

---

### Chapter 3 `id=analytics`

**Copy**

- **Keep?** Rewrite. **CUT all numbers.**  
- **Title:** Over time, not a score  
- **Description:** After enough work, Refract can show whether the code actually got cleaner — or the mess still shipped. Until then, an honest empty state. No invented chart.  
- **Metrics:** **no numbers, only copy.** CUT −41%, “7 types”, Cursor / Copilot / Claude counts.  
- **Link label:** CUT

**Notes**  
True: history after enough completed work. No health score.  
Not true: analytics product, per-tool attribution.

---

### Chapter 4 `id=mcp`

**CUT**

**Notes**  
MCP and CLI are not in the product. Delete. Do not mark Soon.

---

### Changelog preview

**CUT**

---

### Final CTA

**Copy**

- **Headline:** Generate the code. Don’t inherit the mess.  
- **Body:** Create an account. Connect your repositories. Let Refract refactor the drafts.  
- **Primary:** Get started → app `/signup`  
- **Secondary:** See pricing → `/pricing`

**Notes**  
CUT “Every push without Refract is debt.”

**Do not add:** logo cloud, testimonials, pricing table, FAQ on home.

---

## 2. `/product`

### Meta

**Copy**

- **Title:** Product — Refract  
- **Description:** Refract is the app that refactors AI-generated code into software you can keep.  
- **OG title:** From generated code to code you can keep  
- **OG description:** Refract reads the project, refactors the mess, and only changes code when you say yes.

---

### Hero

**Copy**

- **Label:** Product  
- **Headline:** From generated code to code you can keep.  
- **Subhead:** Refract is an app that refactors what AI wrote — cleaner structure, less duplication, fewer leftovers — with you in control.  
- **Primary CTA:** Get started → app `/signup`  
- **Secondary:** See pricing → `/pricing`

**Notes**  
CUT “From messy to mergeable.” CUT “scan-on-push.” CUT any line that defines Refract as a GitHub App.

---

### Chapters

**1. `pipeline` — Keep, rewrite**  
**Title:** Refactor  
**Description:** Refract finds the drafts AI leaves behind and turns them into cleaner code. You see the change. You approve. That’s the product.  
**Visual:** Ticker before/after, or the ProductTeaser refactor. Not GitHub chrome as the hero of the chapter.

**2. `security` — Keep, rewrite**  
**Title:** Warns. Doesn’t pretend to patch.  
**Description:** Credentials and a short list of dangerous patterns are called out. No automatic rewrite.  
**Visual:** The one-line secret caption. CUT CLI.

**3. `analytics` — Keep, rewrite**  
**Title:** History when there is history  
**Description:** After enough work, you can see what was cleaned vs what still shipped messy. No score.  
**Visual:** “Not enough history yet.” No fake dashboard.

**4. `govern` — CUT**

**5. `mcp` — CUT**

---

### How you start (on this page, keep it short)

**Copy**

1. Create an account  
2. Connect GitHub and pick repositories  
3. Keep building — Refract refactors the drafts

**Notes**  
Say **Connect GitHub**. Never “install the GitHub App.”

---

### Final CTA

Reuse home final CTA.

---

## 3. `/pricing`

### Meta

**Copy**

- **Title:** Pricing — Refract  
- **Description:** Start free. Pro is the plan for people who generate software with AI and need Refract to keep it good.

---

### Hero

**Copy**

- **Headline:** Start free. Upgrade when the project needs more room.  
- **Subhead:** You’re paying for cleaner software — not for more noise.  
- **Banner:** Start free today. You won’t be charged at signup. Paid checkout is not live yet.

**Notes**  
CUT “Cheapest prices in the space.”

---

### Toggle

**Copy**

- Monthly / Yearly: **keep**  
- Annual: **2 months free** (yearly = monthly × 10)  
- Currency: **$**

---

### Plans — 3-card grid

**1. Free — $0** `/mo`  
Try Refract on a real project.

| Label | Included |
|-------|----------|
| Repositories | 2 |
| Reviews / month | 50 |
| Refactors you can approve / month | 5 |
| Results in your workflow | true |

CTA: Get started → app `/signup`  
Best for: Seeing it on your own code

**2. Pro — $24 / mo · $240 / yr**  
Badge: **Most popular**  
For people shipping a real product with AI.

| Label | Included |
|-------|----------|
| Repositories | 15 |
| Reviews / month | 400 |
| Refactors you can approve | Unlimited within the review limit |
| History over time | true |

CTA: Get started → app `/signup`

**3. Team — $149 / mo · $1,490 / yr**  
A small company generating software together.

| Label | Included |
|-------|----------|
| People | 10 |
| Repositories | 30 |
| Reviews / month | 1,000 |
| Full product as it ships today | true |

CTA: Talk to us → `mailto:refractcode@gmail.com`

**CUT from this grid:** Starter, Ultimate, Business, Scale, Enterprise custom, Early access €29.

**Do not list:** SSO, SLA, on-prem, self-host.

---

### Footnote

**Copy**  
A **review** is Refract reading a change. A **refactor** is a cleanup you approve. A **repository** is a project you connected.

---

### FAQ

**Can I pay today?**  
No card at signup. Create an account and start. Checkout is not live yet.

**What’s on Free?**  
2 repos, 50 reviews a month, 5 refactors you can approve.

**Do you charge per person on Pro?**  
No. Pro is repos + monthly reviews, not seats.

**Can I use this on a company project?**  
Yes, if you can connect that repository. Shared company billing is Team — talk to us.

**What happens when I hit a limit?**  
A clear stop. Not a silent failure dressed as success.

**Do I pay extra when nothing needs cleaning?**  
No.

**Is GitHub included?**  
No. GitHub is separate. Refract is the app.

---

## 4. `/docs`

One page.

**Copy**

**Title:** Docs  
**Intro:** Refract is the app that refactors AI-generated code. Here’s how to start.

**Quick start**

1. **Create an account**  
   Email and password. That’s Refract.

2. **Connect GitHub**  
   [Connect your repositories](https://github.com/apps/devrefract/installations/new). Pick the projects Refract should work on.

3. **Keep building**  
   Open a pull request like you already do. Refract reads the change and refactors when it can.

4. **Approve the refactor**  
   You see the change. You say yes. You still ship.

**Hub cards**

| Title | One line | URL |
|-------|----------|-----|
| Refactor | What Refract does to the code | `/product#pipeline` |
| Security | Warns. Doesn’t rewrite secrets. | `/product#security` |
| Over time | History after enough work | `/product#analytics` |

CUT cards for MCP, Govern, API, CLI.

**Help blurb**  
Stuck? [Help](/help) or email refractcode@gmail.com.

---

## 5. `/help`

**Copy**

**Title:** Help  
**Intro:** Short answers. Email refractcode@gmail.com if you’re stuck.

**What is Refract?**  
An app that refactors AI-generated code — cleaner, more organized, production-ready. You approve every change.

**Is Refract a GitHub App?**  
No. Refract is the product. You connect GitHub so it can work on your repositories.

**What languages?**  
React and TypeScript. Other stacks are not a silent yes.

**Do I sign in with GitHub?**  
No. Email and password for Refract. Then connect GitHub.

**Will it change code without me?**  
No.

**What if it can’t refactor something safely?**  
It explains. It doesn’t guess.

**Does it find secrets?**  
It can warn. It will not rotate them.

**Monorepo?**  
Yes as a repository. Very large trees are not read in full.

**How long until a result?**  
When new code is proposed. Usually minutes. No SLA here.

**Is this a chatbot?**  
No.

CUT questions about AST, detectors, Babel, “GitHub App.”

---

## 6. `/changelog`

**CUT**

---

## 7. `/roadmap`

**CUT**

If you refuse to CUT:

- **Now:** Refactor AI-generated React/TypeScript; warn on secrets; you approve  
- **Next:** Paid checkout; more of the messes it already finds converted into refactors  
- **Not promised:** MCP, CLI, Govern, other hosts, other languages

---

## 8. `/status`

**CUT**

---

## 9. `/about`

**Copy**

**Title:** About Refract

**What it does**  
Refract is an app that refactors AI-generated code. It turns first drafts into software you can keep.

**Why it exists**  
AI made writing easy. The drafts pile up and become the product. Refract exists so that draft doesn’t have to be what you live with.

**The team**  
**CUT** bios. One line: Built by Refract. Contact: refractcode@gmail.com.

---

## 10. `/contact`

**Copy**

**Headline:** Contact  
**Intro:** Product, billing, security, or something that broke.

**Email:** refractcode@gmail.com  
Topics: Product · Billing · Security · Other

If a form exists: Name, Email, Topic, Message, optional link.  
Submit: Send message  
Success: Thanks — we’ll reply to that email.  
Error: Something went wrong. Email refractcode@gmail.com.

---

## 11. `/privacy` and `/terms`

**Draft until legal.**

### Privacy

**Copy**

**Headline:** Privacy  
**Status:** Draft until legal review.

Refract is an app. Your Refract account is email and password.  
To work on a repository, you connect GitHub and choose which projects Refract can see.

We read those files to refactor them and to warn when something dangerous shows up. If you approve a refactor, we apply that change to the branch.

We do not rewrite your project on our own.  
We do not sell your repository.  
We do not train models on your repos as a product.

You can disconnect GitHub and narrow which repositories we see.

Contact: refractcode@gmail.com

### Terms

**Copy**

**Headline:** Terms  
**Status:** Draft until legal review.

Use Refract only on repositories you are allowed to connect. You approve refactors; you ship.

Questions: refractcode@gmail.com

---

## 12. `/404`

**Copy**

**Headline:** This page isn’t here.  
**Line:** The product is.  
**Button:** Back to home → `/`

---

## 13. Claims checklist (live product)

| Claim | Answer |
|-------|--------|
| What is Refract? | **An app that refactors AI-generated code** (and warns, and remembers). Not “a GitHub App.” |
| Connect GitHub required? | **yes** (nothing to refactor otherwise) |
| Sign-in | **email+password**. Not GitHub login. |
| When does it run? | When new code is proposed on a connected repo (pull request open/update). |
| Changes code only after approval? | **yes** |
| Merges for the user? | **no** |
| Languages today? | **React / TypeScript** |
| Security | **warn only** |
| MCP? CLI? GitHub Action? | **no / no / no** |
| Where do you approve? | In the workflow, on the result Refract posts — not a second inbox as the product |
| Paid checkout live? Currency? | **no.** Prices are **USD**. |
| Trains on customer repos? | **no** |

**Forbidden sentence:** “Refract is a GitHub App.”
