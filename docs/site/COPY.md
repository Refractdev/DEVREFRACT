# Refract — Website copy

**Use this file as the only source of website copy.**  
Older files in `docs/site/` (`landing.md`, `how-it-works.md`, `pricing.md`, `voice.md`, `docs/*`) are superseded.

Public brand: **Refract**  
GitHub App / Check name today: **DevRefract** (do not fight this on the marketing site; the product name is Refract)

---

## How to use

Each block is website copy, not notes.

- **Section** — where it lives
- **Goal** — what this moment has to do
- **Copy** — the words on the page
- **CTA** — if there is one
- **Notes** — only when the builder needs them

Do not paste the short strategy box onto the site.

---

## Strategy (internal — do not publish)

**What it is today.** Refract is a GitHub product for teams writing React and TypeScript with AI. You create an account, connect the GitHub App, and open a pull request. Refract reads the project, finds messy patterns that show up when code is generated fast, tells you what to clean first, and — when it can do it safely — prepares a cleanup you approve on GitHub. It then applies that change, checks that it still holds, and remembers what got cleaned versus what shipped messy.

**What it is not today.** It is not a chatbot. It does not rewrite whole architectures. It does not auto-fix security issues. It does not work on every language. Billing checkout is not live (prices below are the locked commercial offer; until checkout ships, “Get started” creates an account). The marketing site itself is still a blank Next.js starter — this file is the copy to build from.

**Promise.** AI helps you write. Refract helps you keep that writing good.

**Lead with.** Cleaner, more consistent, maintainable code — the result.  
**Explain later.** GitHub, pull requests, approve-to-apply — the how.

**Highlight.** Understands the project first. Cleans related code, not just one line. You approve every change. Quiet when nothing is wrong. Does not invent problems. Does not apply anything until you say yes.

**Do not highlight.** Internal names, scores, security as a pillar, “immune system,” architecture rebuilds, plans as a product name, the web app as a second inbox.

**Do not claim.** All languages. Auto-merge. Fixes every issue. Rewrites the app. Trains a model on your repo. Blocks merges just because the App is installed. Live paid checkout. Named tools wrote this code.

**Kill on the current site.** “Safer merges” as the headline. Check-run vocabulary in the hero. DevRefract as the consumer brand. Pricing that says “plans when billing ships” with no numbers. Docs that read like an engine manual. The Next.js starter page.

**Narrative.** AI made the first draft cheap. First drafts pile up. Refract is the step after generate: it makes that code ready to live in a real project.

---

# Brand

## Section
Positioning

## Goal
Give every page the same spine.

## Copy

**Category**  
The step after AI writes the code.

**Tagline**  
Write with AI. Keep it good.

**One-liner**  
Refract turns AI-generated code into code you can actually maintain.

**Elevator**  
AI made it easy to produce software. It also made it easy to fill a project with code that works today and fights you in a month — copied logic, tangled screens, leftover state, structure that only made sense in the moment it was generated. Refract sits after that. It reads the project, finds the mess, and when it is safe, cleans it up. You stay in control. The codebase stays yours.

**Promise**  
You can generate code with AI. Refract keeps that code from becoming a headache.

**Primary CTA (site-wide)**  
Get started

**Secondary CTA (site-wide)**  
See how it works

## Notes
Never position Refract against AI. Position it as what comes next. Never ask the visitor to understand how it is built.

---

# Voice

Sound like a product company that already knows the problem is real.

Short sentences. Concrete results. Confidence without shouting. Honest about limits.

Use: you, your code, your project, clean up, ready to ship, stays maintainable, you approve, GitHub.

Do not use on the marketing site: AST, ChangeSet, pipeline, mutation, hunk, rollback, ontology, signatures, evidence grades, transforms, execution engine, immune system, verdict, posture, instance, Correct/Advise/Refuse.

Do not use anywhere as filler: unlock, seamless, next-gen, cutting-edge, leverage, empower, robust, scalable, supercharge, magic.

Prefer “this change…” over blaming a person or naming Cursor/Copilot as the author.

---

# Site map

| Page | Path |
|------|------|
| Home | `/` |
| Product | `/product` |
| Pricing | `/pricing` |
| Docs | `/docs` |
| Security | `/security` |
| Contact | `/contact` |
| Privacy | `/privacy` |
| Terms | `/terms` |
| Sign in | `/login` (app) |
| Get started | `/signup` (app) |

No separate “features” catalog. One product page. Docs for how to use it.

---

# Global chrome

## Section
Navigation

## Goal
Get a visitor to the story, the price, or an account — in that order.

## Copy

**Left**  
Refract

**Links**  
Product  
Pricing  
Docs

**Right**  
Sign in  
Get started

## CTA
Get started → `/signup`  
Sign in → `/login`

---

## Section
Footer

## Goal
Close the page without looking like a tool vendor.

## Copy

**Brand line**  
Refract — the step after AI writes the code.

**Product**  
Product  
Pricing  
Docs  
Security

**Company**  
Contact  
Privacy  
Terms

**GitHub**  
Install on GitHub

**Legal line**  
© Refract. All rights reserved.

**Fine print**  
Built for React and TypeScript on GitHub.

## Notes
“Install on GitHub” → `https://github.com/apps/devrefract`

---

