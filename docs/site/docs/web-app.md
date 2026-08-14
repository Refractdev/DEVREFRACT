# The Refract app

**Base path:** after you finish onboarding, product pages open. Until then, you stay on Connect GitHub.

Refract is the app. Connecting GitHub is a step, not the identity.

## Main areas

### Overview

Home after setup. What’s connected, and later whether the code got cleaner.  
Early accounts often see “not enough data yet” — that is intentional.

### Repositories

Projects you chose.

### History

Past refactors — for memory, not for approving a live change. You approve next to the code.

### Settings

- **Account** — name and profile  
- **Scope / Connect GitHub** — which repos Refract can see  
- **Protection** (when present) — optional required check guidance  
- Billing when checkout ships  

## Routes during setup

| Path | Purpose |
|------|---------|
| `/signup`, `/login` | Email/password account |
| `/forgot-password` | Reset link |
| `/auth/callback` | Return from email confirm / reset |
| `/install` | Connect GitHub |
| `/install/repos` | Pick repositories |
| `/install/done` | Success, then Overview |
| `/logout` | End session |

## What this is not

- Not a second approve inbox  
- Not “log in with GitHub”  
- Not a chat with an AI about your code  
