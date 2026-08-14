# What you’ll see

## The result

GitHub may show the listing name **DevRefract**. That’s GitHub’s label for the connection. The product is **Refract**.

It can be:

- **Still working** — wait; this is not done  
- **Looks clear** — nothing from Refract needs you  
- **Refactor ready** — approve if you want it  
- **Have a look** — explanation, no automatic change  
- **Something went wrong** — we say so; never a fake success  

One summary comment, updated in place — not a wall of bot noise.

## What Refract looks for

Messes that show up when code is generated fast, for example:

- Data fetching mixed into the interface  
- Copied logic  
- Leftover state and effects that don’t clean up  
- Credentials left in the file (warn only — we don’t rewrite secrets)

We are **not** a chatbot reviewing your diff.

## Timing

When a pull request opens or gets new commits. Large changes take longer.

## Required check

Optional. You set that in GitHub if you want shipping to wait. Connecting GitHub does not turn this on.
