# Repositories and protection

## Selecting repositories

During onboarding (`/install/repos`) you choose which repos DevRefract watches.

Tips:

- Start with one active product repo  
- Prefer repos you own or can install Apps on  
- You can add more later via Settings / Connect GitHub  

## Installed vs watching

Installing the App on GitHub and selecting repos in DevRefract both matter:

1. GitHub install = permission  
2. Selection in DevRefract = which repos we treat as in-scope for the product UI  

If something looks “connected on GitHub” but empty in the app, finish **choose repositories**.

## Protection levels (plain language)

| Level | What it means |
|-------|----------------|
| **Watching** | We review PRs and post Checks. You can merge without us if GitHub allows it. |
| **Required check** | Your branch rules require DevRefract to finish before merge. Stronger; set on GitHub. |

We do not silently change your branch protection during first install.

## Languages and stack

First focus: **React / TypeScript** repositories.  
Other stacks may get weaker or no coverage until we expand — we would rather say so than pretend.

## Org installs

If you install for an organization, you need permission to install Apps on that org.  
Personal accounts install under your user.
