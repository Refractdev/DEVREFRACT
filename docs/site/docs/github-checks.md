# GitHub Checks and comments

## What you see on a pull request

### The Check

Named **DevRefract**. It can be:

- **Pending** — still working  
- **Success / failure / neutral** — depending on outcome (we avoid fake “all green” when something is wrong)  
- **With actions** — when a fix is ready, **Accept** (and sometimes **Dismiss**) appear here  

### The comment

One summary comment on the PR — not a wall of bot spam.  
It explains what we found in human language and points you to the Check for Accept.

## What we look for (plain language)

Risky changes that often show up in AI-assisted PRs, for example:

- Secrets or credentials left in code  
- Broken or unsafe auth patterns  
- Dangerous data access  
- Obvious logic mistakes we can prove with rules  

We are **not** a general “AI code reviewer chat.” We run a fixed engine and only offer Accept when we can propose a concrete fix.

## Timing

Reviews start when GitHub tells us about the PR (opened or updated).  
Large PRs take longer. If it stalls, see [Troubleshooting](./troubleshooting.md).

## Branch protection

You can make the DevRefract Check **required** in GitHub branch rules so merges wait for a clear result.  
That is optional and configured on GitHub (and guided later in Settings). DevRefract does not invent merge blocks without that setup.
