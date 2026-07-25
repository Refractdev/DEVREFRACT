# Limits and honesty

We would rather under-promise than look like magic.

## What DevRefract is good at

- Catching specific risky patterns we encode in the engine  
- Offering Accept when we have a concrete fix  
- Keeping the PR conversation to one clear Check + one summary comment  
- Giving the team a place on the web to see what is connected  

## What DevRefract is not

- A full replacement for human review  
- A general “rate my architecture” AI  
- A guarantee that every bug is found  
- A billing product until Stripe is live  

## Stack focus

Best coverage today: **React / TypeScript**.  
Other languages may be ignored or weakly covered — if we do not support a file type well, we should not invent confidence.

## Noisy vs quiet

If we cannot prove a problem, we stay quiet rather than invent findings.  
If we find something we cannot safely auto-fix, we say **needs judgment** instead of a fake Accept.

## Product honesty in the UI

- Pending means pending  
- Errors surface as errors  
- Empty trends mean not enough history — not a fake chart  

## Rate and size limits

Very large PRs or busy periods may queue. Exact quotas will be published when billing and fairness limits ship. Until then, treat early access as best-effort.
