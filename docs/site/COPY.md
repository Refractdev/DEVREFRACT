# Copy brief — Refract marketing site (live IA)

Filled from the **shipping product** (GitHub App + web app + engine 0.16).  
Not from the live site copy. If a slot is not in the product: **CUT**.

**Brand:** Refract  
**GitHub App name if it appears:** DevRefract  
**Install URL:** https://github.com/apps/devrefract/installations/new  
**Contact:** refractcode@gmail.com  
**App CTAs:** Get started → app `/signup` · Sign in → app `/login`

---

## 0. Global chrome

### Nav (desktop)

**Copy**

| Slot | Copy |
|------|------|
| Logo | Refract → `/` |
| Home | **CUT** (logo already goes home) |
| Features ▾ | **Keep**, rename items (below) |
| Pricing | Pricing |
| Docs | Docs |
| Sign in | Sign in → app `/login` |
| Get started | Get started → app `/signup` |

Right side: **both**. Sign in + Get started.

**Features dropdown** (title ≤ ~20 chars)

| Current | Title | One-line desc | Live / Soon / CUT |
|---------|--------|----------------|-------------------|
| Pipeline | On GitHub | Cleans AI-generated code on the pull request. You approve. | **Live** |
| Security | Security | Warns if credentials or dangerous code show up. Does not rewrite them. | **Live** (warn only) |
| Analytics | Over time | After enough pull requests, you can see what got cleaner. | **Live** (no vanity stats) |
| MCP + CLI | — | — | **CUT** (not in the product) |
| Govern | — | — | **CUT** (not in the product; do not mark Soon) |

**Notes**  
True: email+password app, GitHub App, Accept on the GitHub Check.  
Not true: MCP, CLI, Govern, a “pipeline” product name (UI never says that). Keep the hash `#pipeline` if the layout requires it; the label is **On GitHub**.

---

### Footer

**Copy**

**Brand line**  
The step after AI writes the code.

**Product**  
Product · Pricing  
CUT: Changelog, Roadmap, Home (redundant)

**Resources**  
Docs · Help · Contact  
CUT: Status, API Reference

**Connect**  
CUT: Discord, X, Instagram (no presence in the product)  
Replace with: Install on GitHub → `https://github.com/apps/devrefract/installations/new`  
GitHub (org/repo) only if you want a public code link; otherwise CUT.

**Tutorials**  
**CUT** the whole column (those 6 links are not product docs).

**Legal**  
© Refract. Privacy · Terms

**Stack line**  
React and TypeScript on GitHub.

**Notes**  
True: GitHub-only, React/TS first.  
Not true: public status board, public API, social channels, tutorial library.

---

### Default SEO

**Copy**

- **Title:** Refract — AI-generated code, production-ready  
- **Description:** Refract takes code written with AI and turns it into cleaner software you can maintain. On GitHub. You approve every change.  
- **OG title:** AI-generated code, production-ready  
- **OG description:** The step after generate. You approve. Refract never rewrites your project on its own.

---

## 1. `/` Home

### Hero

**Copy**

- **Eyebrow:** The step after AI writes the code  
- **Headline:** AI-generated code, production-ready.  
- **Subhead:** Refract reads the project, pulls the mess out of the screens, and prepares a cleanup you approve on GitHub.  
- **Primary CTA:** Get started → app `/signup`  
- **Secondary CTA:** See how it works → `/product`  
- **Trust line:** You approve every change. Refract never merges for you.

**Hero visual** — real cleanup (`fetch` inside a component → same-file hook).  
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
True: this is a cleanup the product actually applies when it is safe, after Accept on GitHub.  
Not true: dashboard, terminal, “gate blocked” as the hero. Do not show a fake CLI.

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
- **Title:** On the pull request  
- **Description:** Connect GitHub. Open a pull request like you already do. Refract reads the change in the context of the project. If a cleanup is safe, you approve it there — not in a second inbox.  
- **Link label:** See the product → `/product#pipeline`  
  (Do not label the link “Pipeline →”)

