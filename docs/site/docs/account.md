# Create an account

## Sign up

1. Open **Get started** / `/signup`.  
2. Name, email, password (minimum length enforced in the form).  
3. Create account.  

If email confirmation is on, check your inbox before signing in.

## Sign in

`/login` — email and password.

## Reset password

`/forgot-password` — enter email. If an account exists, we send a reset link.  
After the link, you return through `/auth/callback` and can sign in again.

## Sign out

Use **Sign out** in the app (`/logout`). That ends the session on this device.

## What this account is not

- Not your GitHub login  
- Not permission to read repos by itself — you still install the GitHub App  

## Profile

Under **Settings → Account** you can edit display details stored for the product UI.  
Deep billing management will land here later; until then, treat plan copy as placeholder.
