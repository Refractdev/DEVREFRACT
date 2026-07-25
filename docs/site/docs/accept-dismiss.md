# Accept and dismiss

## Where this happens

**On GitHub** — on the DevRefract Check — not as the main button in the web app.

Why: the people merging the PR already live in GitHub. Accept should be one click next to the result.

## Accept

1. Open the DevRefract Check.  
2. Choose **Accept** when a fix is ready.  
3. DevRefract commits the fix to the PR branch (as the App).  
4. The Check runs again on the new commit.  
5. You review the commit like any other change, then merge when ready.

Accept is not “auto-merge.” You still own the merge button.

## Dismiss

Use when you understand the finding and choose not to apply the fix (or not to act on it).  
Dismiss is for judgment, not for hiding a broken Check forever when the issue is real — use it when you deliberately disagree.

## When Accept is unavailable

- **Needs judgment** — we will not invent a fix  
- **Error** — analysis failed; retry later  
- **No fix packaged** — we reported something without a safe auto-change  

## Web app role

The website shows history, repos, and setup.  
It does **not** replace Accept on the Check for day-to-day PR work.