**Diff** — different from hero. Real cleanup: timer with no cleanup.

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
True: GitHub Check + one comment; Accept / Dismiss on the check; bot commit only after Accept.  
Not true: a product called Pipeline; auto-merge; runs on every git push outside a PR.

---

### Chapter 2 `id=security`

**Copy**

- **Keep as a chapter?** Yes, rewritten. Do not keep the security-gate + fake CLI.  
- **Title:** We warn. We don’t rewrite secrets.  
- **Description:** If a credential, `eval`, or a dangerous shell/SQL string shows up in the change, Refract says so. It will not rotate keys or invent a “fix.” You handle that.  
- **Link label:** CUT the link (no security product page). Hash can stay for the Features dropdown.  
- **Visual:** CUT the CLI. One honest line on a file:

File: `src/api/client.ts`

```ts
export const STRIPE_KEY = "sk_live_…"; // left in the file
```

Caption: **Found. Not changed. Rotate it.**

**Notes**  
True: five warn-only checks (secrets, eval/Function, unsafe shell, string-built SQL, weak crypto).  
Not true: auto-fix, security gate, CLI, CVE scanner, “blocked.”

---

### Chapter 3 `id=analytics`

**Copy**

- **Keep?** Rewrite. **CUT all numbers.**  
- **Title:** Over time, not a score  
- **Description:** The website is not a second review inbox. After several merged pull requests, it can show whether cleanups landed — or the mess still shipped. Until then, we show an empty state. We do not invent a chart.  
- **Metrics:** **no numbers, only copy.** CUT −41%, “7 types”, Cursor / Copilot / Claude counts. Those are not in the product.  
- **Link label:** CUT, or “Open the product →” once they are signed in (app Insights). Do not deep-link a fake dashboard on the marketing site.

**Notes**  
True: Overview / Insights after history; cold start until enough merged reviews (5). No health score.  
Not true: % debt reduced, per-tool attribution, live analytics product.

---

### Chapter 4 `id=mcp`

**CUT**

**Notes**  
MCP is a stub (`not implemented`). There is no CLI package in this product. No install JSON. No commands. Delete the chapter and the nav item. Do not mark Soon unless you are ready to ship it.

---

### Changelog preview

**CUT**

**Notes**  
There is no public changelog of product ships. The four live entries must not stay if they are not real. Do not invent dates.

---

### Final CTA

**Copy**

- **Headline:** Generate the code. Don’t inherit the mess.  
- **Body:** Create an account, connect GitHub, open a pull request.  
- **Primary:** Get started → app `/signup`  
- **Secondary:** See pricing → `/pricing`

**Notes**  
CUT “Every push without Refract is debt.” The product runs on **pull requests**, not every push. That line overclaims.

**Do not add:** logo cloud, testimonials, pricing table, FAQ on home.

---

## 2. `/product`

### Meta

**Copy**

- **Title:** Product — Refract  
- **Description:** From a messy AI draft to a cleanup you approve on GitHub.  
- **OG title:** From generated code to code you can keep  
- **OG description:** Connect GitHub. Keep shipping. You approve. Refract never merges for you.

---

### Hero

**Copy**

- **Label:** Product  
- **Headline:** From generated code to code you can keep.  
- **Subhead:** Refract reviews the pull request against the rest of the project. When a cleanup is safe, you approve it on GitHub.  
- **Primary CTA:** Get started → app `/signup`  
- **Secondary:** See pricing → `/pricing`

**Notes**  
CUT “From messy to mergeable” if you want to drop “merge” as a marketing verb. CUT “scan-on-push” — it is not how the product starts. It starts when a pull request opens or gets new commits.

---

### Chapters

