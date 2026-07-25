# Web app overview

**Base path:** after you finish onboarding, product pages open. Until then, you stay on Connect GitHub.

## Main areas

### Overview

Home after setup. Shows that repos are connected and, when there is enough history, simple trends about risky patterns avoided.  
Early accounts often see “not enough data yet” — that is intentional.

### Repositories

List of repos you selected to watch. Entry point to connect or adjust GitHub scope.

### Findings / history (as available)

Memory of past reviews — for learning and audits, not for Accepting a live PR. Live Accept stays on GitHub.

### Settings

- **Account** — name and profile for the product  
- **Scope / Connect GitHub** — App install and which repos are watched  
- **Protection** (when present) — guidance for required checks  
- Billing placeholders until Stripe is live  

## Routes you will hit during setup

| Path | Purpose |
|------|---------|
| `/signup`, `/login` | Email/password account |
| `/forgot-password` | Reset link |
| `/auth/callback` | Return from email confirm / reset |
| `/install` | Install GitHub App |
| `/install/repos` | Pick repositories |
| `/install/done` | Success, then Overview |
| `/logout` | End session |

## What the web app is not

- Not a second Accept inbox that replaces GitHub Checks  
- Not “log in with GitHub” for the website  
- Not a chat with an AI about your code  
