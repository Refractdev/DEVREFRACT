# Troubleshooting

## I cannot open Overview — I keep going to Connect GitHub

Setup is incomplete until:

1. GitHub is connected, and  
2. You selected at least one repository in Refract  

Finish `/install` → `/install/repos` → `/install/done`.

## Connect does nothing / wrong GitHub account

You must be logged into the correct GitHub user or org in the browser.  
Open https://github.com/apps/devrefract/installations/new in a window where that account is active.

## “I’ve connected” but no repos list

- Confirm the connection completed on GitHub (Settings → Applications).  
- Refresh `/install/repos`.  
- Check that Refract was connected on the account that owns the repos.

## Refract never shows up on the change

- Repo is connected on GitHub **and** selected in Refract  
- Backend is running for that environment (local needs a tunnel)  
- Change is on a supported stack (React / TypeScript)  
- Wait a minute; refresh

## Error state

Push a small commit to try again.  
If it keeps failing, note the link and time and contact support.

## Approve did nothing

- Confirm you approved on the result, not only reading the comment  
- Confirm Refract still has permission to write  
- Branch rules can block the apply — read GitHub’s error

## Forgot password email never arrives

- Check spam  
- Confirm the email matches the account  

## Logged out unexpectedly

Sessions expire. Sign in again at `/login`.

## Still stuck

Send:

1. What you tried  
2. Repo + pull request link (if relevant)  
3. Screenshot of the error  
4. Approximate time (with timezone)  
