# FAQ

## Product

**What is DevRefract?**  
A pull request review tool that looks for risky changes (especially common in AI-assisted code) and can offer a one-click Accept fix on GitHub Checks.

**Is this an AI chatbot for code review?**  
No. Analysis is a fixed engine. We do not charge you per chat message for the core review.

**Do I Accept fixes in the website?**  
No. Accept (and dismiss) live on the **GitHub Check**. The website is for account, repos, and memory.

## Account and GitHub

**Do I sign in with GitHub?**  
No. The website uses **email and password**. GitHub access is only through the **GitHub App** install.

**Why two steps — account then App?**  
Your login and your repo access are separate on purpose. That keeps the website auth simple and GitHub permissions clear.

**Can I use DevRefract without installing the App?**  
You can create an account, but product screens stay locked until the App is installed and repos are selected.

## Reviews

**Why is the Check still pending?**  
Large PRs or busy queues take time. If it never finishes, see [Troubleshooting](./troubleshooting.md).

**Why no Accept button?**  
Only when we have a concrete, safe fix ready. “Needs judgment” and errors do not get Accept.

**Will you auto-merge my PR?**  
Never. Accept only commits a fix to the branch. You merge.

## Billing

**Is pricing live?**  
Checkout is not live yet. See [Pricing](../pricing.md) for intended direction and honesty about status.

## Privacy

**Do you train models on our code?**  
See [Security and privacy](./security.md). Short version: we process code to review PRs; we are not selling your repo as training fodder.

## Support

**Something broke — where do I go?**  
[Troubleshooting](./troubleshooting.md), then contact us with the repo name, PR number, and what you expected vs what you saw.
