# Install the GitHub App

## Why you need it

DevRefract reviews code on GitHub. The App is how GitHub allows us to:

- Read files on pull requests  
- Post a Check and a summary comment  
- Commit a fix **after you Accept**  

Without the App, the web account alone cannot protect merges.

## Install

1. Sign in to DevRefract.  
2. Go to `/install` (you are sent here automatically if setup is incomplete).  
3. Click **Install GitHub App** →  
   https://github.com/apps/devrefract/installations/new  
4. Choose **Only select repositories** (recommended) or all repos.  
5. Confirm installation on GitHub.  
6. Back in DevRefract: **I’ve installed — choose repositories**.  
7. Tick the repos to watch → **Continue**.  

## Permissions (plain language)

We ask GitHub for access to:

- **Checks** — post the DevRefract result  
- **Contents** — read code; write a fix commit when you Accept  
- **Pull requests & issues** — read PR info; update the single summary comment  

We do not ask you to “log in as you” with OAuth for the website.

## Installed vs required

| State | Meaning |
|-------|---------|
| **Installed** | We review PRs and post Checks. Merges are not blocked by us unless you set that up. |
| **Required check** (optional later) | Branch rules say the DevRefract Check must pass before merge. |

You can enable stronger protection later in Settings. Onboarding never forces that quiz.

## Manage repos later

**Settings → Scope** (or Connect GitHub again) to change which repositories are in play.

## Uninstall

Remove the App from GitHub → **Settings → Applications** (or org install settings).  
DevRefract will stop receiving events for those repos.
