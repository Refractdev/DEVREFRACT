# How it works — page copy

> **Superseded.** Use [`COPY.md`](./COPY.md) — Product `/product`.

---

# How it works — page copy (historical)

**Nav label:** How it works  
**Title:** How DevRefract works  
**Intro:** From account to Accept — what happens, in order, without buzzwords.

---

## 1. You create an account

Use email and password on the DevRefract website.  
That account is yours. It is **not** “Sign in with GitHub.”

Why separate? Logging into DevRefract and giving DevRefract access to repositories are two different jobs. Keeping them apart keeps permission clear.

**CTA:** Create account → `/signup`

---

## 2. You install the GitHub App

After sign-in you land on **Connect GitHub**.

1. Click **Install GitHub App** — opens GitHub’s install screen for DevRefract.  
2. Choose the account/org and the repositories you want reviewed.  
3. Come back and click **I’ve installed — choose repositories**.  
4. Confirm which repos DevRefract should watch.  

Until this is done, the main product screens stay closed. That is intentional — without GitHub, there is nothing to review.

**Install link:** https://github.com/apps/devrefract/installations/new

---

## 3. Someone opens a pull request

On a connected repo, when a PR opens or gets new commits, GitHub tells DevRefract.  
Our servers queue a job, read the changed files, and run the analysis.

You do not click “scan.” It rides the PR the way checks already do.

---

## 4. You see one Check (and one comment)

DevRefract publishes a GitHub Check named **DevRefract**.

Possible honest results include:

- **Still analyzing** — wait; do not treat this as “passed.”  
- **Looks clear** — nothing urgent from us on this change.  
- **Fix ready** — we found something we can repair safely; Accept is available.  
- **Needs your judgment** — we found something important but will not auto-fix it.  
- **Something went wrong** — analysis failed; we say so instead of faking green.

There is **one** summary comment on the PR, updated in place — not a wall of line noise.

---

## 5. You Accept on GitHub (when a fix is ready)

If a safe fix is ready:

1. Open the Check (or the summary comment).  
2. Choose **Accept**.  
3. DevRefract commits the fix to the PR branch as the bot.  
4. Analysis runs again on the new commit.  

You still merge yourself. We never force-push, never merge the PR for you, never invent a “healthy” result after a failed apply.

If you **Dismiss**, that finding drops out of the open set for this PR. It is not a permanent “ignore forever” training signal.

---

## 6. The web app remembers the longer story

After enough merges, Overview shows whether risky patterns were avoided or still shipped.  
Until then, we show an honest empty state — not a fake chart.

Use the web app for:

- Which repos are connected  
- Protection settings later (optional required check)  
- Account profile  

Do **not** expect a second Accept button on the website. The decision stays on the PR.

---

## What we do not do

- Sign you in with GitHub OAuth  
- Auto-merge or auto-Accept  
- Generate creative rewrites as “fixes”  
- Spam every line of the diff  
- Call “Installed” the same thing as “merges are blocked”

---

## Next

- [Get started](/signup)  
- [Docs: Getting started](./docs/getting-started.md)  
- [Pricing](./pricing.md)  