## Section
Default SEO / Open Graph

## Goal
The tab and the social preview should sell the problem, not the stack.

## Copy

**Default title**  
Refract — Write with AI. Keep it good.

**Default description**  
Refract turns AI-generated code into cleaner, more consistent software you can actually maintain.

**Open Graph title**  
Write with AI. Keep it good.

**Open Graph description**  
AI made writing code easy. Refract makes that code ready to live in a real project.

## Notes
Home, Product, Pricing, Docs override these below.

---

# Home `/`

## Meta

**Title**  
Refract — AI wrote it. Make it ready to ship.

**Description**  
Refract takes code generated by AI and turns it into cleaner, more organized software — before the mess becomes the project.

**OG title**  
AI wrote it. Make it ready to ship.

**OG description**  
The step after generate. Refract cleans and tightens AI-generated code so you can keep shipping.

---

## Section
Hero

## Goal
Name the new problem and the obvious next step in one screen. The visitor should think: that’s what happened to my repo.

## Copy

**Eyebrow**  
The step after AI writes the code

**Headline**  
AI wrote it. Make it ready to ship.

**Subhead**  
Refract takes the code your AI tools produce and turns it into something cleaner, more consistent, and easier to keep — so the project doesn’t fall apart as it grows.

**Primary button**  
Get started

**Secondary button**  
See how it works

**Trust line**  
You approve every change. Refract never rewrites your project on its own.

## CTA
Get started → `/signup`  
See how it works → `/product`

## Notes
Visual: a before/after of messy generated UI code becoming a clean, ordinary change — not a dashboard, not a terminal dump, not badges. Atmosphere of a real product, not infrastructure.

---

## Section
The shift

## Goal
Make the AI era feel like a new bottleneck, not a lecture.

## Copy

**Headline**  
Writing code stopped being the hard part.

**Body**  
A few years ago, the slow work was producing software. Now a developer with AI can fill a repository in an afternoon.

The code often runs. That’s the trap.

What used to take a week now lands as a first draft that looks finished. Screens fetch their own data. The same logic shows up in three files. State hangs around after nobody needs it. The project still compiles. Two months later, nobody wants to touch it.

AI made writing faster. It did not make maintaining easier.

## Notes
No tool logos. No “10×”. The visitor should recognize their last month.

---

## Section
The problem

## Goal
Show why “it works” is not the same as “we can live with this.”

## Copy

**Headline**  
Working code can still be a mess.

**Body**  
AI is good at the next function. It is worse at the next six months.

It writes what fits the prompt in front of it. It does not live with the project. So you get software that passes the demo and quietly gets harder to change:

- the same behavior, copied instead of shared
- interface code doing work that doesn’t belong there
- leftover state and effects that only made sense in the moment
- structure that made sense for one file, not for a product

None of this looks like a dramatic failure. It looks like a codebase you stop trusting.

**Close**  
You don’t need more generated code. You need the generated code to stay good.

---

## Section
What happens next

## Goal
Raise the cost of doing nothing — without fearmongering.

## Copy

**Headline**  
Then the project grows. And the first drafts become the product.

**Body**  
One messy screen is a nuisance. Forty messy screens are a team that ships slower than before they had AI.

New features take longer because nothing sits in the right place. Two people “fix” the same thing in different files. The AI keeps generating against a foundation that is already tangled — so every new piece fits a little worse.

The feeling is not “we have bugs.” The feeling is “this used to be fast, and now I’m afraid to change it.”

---

## Section
The turn

## Goal
Introduce Refract as the obvious layer after generate — not as another developer tool.

## Copy

**Headline**  
Refract is what happens after the AI writes the code.

**Body**  
Keep using the tools that help you build. Refract is not a replacement for them.

It reads the project, finds the patterns that make AI-generated code hard to live with, and turns them into cleaner, more organized software — with you deciding what lands.

Not another list of complaints. A cleaner project.

## CTA
Get started

---

## Section
Result

## Goal
Answer “will my code get better?” and “will this save me time?” without a feature grid.

## Copy

**Headline**  
The result is code you can keep.

**Points**

**Cleaner**  
The obvious mess gets pulled out of the screens and put where it belongs.

**More consistent**  
Repeated logic stops multiplying. The project starts to look like one product, not twelve first drafts.

**Easier to change**  
You can add the next thing without stepping through a maze that nobody meant to build.

**Still yours**  
Nothing changes until you say yes. You see what will happen. You keep the merge button.

---

## Section
What Refract does

## Goal
Sell capabilities as outcomes. Four things, not sixteen detectors.

## Copy

**Headline**  
It doesn’t just point at problems. It makes the code better.

**1. It learns the project first**  
Refract looks at how the software is actually put together — not only the last file that changed — so a cleanup fits the project you already have.

**2. It finds the mess AI tends to leave behind**  
Copied logic. Data fetching inside the interface. State that nobody uses. Effects that linger. Structure that will hurt as soon as the app grows.

**3. It tells you what to clean first**  
When there’s more than one issue, you get an order that makes sense — not a wall of noise.

**4. It can do the cleanup for you**  
When the change is safe and contained, Refract prepares it. You approve. It applies the change and checks that the project still holds together. If it can’t do the change safely, it says so, instead of guessing.

