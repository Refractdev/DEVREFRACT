# Troubleshooting

## I cannot open Overview — I keep going to Connect GitHub

Setup is incomplete until:

1. The GitHub App is installed, and  
2. You selected at least one repository in DevRefract  

Finish `/install` → `/install/repos` → `/install/done`.

## Install button does nothing / wrong GitHub account

You must be logged into the correct GitHub user or org in the browser.  
Open https://github.com/apps/devrefract/installations/new in a window where that account is active.

## “I’ve installed” but no repos list

- Confirm the install completed on GitHub (Settings → Applications).  
- Refresh `/install/repos`.  
- Check that the App was installed on the account that owns the repos.  

(If the product still uses demo repo lists in local builds, treat that as a temporary wiring gap — the install itself is still required.)

## Check never appears on the PR

- Repo is in the App install **and** selected in DevRefract  
- Webhook / backend is running for that environment (local needs a tunnel)  
- PR is on a supported stack  
- Wait a minute; hard-refresh the PR Checks tab  

## Check failed / error state

Push a small commit to re-trigger, or re-run the Check if GitHub offers it.  
If it keeps failing, note PR URL and time and contact support.

## Accept did nothing

- Confirm you clicked Accept on the **Check**, not only reading the comment  
- Confirm the App still has write access to contents  
- Branch protection or rulesets may block the bot — check GitHub’s commit/error feedback  

## Forgot password email never arrives

- Check spam  
- Confirm the email matches the account  
- Confirm Auth email settings are enabled in the project environment  

## Logged out unexpectedly

Sessions expire. Sign in again at `/login`. If it happens every minute, cookies or Auth URL config may be wrong for that environment.

## Still stuck

Send:

1. What you tried  
2. Repo + PR link (if relevant)  
3. Screenshot of the Check or error  
4. Approximate time (with timezone)  
