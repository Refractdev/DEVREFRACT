# Security and privacy

Plain-language summary for users. Not a legal substitute for a privacy policy when you publish one.

## What we access

Through the **GitHub App**, with the permissions you grant:

- Pull request metadata and file contents needed to review  
- Ability to post Checks and one summary comment  
- Ability to push a fix commit **only after you Accept**  

Website login uses **email/password** (Supabase Auth). That is separate from GitHub.

## What we do not do

- Ask you to “log in with GitHub” just to open the marketing site or dashboard  
- Auto-merge pull requests  
- Pretend a review succeeded when analysis failed  
- Put Accept as a hidden web-only action while leaving GitHub empty  

## Data we store

Account profile, installation and repository selection, and review history needed for the product (what ran, outcomes, trends).  
Exact retention and subprocessors belong in your published privacy policy when ready.

## Secrets in pull requests

If we find credentials in a PR, that is exactly the kind of risk we try to surface.  
Rotate anything that was exposed — including if it appeared in chat or logs during setup.

## Your controls

- Uninstall the GitHub App  
- Narrow repo selection  
- Delete or disable the DevRefract account (when account deletion is shipped, document the path here)  
- Keep branch protection under your GitHub settings  

## Reporting a vulnerability

Publish a security contact (email or form) on the site. Until then, use your normal founder contact channel and treat reports as priority.