## Notes
Do not name the five auto-fix patterns. Do not say it rewrites architecture. Security belongs later, quietly: it will warn if credentials were left in the code; it will not “fix” that by magic.

---

## Section
Product in the world

## Goal
Show the product without teaching GitHub Checks.

## Copy

**Headline**  
It shows up where the code is about to become the project.

**Body**  
Connect the repositories you care about. When new code is proposed, Refract reviews it in place.

You get one clear result:

- nothing important to clean, or
- a cleanup ready for you to approve, or
- something you should look at, explained in plain language

Approve on GitHub. Stay in the flow you already have. Refract does not ask you to live in a second inbox.

## Notes
Screenshot: a pull request with a short Refract note and an Approve action — calm, one comment, not a review-bot novel. Caption: “One result. You decide.”

---

## Section
Trust

## Goal
Answer “can I trust this?” before pricing.

## Copy

**Headline**  
Controlled. Visible. Reversible in practice — because you are still in charge.

**You approve.**  
Refract never applies a change until you do.

**It would rather stay quiet than be wrong.**  
If it can’t prove a problem, it doesn’t invent one to look busy.

**If it can’t clean something safely, it doesn’t pretend.**  
You get an explanation, not a reckless rewrite.

**It checks its own work.**  
After a cleanup lands, Refract looks again. A failed cleanup is never described as success.

**It is not a chatbot rewriting your app.**  
The cleanups it applies are specific and constrained. Creative guesses are not “fixes.”

---

## Section
How it works (home)

## Goal
Make the path feel short. Desire, then mechanics.

## Copy

**Headline**  
Three steps. Then it runs while you work.

**1. Create an account**  
Email and password. That’s your Refract login — not a GitHub sign-in.

**2. Connect GitHub and pick repositories**  
Install the Refract app on the projects you want cleaned. You choose which ones.

**3. Keep shipping**  
Open a pull request like you already do. Refract reads the change in the context of the project. If a cleanup is ready, you approve it. Then you merge when you’re ready.

**Note**  
Installing the app is not the same as signing in. Your Refract account and your GitHub access stay separate on purpose.

## CTA
Get started

---

## Section
Who it’s for

## Goal
Let the right people recognize themselves. Be honest about stack.

## Copy

**Headline**  
For people who build with AI and still have to live with the result.

**Individuals**  
You’re shipping a product with Copilot, Cursor, or the next model. The code comes fast. You want it to stay something you can maintain.

**Teams**  
Several people generating at once. The repo is the shared memory. Refract is how that memory stays coherent.

**Built for today**  
React and TypeScript on GitHub. That’s where this problem is loudest right now. Other stacks come when they’re real — not as a promise on the homepage.

---

## Section
Social proof (placeholder)

## Goal
Reserve the slot. Do not fake logos.

## Copy

**Headline**  
Teams generating software need a step after generate.

**Placeholder quotes** *(do not publish until real)*

> “We were shipping faster and dreading our own codebase. Refract is the first thing that cleaned the AI drafts instead of just commenting on them.”

> “I still write with AI all day. I just don’t want that draft to become the architecture.”

**If no quotes yet**  
Used by developers who build with AI on GitHub.  
Want to be an early team? [Contact us](/contact)

## Notes
Empty state for this section: hide quotes; keep a single quiet line + contact. Never invent customers.

---

## Section
Honesty

## Goal
Earn the right to charge later. Kill the wrong buyer gently.

## Copy

**Headline**  
What Refract is not.

**Body**  
It is not an IDE. It is not a replacement for your AI coding tools. It is not a generic linter. It is not a bot that leaves twenty comments on every line.

It will not reorganize your entire product overnight. It will not auto-fix every security issue. It will not merge for you.

It will make the AI-generated parts of a React and TypeScript project cleaner, clearer, and easier to keep — with you in control.

---

## Section
Final CTA (home)

## Goal
Convert while the problem is still personal.

## Copy

**Headline**  
Generate the code. Don’t inherit the mess.

**Body**  
Create an account, connect GitHub, and let Refract take the first drafts the rest of the way.

**Primary**  
Get started  
**Secondary**  
See pricing

## CTA
Get started → `/signup`  
See pricing → `/pricing`

---

# Product `/product`

## Meta

**Title**  
How Refract works

**Description**  
From account to a cleaner change — what Refract does, in order, without the internals.

**OG title**  
How Refract works

**OG description**  
Connect GitHub. Keep shipping. Refract cleans AI-generated code when it’s safe — and asks before it touches anything.

---

## Section
Product hero

## Goal
Repeat the promise, then show the motion.

## Copy

**Headline**  
From generated code to code you can keep.

**Subhead**  
Refract reads the project, finds what will get messy, and prepares a cleanup you approve. You never leave GitHub to decide.

## CTA
Get started

---

## Section
The loop

## Goal
A simple story. Four beats, not a diagram of systems.

## Copy

**Headline**  
A simple loop

**1. See the project**  
Refract looks at the software as a whole, so a change in one screen can respect the rest.

**2. Find what will hurt later**  
It looks for the patterns that show up when code is generated quickly: copied logic, tangled screens, leftover state, structure that won’t age well. If something sensitive was left in the code — like a credential — it tells you. It does not quietly “fix” secrets.