**1. `pipeline` — Keep, rewrite**  
**Title:** On the pull request  
**Description:** One result on the PR. Cleanup ready, have a look, looks clear, or something went wrong. Approve on the GitHub check. The website is for account, repos, and history.  
**Visual:** Same Ticker before/after as home chapter 1, or a still of one GitHub check with Accept — not a wall of comments.

**2. `security` — Keep, rewrite**  
**Title:** Warns. Doesn’t pretend to patch.  
**Description:** Credentials and a short list of dangerous patterns are called out. No automatic rewrite. No fake gate.  
**Visual:** The one-line secret caption from home. CUT CLI.

**3. `analytics` — Keep, rewrite**  
**Title:** History when there is history  
**Description:** After enough merged pull requests, Overview and Insights show what was cleaned vs what shipped messy. No score. No fake percentages.  
**Visual:** Empty-state line: “Not enough history yet.” Do not mock a dashboard with numbers.

**4. `govern` — CUT**  
Not built. Do not leave “Soon.” Product law removed Govern from the wedge. Delete the chapter.

**5. `mcp` — CUT**  
Not built. Delete the chapter.

---

### Final CTA

**Copy**  
Reuse home final CTA  
(Generate the code. Don’t inherit the mess. / Get started / See pricing)

---

## 3. `/pricing`

### Meta

**Copy**

- **Title:** Pricing — Refract  
- **Description:** Start free on a real repository. Pro is the plan for people shipping with AI.

---

### Hero

**Copy**

- **Headline:** Start free. Upgrade when the project needs more room.  
- **Subhead:** You’re paying for cleaner software — not for more comments.  
- **Banner (checkout not live):** Start free today. You won’t be charged at signup. Paid checkout is not live yet.

**Notes**  
CUT “Simple and fair pricing for every need.” CUT “Cheapest prices in the space.”

---

### Toggle

**Copy**

- Monthly / Yearly: **keep**  
- Annual: **2 months free** (yearly = monthly × 10)  
- Currency: **$** (locked commercial prices are USD). Live **€** should change unless you have a real EUR price list — there isn’t one in the product.

---

### Plans — live 3-card grid

Replace Free €0 / Early access €29 / Enterprise.

**1. Free — $0**  
Period: `/mo`  
Description: Try Refract on a real project.  
Features:

| Label | Included |
|-------|----------|
| Repositories | 2 |
| Reviews / month | 50 |
| Cleanups you can approve / month | 5 |
| Results on GitHub | true |
| Required GitHub check | false |

CTA: Get started → app `/signup`  
Badge: none  
Best for: Seeing it on your own code

**2. Pro — $24 / mo · $240 / yr**  
Period: `/mo`  
Description: For people shipping a real product with AI.  
Badge: **Most popular**  
Features:

| Label | Included |
|-------|----------|
| Repositories | 15 |
| Reviews / month | 400 |
| Cleanups you can approve | Unlimited within the review limit |
| Required check on connected repos | true |
| History over time | true |

CTA: Get started → app `/signup`  
Best for: The default plan

**3. Team — $149 / mo · $1,490 / yr**  
Period: `/mo`  
Description: A small company, one GitHub org, AI in daily use.  
Features:

| Label | Included |
|-------|----------|
| People | 10 |
| Repositories | 30 |
| GitHub organizations | 1 |
| Reviews / month | 1,000 |
| Full product as it ships today | true |

CTA: Talk to us → `mailto:refractcode@gmail.com`  
Badge: none  
Best for: A team sharing one org

**CUT from this grid (exist on paper, would overflow 3 cards):** Starter $12, Ultimate $49, Business $399, Scale $999, Enterprise from $2,500. Do not show Early access €29 — that plan is not in the product.

**Do not list:** SSO, SLA, on-prem, self-host.

---

### Footnote

**Copy**  
A **review** is one analysis of a pull request’s current code. A **cleanup** is a change you approve on GitHub. A **repository** is a GitHub repo you connected. Unlimited cleanups still sit inside the monthly review limit.