**3. Clean what it can**  
When the cleanup is safe, you get a concrete change to approve. When it isn’t, you get a clear explanation instead of a guess.

**4. Check, then remember**  
After you approve, Refract applies the change and looks again. Over time you can see whether the project is getting cleaner — or still shipping the mess.

## Notes
Visual: four quiet frames. No flowcharts.

---

## Section
On GitHub vs on the web

## Goal
Kill the fear of a second tool. Set expectations.

## Copy

**Headline**  
Decide on GitHub. Use the website for the rest.

| On GitHub | On the website |
|-----------|----------------|
| See the result on the pull request | Create your account |
| Approve a cleanup | Connect the GitHub App |
| Dismiss when it doesn’t apply | Choose repositories |
| Merge when you’re ready | See what’s connected, over time |

The website is not a second place to accept cleanups. The decision stays next to the code.

---

## Section
What you might see

## Goal
Translate product states into human outcomes. No internal names.

## Copy

**Headline**  
You’ll see one of a few honest results

**Still working**  
Wait. This is not a pass.

**Looks clear**  
Nothing from Refract needs you on this change.

**Cleanup ready**  
A safe cleanup is prepared. Approve it on GitHub.

**Have a look**  
Something matters, and Refract will not change it for you. Read the explanation.

**Something went wrong**  
Analysis failed. Refract will say so. It will not paint a fake success.

---

## Section
What it cleans today

## Goal
Be specific enough to be believed, without a catalog.

## Copy

**Headline**  
What “cleaner” means in practice

**Body**  
On React and TypeScript projects, Refract is especially good at the leftovers of fast generation:

- data fetching mixed into the interface
- the same logic written twice
- state that is never really used
- effects that don’t clean up after themselves
- missing timeouts and missing error handling at the edges
- screens doing work that belongs elsewhere

Some of that, it can clean for you. Some of that, it will only point out — on purpose. A bad automatic rewrite is worse than an honest note.

## Notes
Do not claim it extracts every architecture. Do not list security as a fixer.

---

## Section
Start

## Goal
Remove friction. Repeat the three steps.

## Copy

**Headline**  
Live in minutes

1. Create an account  
2. Install the GitHub App and pick repositories  
3. Open a pull request

**Note**  
Connecting GitHub does not sign you into Refract, and signing into Refract does not install GitHub access. Two steps, two jobs.

## CTA
Create your account → `/signup`

---

## Section
Product FAQ strip

## Goal
Kill the three objections that block signup.

## Copy

**Will this fight my AI tools?**  
No. Keep generating. Refract is the pass that keeps the result maintainable.

**Will it change code without me?**  
No. You approve. You merge.

**Do I have to learn a new workspace?**  
No. Day to day, you stay on GitHub.

---

# Pricing `/pricing`

## Meta

**Title**  
Pricing — Refract

**Description**  
Plans for people and teams who generate software with AI and need that code to stay maintainable.

**OG title**  
Pricing — Refract

**OG description**  
Start free. Pro is the plan for people shipping real product with AI.

---

## Section
Pricing hero

## Goal
Price the outcome, not scans.

## Copy

**Headline**  
Pay for cleaner software — not for more noise.

**Subhead**  
Start on a real repository. Upgrade when the project — or the team — needs more room.

## Notes
**Internal:** Stripe checkout is not in the product yet. Do not add a fake “Pay” that charges a card. Buttons on paid plans go to `/signup` (individuals) or `/contact` (Team and up). When checkout ships, swap the individual CTAs to the real pay flow. Do not hide the numbers — they are the locked offer.

**Banner if checkout is still off**  
Start free today. Paid plans are listed so you know where this goes. Checkout is coming; you won’t be charged at signup.

---

## Section
Individuals

## Goal
Make Pro the obvious home. Free proves the loop. Starter is the price-sensitive off-ramp.

## Copy

**Free — $0**  
Try Refract on a real project.

- 2 repositories  
- 50 reviews / month  
- 5 cleanups you can approve / month  
- Advisory results on GitHub  

**CTA:** Get started  
**Best for:** Seeing it on your own code

---

**Starter — $12 / month**  
**$120 / year**

For a solo developer using AI every day on a small set of projects.

- 5 repositories  
- 150 reviews / month  
- Unlimited cleanups within that review limit  
- Required check on up to 2 repositories  

**CTA:** Get started  
**Best for:** One person, a few active repos

---

**Pro — $24 / month**  
**$240 / year**  
**Badge:** Most popular

For people shipping a real product with AI.

- 15 repositories  
- 400 reviews / month  
- Unlimited cleanups within that review limit  
- Required check on every connected repository  
- Full history of what got cleaner over time  

**CTA:** Get started  
**Best for:** The default plan

---

**Ultimate — $49 / month**  
**$490 / year**

For operators with many repos or client projects.

- 40 repositories  
- 1,000 reviews / month  
- Unlimited cleanups within that review limit  
- Priority review  
- Full protection options  

**CTA:** Get started  
**Best for:** Many projects, one operator

**Footnote**  
Annual is two months free. “Reviews” means each time new code on a pull request is analyzed. Unlimited cleanups still sit inside that monthly review limit.

## CTA
Highlight Pro. Default conversion: Free → Pro.

## Notes
Do not sell “strict posture” in marketing language. Say “stronger protection” only on Pro/Ultimate. Do not claim SSO, SLA, or self-host on these plans.

---

## Section
Teams

## Goal
Give companies a door without pretending we are an enterprise suite.

## Copy

**Headline**  
For teams

**Team — $149 / month**  
**$1,490 / year**

A small company, one GitHub organization, AI in daily use.

- 10 people  
- 30 repositories  
- 1 GitHub organization  
- 1,000 reviews / month  

**CTA:** Talk to us

---

**Business — $399 / month**  
**$3,990 / year**

More services, more volume, a real commercial relationship.

- 30 people  
- 100 repositories  
- 2 GitHub organizations  
- 4,000 reviews / month  
- Priority review  
- Onboarding call  

**CTA:** Talk to us

---

**Scale — $999 / month**  
**$9,990 / year**

Multiple projects, high volume, a named person who knows your account.

- 75 people  
- 250 repositories  
- 5 GitHub organizations  
- 12,000 reviews / month  

**CTA:** Talk to us

---

**Enterprise**  
From $2,500 / month

When you need a contract, custom limits, or a security review.

**CTA:** Talk to us

## Notes
Do not list SSO, SAML, or self-host as included. If asked, those are future Enterprise conversation — not a checkbox on Scale.

---

## Section
What you are paying for

## Goal
Handle “is it worth the money?”

## Copy

**Headline**  
You’re not paying for comments.

**Body**  
You’re paying for a project that stays maintainable while you keep generating.

Free is how you feel a real cleanup on a real repository. Pro is how that becomes normal. Teams is how a group of people generating at once doesn’t turn the repo into twelve styles of first draft.

We don’t charge you extra because a change was healthy. Silence is part of the product.

---

## Section
Pricing FAQ

## Goal
Remove billing anxiety.

## Copy

**Can I pay today?**  
Create an account and start. Card checkout is rolling out. You will not be surprised by a charge at signup.

**Is GitHub included?**  
No. GitHub is separate. Refract is ours.

**What happens if I hit a limit?**  
You’ll see a clear upgrade prompt. We don’t silently stop and pretend everything is fine.

**Do you charge per person on Pro?**  
No. Individual plans are priced on repositories and monthly reviews, not on how many people typed.

**Can I use this on a company repo?**  
Yes, if you can install GitHub Apps there. For shared billing and seats, use Team or talk to us.

**Is Accept / cleanup locked on Free?**  
Free includes a small number of cleanups each month so you can feel the real product — not a demo that never changes code.

---

# FAQ `/docs/faq` (also usable as `/faq`)

## Section
FAQ

## Goal
Handle objections in human language. Link out instead of lecturing.

## Copy

### Product

**What is Refract?**  
The step after AI writes the code. It turns generated software into cleaner, more maintainable code — on the GitHub pull requests you already open.

**Is this an AI reviewer?**  
No. It is not a chatbot leaving essays on your diff. It looks for specific messes, explains them, and when it can, prepares a cleanup you approve.

**Will it make my code better or just nag me?**  
When a cleanup is safe, it can apply it after you approve. When it isn’t safe, it tells you. The point is a better project, not a longer comment thread.

**Does it work with Cursor / Copilot / ChatGPT?**  
Yes in the only way that matters: those tools write into GitHub. Refract watches the result. We don’t need to live in your editor.

**What languages do you support?**  
React and TypeScript first. Other stacks are not a silent “yes.”

**Does it replace code review?**  
No. It takes a class of maintainability problems off your plate so humans can review the work that still needs a human.

### Trust

**Can it change my repository without asking?**  
No.

**Will you merge my pull request?**  
No. Approve a cleanup, then you merge.

**Do you train models on our code?**  
We process code to review it and to apply the cleanups you approve. We do not sell your repository as training data. See [Security](/security).

**What if it’s wrong?**  
It would rather miss than invent. You can dismiss a cleanup. You always see the change before it is part of the project.

### Account

**Do I sign in with GitHub?**  
No. Email and password for Refract. GitHub access is the App you install.

**Why two steps?**  
Logging in and granting repository access are different jobs. Keeping them apart keeps permissions clear.

**Can I try without GitHub?**  
You can create an account. The product stays closed until a repository is connected — there is nothing to clean otherwise.

### Money

**Is pricing live?**  
The plans are real. Card checkout is rolling out. Start free.

---

# Docs `/docs`

Documentation is not marketing. Short, useful, no internals.

## Meta

**Title**  
Docs — Refract

**Description**  
Create an account, connect GitHub, and start cleaning AI-generated code.

---

## Section
Docs home

## Goal
Get someone to a first success, then get out of the way.

## Copy

**Headline**  
Documentation

**Intro**  
Everything you need to use Refract.

**Start here**  
1. [Getting started](/docs/getting-started)  
2. [Create an account](/docs/account)  
3. [Connect GitHub](/docs/connect-github)  
4. [Your first cleanup](/docs/first-cleanup)

**Using Refract**  
- [What you’ll see on a pull request](/docs/on-github)  
- [Approve or dismiss](/docs/approve)  
- [The website](/docs/web)  
- [Repositories](/docs/repositories)

**Reference**  
- [FAQ](/docs/faq)  
- [Security](/security)  
- [Limits](/docs/limits)  
- [Troubleshooting](/docs/troubleshooting)