---

### FAQ (pricing page)

**Copy**

**Can I pay today?**  
No card at signup. Create an account and start. Checkout is not live yet.

**Is GitHub included?**  
No. GitHub is separate. Refract is ours.

**What’s on Free?**  
2 repos, 50 reviews a month, 5 cleanups you can approve. Enough to feel a real change — not a demo that never touches code.

**Do you charge per person on Pro?**  
No. Pro is repos + monthly reviews, not seats.

**Can I use this on a company repo?**  
Yes, if you can install GitHub Apps there. Shared company billing is Team — talk to us.

**What happens when I hit a limit?**  
You’ll see a clear stop. We don’t fail silently and call it success.

**What is a “review”?**  
Each time new commits on a pull request are analyzed.

**Do I pay extra when nothing needs cleaning?**  
No. A healthy pull request is not a bill.

---

## 4. `/docs`

This stays **one page**.

**Copy**

**Title:** Docs  
**Intro:** Create an account, connect GitHub, open a pull request.

**Quick start**

1. **Create an account**  
   Email and password on Refract. This is not “Sign in with GitHub.”

2. **Install the GitHub App**  
   [Install DevRefract](https://github.com/apps/devrefract/installations/new). Pick the account and the repositories. Come back and confirm which ones to watch.

3. **Open a pull request**  
   Wait for the DevRefract check. Pending is not success.

4. **Approve if a cleanup is ready**  
   Accept on the GitHub check. Refract applies the change to the branch. You still merge.

**Hub cards** — keep as deep-links (no extra doc tree in this repo now):

| Title | One line | URL |
|-------|----------|-----|
| On GitHub | Where you approve | `/product#pipeline` |
| Security | Warns. Doesn’t rewrite secrets. | `/product#security` |
| Over time | History after enough pull requests | `/product#analytics` |

CUT cards that pointed at MCP, Govern, API, CLI.

**Help blurb**  
Stuck? [Help](/help) or email refractcode@gmail.com.

**Notes**  
Do not create `/docs/getting-started` etc. unless you add those routes to this site now. Onboarding above matches the app: `/signup` → `/install` → `/install/repos` → `/install/done`.

---

## 5. `/help`

**Copy**

**Title:** Help  
**Intro:** Short answers. Email refractcode@gmail.com if you’re stuck.

**What is Refract?**  
The step after AI writes the code. It reviews the pull request, and when a cleanup is safe, you approve it on GitHub.

**What languages?**  
React and TypeScript on GitHub. Other stacks are not a silent yes.

**Do I sign in with GitHub?**  
No. Email and password for Refract. GitHub is the App you install.

**Where do I approve a cleanup?**  
On the GitHub check named DevRefract — not as the main button on the website.

**Will it change code without me?**  
No. Will it merge for you? No.

**What if it can’t clean something safely?**  
It explains. There is no Accept for that item.

**Does it find secrets?**  
It can warn. It will not rotate them. You rotate.

**Monorepo?**  
Yes as a GitHub repo. Very large trees are not read in full. We don’t pretend otherwise.

**How long until a result?**  
When a pull request opens or gets new commits. Usually minutes. No SLA on this page.

**Is this a chatbot?**  
No. It does not write creative patches.

CUT current questions about AST, “15+ detectors”, Babel.

---

## 6. `/changelog`

**CUT** the page and the footer link.

**Notes**  
No honest public changelog exists. Don’t keep four fake entries.

---

## 7. `/roadmap`

**CUT** the page and the footer link.

**Notes**  
Internal roadmap is not a public promise. Publishing “Soon” for MCP/Govern would be the current overclaim.

If you refuse to CUT, the only honest public list is:

- **Now:** GitHub pull requests, React/TypeScript, approve-to-apply, warn on secrets  
- **Next:** Paid checkout; more of the messes it already finds converted into cleanups you can approve  
- **Not promised:** MCP, CLI, Govern, other git hosts, other languages

---

## 8. `/status`

**CUT** the page and the footer link.

**Notes**  
There is no live monitor. “All systems operational” + fake services + fake incidents must go.

---

## 9. `/about`

**Copy**

**Title:** About Refract

**What it does**  
AI made writing software easy. Refract is the step after that: it turns generated React and TypeScript into code you can keep, on the GitHub pull request, with you in control.

**Why it exists**  
Generated code often runs. Then the project grows, and the first drafts become the product. Refract exists so that draft doesn’t have to be what you live with.

**The team**  
**CUT** (no bios to publish). One line if you need a closer: Built by Refract. Contact: refractcode@gmail.com.

**Notes**  
Don’t invent names, photos, or a company story beyond the product.

---

## 10. `/contact`

**Copy**

**Headline:** Contact  
**Intro:** Product, billing, security, or something that broke on a pull request.

**How to reach:** Email is enough (no form required).  
**Address:** refractcode@gmail.com  
**Subject line hint:** Product / Billing / Security / Other

If you keep a form:  
Fields: Name, Email, Topic (Product · Billing · Security · Other), Message, optional PR link  
Submit: Send message  
Success: Thanks — we’ll reply to that email.  
Error: Something went wrong. Email refractcode@gmail.com.

For bugs: what you expected, what happened, the pull request link, time + timezone.

---

## 11. `/privacy` and `/terms`

**Draft until legal. Do not publish as final.**

### Privacy (short honest version)

**Copy**

**Headline:** Privacy  
**Status:** Draft until legal review.

Website account: email and password.  
Code access: only the GitHub App you install, on repositories you allow.

We read pull request files to review them. We post one check and one summary comment. If you approve a cleanup, we commit that change to the branch as the App.

We do not merge for you.  
We do not sign you in with GitHub to open the site.  
We do not sell your repository.  
We do not train models on your repos as a product. Analysis is not a chatbot.

We store account profile, which repos you connected, and review history the product needs.

You can uninstall the GitHub App and narrow which repositories we see.

Contact: refractcode@gmail.com

**Notes**  
True: GitHub App, not a silent clone product you don’t install. Worker reads files GitHub gives the App.  
Not true (cut from current pages if present): “we clone your repo” as the user-facing model unless legal wants that word; “we open PRs” as the default — we commit to **your** PR branch after Accept, we do not open a separate PR as the main loop.

### Terms

**Copy**

**Headline:** Terms  
**Status:** Draft until legal review.

Until full terms exist: use Refract only on repositories you are allowed to connect. You approve cleanups; you merge. GitHub’s terms still apply to your account.

Questions: refractcode@gmail.com

**Notes**  
I will not invent ToS.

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
| GitHub App install required? | **yes** (product screens stay closed until App + ≥1 repo) |
| Sign-in: email+password vs GitHub OAuth? | **email+password** (Supabase). Not GitHub OAuth. |
| Runs on every PR / every push / manual scan? | **every PR open/update** (GitHub webhook). Not a manual scan button. Not every push to a branch without a PR. |
| Applies a cleanup only after user approval? | **yes** (Accept on the GitHub Check) |
| Merges for the user? | **no** |
| Languages/stacks today? | **React / TypeScript on GitHub** |
| Security: warn only / auto-fix / not a pillar? | **warn only** — not a pillar, not auto-fix |
| MCP? CLI? GitHub Action? | **no / no / no** (GitHub **App**, not Action) |
| Dashboard as a second inbox or GitHub is the place to approve? | **GitHub is where you approve.** Web = account, repos, history |
| Paid checkout live? Currency? | **no.** Locked prices are **USD**. Live € is not in the product. |
| Trains on customer repos? | **no** |

---

*End of fill. Delete every CUT from the live site. Do not fill layout with Soon.*