---

## Section
Getting started

## Goal
Time-to-value in one page.

## Copy

**Headline**  
Getting started

**Time**  
About 10 minutes.

**You need**  
A GitHub account, a React / TypeScript repository you can connect, and an email address.

**1. Create your account**  
Go to Get started. Name, email, password. Confirm email if we ask, then sign in.  
This is not “Sign in with GitHub.”

**2. Connect GitHub**  
You’ll land on Connect GitHub. Install the GitHub App, pick the account and repositories, come back, choose which projects Refract should watch.

Until this is done, the main screens stay closed. That’s intentional.

**3. Open a pull request**  
On a connected repo, open a PR. Wait for Refract. If a cleanup is ready, approve it on GitHub.

**4. Use the website when you want the longer view**  
Overview shows what’s connected. Day to day, you stay on the pull request.

**Next**  
[Connect GitHub](/docs/connect-github) · [Your first cleanup](/docs/first-cleanup)

---

## Section
Create an account

## Copy

**Headline**  
Your Refract account

Sign up with name, email, and password.  
Sign in at `/login`.  
Forgot password: we’ll email a reset link if that address has an account.  
Sign out from the app.

This account is not GitHub permission. Connecting repositories is a separate step.

Under Settings → Account you can edit the name we show in the product.

---

## Section
Connect GitHub

## Copy

**Headline**  
Connect GitHub

Refract needs the GitHub App to read the pull request, post one result, and — only after you approve — apply a cleanup.

1. Sign in to Refract  
2. Open Connect GitHub  
3. Install the app: `https://github.com/apps/devrefract/installations/new`  
4. Choose specific repositories (recommended)  
5. Return to Refract and confirm which ones to watch

**Installed vs required**  
Connected means Refract reviews new code. It does not block merges by itself. If you want GitHub to wait on Refract, that’s a required check you set in GitHub — we can point you there in Settings. We never flip that on during install.

**Uninstall**  
Remove the App in GitHub → Settings → Applications. Refract will stop watching those repositories.

---

## Section
Your first cleanup

## Copy

**Headline**  
Your first cleanup

Before you start: account created, GitHub connected, at least one React / TypeScript repository selected.

1. Open a pull request  
2. Find Refract in Checks  
3. Wait until it finishes — pending is not success  
4. Read the short result

**If a cleanup is ready**  
Approve on the check. Refract applies the change to the branch. It looks again. You still merge.

**If it asks you to look**  
It found something it will not change automatically. Read the explanation. Fix it yourself, or leave it — that’s your call.

**If something went wrong**  
We’ll say so. Push a small commit to try again. We will not show a fake green result.

---

## Section
What you’ll see on a pull request

## Copy

**Headline**  
On GitHub

One check. One summary comment, updated in place — not a stack of bot noise.

The check can still be working, look clear, have a cleanup ready, ask you to look, or report an error.

When a cleanup is ready, **Accept** (and **Dismiss**) appear on the check.

**Required checks**  
Optional. Set in GitHub branch rules if you want merges to wait. Connecting the app does not do this for you.

---

## Section
Approve or dismiss

## Copy

**Headline**  
Approve or dismiss

This happens on GitHub, on the Refract check — not as the main button on the website.

**Approve**  
Applies the prepared cleanup to the branch. The check runs again. You merge when you’re ready. This is not auto-merge.

**Dismiss**  
Use when you understand the note and choose not to apply it. It is not a permanent “ignore this forever” for the whole project.

**When Approve is missing**  
There is no safe automatic cleanup. Read the explanation, or wait if the check failed.

---

## Section
The website

## Copy

**Headline**  
The website

After setup, you’ll see:

**Overview** — what’s connected, and later a simple picture of whether the project is getting cleaner. Early accounts often have little history. That’s honest, not broken.

**Repositories** — the projects you chose.

**Pull requests** — recent results, for memory. Live approve still happens on GitHub.

**Insights** — patterns over time, once there is enough history. We don’t invent a score to look healthy.

**Settings** — account, which repositories, and how strictly each one is treated. Billing will live here when checkout ships.

The website is not a second accept inbox.

---

## Section
Repositories

## Copy

**Headline**  
Repositories

Start with one active product repo. Add more later in Settings.

Installing the App on GitHub gives permission. Selecting repositories in Refract chooses what the product watches. You need both.

**Languages**  
Best on React / TypeScript. Other stacks may get little or no coverage. We would rather say that than fake confidence.

---

## Section
Limits

## Copy

**Headline**  
Limits

Refract is good at specific messes that show up in AI-generated React and TypeScript — and at applying a cleanup when that cleanup is safe.

It is not a guarantee that every bug is found. It is not a full human review. It is not a rebuild of your architecture.

If we cannot prove a problem, we stay quiet. If we cannot clean something safely, we don’t offer Approve.

Very large changes may take longer. Plan limits are on the [pricing](/pricing) page.

---

## Section
Troubleshooting

## Copy

**Headline**  
Troubleshooting

**I keep getting sent to Connect GitHub**  
Setup isn’t finished until the App is installed and at least one repository is selected in Refract.

**Wrong GitHub account**  
Install from a browser session logged into the account that owns the repositories.

**The check never appears**  
Confirm the repo is both installed on GitHub and selected in Refract. Wait a minute. Refresh Checks.

**Approve did nothing**  
Use the action on the check, not only the comment. Confirm the App still has permission to write. GitHub branch rules can block the apply — read GitHub’s error.

**Reset email never arrives**  
Check spam. Confirm the address. Try again.

**Still stuck**  
[Contact](/contact) with: what you expected, what happened, the pull request link, and the time (with timezone).

---

# Security `/security`

## Section
Security page

## Goal
Trust for a buyer who will paste code into a vendor. Not a whitepaper.

## Copy

**Headline**  
Your code. Your approval. Nothing silent.

**Body**  
You sign in to Refract with email and password.  
GitHub access is only the App you install, on the repositories you allow.

We read pull requests to review them. We post one result. We apply a cleanup only after you approve.

We do not merge for you.  
We do not sign you in with GitHub just to open the website.  
We do not sell your repository as a product.  
We do not pretend a review succeeded when it failed.

If we see credentials in a pull request, we tell you. Rotate anything that was exposed.

You can uninstall the GitHub App and narrow which repositories we see.

**Report a problem**  
Use [Contact](/contact) and choose Security. We treat that as priority.

## Notes
Not a substitute for a lawyer-reviewed privacy policy. Keep `/privacy` marked draft until counsel.

---

# Contact `/contact`

## Section
Contact

## Copy

**Headline**  
Contact

**Intro**  
Questions about Refract, early teams, billing, or something that broke on a pull request.

**Fields**  
Name  
Email  
Topic: Product · Billing · Security · Other  
Message  
Optional: repository or pull request link

**Submit**  
Send message

**Success**  
Thanks — we’ll reply to that email.

**Error**  
Something went wrong. Try again.

**For bugs, include**  
What you expected, what happened, the pull request link, and the time.

---

# Privacy `/privacy`

## Section
Privacy (draft)

## Goal
Plain language until legal review. Do not publish as final.

## Copy

**Headline**  
Privacy

**Status line**  
This is a working description of how Refract handles accounts and code. A final policy will replace it after legal review.

**Short version**  
Website account: email and password.  
Code access: only through the GitHub App, on repositories you allow.  
We process pull request content to review it, to apply cleanups you approve, and to show you history in the product.  
We do not merge for you.  
We do not sell your repository contents.

**What we collect**  
Account email and name. GitHub installation and repository selection. Review results and the history the product needs.

**Contact**  
Privacy questions go through [Contact](/contact).

**Changes**  
When this policy changes, we update this page and the date.

---

# Terms `/terms`

## Section
Terms (placeholder)

## Copy

**Headline**  
Terms

**Body**  
The full terms will live here. Until they do, using Refract means you agree to connect only repositories you are allowed to connect, and to use the product as offered.

For now, [Contact](/contact) with legal questions.

## Notes
Do not invent legal terms. Ship a real ToS before paid checkout.

---

# 404

## Copy

**Headline**  
This page isn’t here.

**Body**  
The link may be old. The product is not.

**CTA**  
Back to home

---

# App — public experience copy

These screens are not the marketing site. They are the first minutes of the product. They should say the same thing as the website, in a quieter voice.

---

## Section
Sign up `/signup`

## Copy

**Brand panel headline**  
AI wrote it. Make it ready to ship.

**Brand panel sub**  
Create an account, connect GitHub, and keep generated code from becoming the mess you inherit.

**Form title**  
Create account

**Form lede**  
This is your Refract login. Connecting GitHub comes next.

**Fields**  
Name · Email · Password · Confirm password

**Submit**  
Create account

**Busy**  
Creating account…

**Email confirm**  
Check your email to confirm your account, then sign in.

**Footer link**  
Already have an account? Sign in

**Errors**  
Passwords do not match.  
We couldn’t create this account. Try again.  
Auth isn’t configured in this environment. (only if true)

---

## Section
Sign in `/login`

## Copy

**Brand panel headline**  
Welcome back.

**Brand panel sub**  
Sign in to Refract. Connecting GitHub is a separate step, when you need it.

**Form title**  
Sign in

**Form lede**  
Email and password. Not GitHub.

**Submit**  
Sign in

**Busy**  
Signing in…

**Links**  
Forgot password · Create an account

**Error**  
That email and password didn’t match.

---

## Section
Forgot password `/forgot-password`

## Copy

**Brand panel headline**  
Reset your password.

**Brand panel sub**  
We’ll email a link if that address has an account.

**Form title**  
Forgot password

**Submit**  
Send reset link

**Success**  
If an account exists for that address, check your inbox.

**Link**  
Back to sign in

---

## Section
Auth callback `/auth/callback`

## Copy

**Loading**  
Signing you in…

---

## Section
No access `/denied`

## Copy

**Headline**  
No access

**Body**  
This account can’t enter Refract yet. Check the GitHub App permissions, or try another account.

**CTA**  
Back to sign in

---

## Section
Connect GitHub `/install`

## Copy

**Eyebrow**  
GitHub

**Headline**  
Connect GitHub

**Body**  
Install the Refract GitHub App so we can review new code on your repositories. This is not a login — you’re already signed in.

**Primary**  
Install GitHub App

**Secondary**  
I’ve installed — choose repositories

**Note**  
Connecting is not the same as blocking merges. You can turn on stronger protection later in Settings.

---

## Section
Choose repositories `/install/repos`

## Copy

**Headline**  
Choose repositories

**Body**  
Pick the projects Refract should watch. Start with the one you’re actively building.

**Empty**  
No repositories to show. Confirm the GitHub install finished, then refresh.

**Submit**  
Continue

**Busy**  
Saving…

**Error**  
Couldn’t save repositories. Try again.

**Need at least one**  
Select at least one repository to continue.

---

## Section
You’re ready `/install/done`

## Copy

**Eyebrow**  
Ready

**Headline**  
Refract is watching {owner/repo}

**Fallback headline**  
You’re set up

**Body**  
Open a pull request. Refract will meet you there. Approve cleanups on GitHub — not here.

**If a cleanup is already waiting**  
{owner/repo} already has something for you — open the pull request on GitHub.

**If there’s no history yet**  
The first result appears on your next pull request.

**Primary**  
Go to Overview

**Secondary**  
Add repositories

---

## Section
Install error `/install/error`

## Copy

**Headline**  
Couldn’t finish connecting GitHub

**Body**  
The install didn’t complete. Try installing the app again, then choose repositories.

**Primary**  
Try again  
**Secondary**  
Back to sign in

---

## Section
Overview empty / first run

## Copy

**Headline**  
Connect GitHub so Refract can keep generated code clean.

**Next**  
Install the App and pick repositories

**Hint (healthy)**  
Nothing urgent. Approve cleanups on GitHub when they appear.

**Hint (attention)**  
Open the pull request on GitHub to approve or dismiss.

**Needs attention empty**  
Nothing needs you right now.

**Recent empty**  
No history yet. Open a pull request on a connected repository.

**Load error**  
Couldn’t load your data.

---

## Section
Insights empty

## Copy

**Title**  
Insights

**Sub**  
No trends yet

**Body**  
Connect GitHub. After enough real changes, this page shows whether the project is getting cleaner — not a fake score.

---

## Section
Repositories empty

## Copy

**Headline**  
No repositories yet

**Body**  
Connect GitHub and choose the projects you want Refract to watch.

**CTA**  
Connect GitHub

---

## Section
Pull requests empty

## Copy

**Headline**  
No pull requests yet

**Body**  
Open a pull request on a connected repository. Results will show up here. Approve still happens on GitHub.

---

## Section
Settings — Protection

## Copy

**Headline**  
Protection

**Body**  
How strictly Refract treats each repository — and whether you want GitHub to wait on it. Approving a cleanup still happens on GitHub.

**Empty**  
Nothing to protect yet. Add repositories first.

**Installed**  
Reviews new code. Does not block merges by itself.

**Required**  
You’re claiming a required GitHub check. Set that in GitHub too, or the claim is empty.

---

## Section
Settings — Scope

## Copy

**Headline**  
Repositories

**Body**  
Which projects Refract watches. Change this when you add or remove GitHub access.

**CTA**  
Manage on GitHub

---

## Section
Settings — Account

## Copy

**Headline**  
Account

**Body**  
The name and email we use for this login. GitHub is connected separately.

**Sign out**  
Sign out

---

## Section
Generic errors (app)

## Copy

**Offline**  
You’re offline. We’ll load when you’re back.

**Couldn’t load**  
Couldn’t load your data. Retry.

**Couldn’t save**  
Couldn’t save. Nothing else changed.

**Retry**  
Retry

---

## Section
Command palette

## Copy

**Placeholder**  
Go to…

---

# Claims

## Safe to say

- AI-generated code can work and still be hard to maintain.
- Refract is the step after generate.
- It reads the project, not only the last file.
- It finds messy patterns common when code is generated fast.
- It can apply a cleanup after you approve, when that cleanup is safe.
- You stay in control. It will not merge.
- It would rather stay quiet than invent a problem.
- Built first for React and TypeScript on GitHub.
- Account is email and password. GitHub is an App install.

## Do not say

- Works on every language / GitLab / your IDE.
- Rewrites architecture. Reorganizes the whole app.
- Auto-fixes security issues or rotates secrets.
- AI-powered review. Chatbot. Magic.
- Blocks every bad merge just because the App is installed.
- Understands your business.
- Live card checkout (until it is actually live).
- “DevRefract is a merge-time immune system.”
- Any named AI tool authored this pull request.

## Second-string (true, don’t lead)

- Security warnings (advise only)
- Improvement order / “what to clean first”
- History after enough changes
- Required GitHub check (optional, user-configured)
- Multi-file cleanups when they are actually prepared

---

# Screenshot captions

Use these next to product shots. Never as paragraphs of UI chrome.

- Before it becomes the codebase  
- One result. You decide.  
- A cleanup, not a comment thread  
- Quiet when there’s nothing to do  
- You approve. Then it’s real.

---

# Microcopy leftovers

| Spot | Copy |
|------|------|
| Cookie / legal stub | We use what we need to run the product. See Privacy. |
| Loading (app) | Loading… |
| Logo alt | Refract |
| GitHub App link label | Install on GitHub |
| Email confirm subject (if we control it) | Confirm your Refract account |
| Reset subject | Reset your Refract password |

---

*End of website copy. If a line is not in this file, it should not ship on the site.*
