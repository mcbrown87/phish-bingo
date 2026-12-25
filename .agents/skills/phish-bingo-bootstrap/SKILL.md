---
name: phish-bingo-bootstrap
description: Start, restart, or verify the local Phish Bingo app, prepare its development account, and check the sign-in flow.
---

# Phish Bingo Bootstrap

Run from the project root. Install dependencies with `npm ci` if needed.

- For ordinary startup, reuse the running Phish Bingo server or run `npm run dev:full`. For a restart, stop the existing Phish Bingo Next.js process first. Confirm its working directory before stopping a process on port 3000.
- To start with the development account, run `npm run bootstrap:session`. It starts local Postgres, applies migrations, generates Prisma Client, prepares the account, and runs Next.js in the foreground. If Phish Bingo is already running, use `npm run bootstrap:session -- --seed-only`.
- Wait for the printed Next.js URL and verify the home page. When a signed-in session is requested, use the available browser tools to visit `/login`, sign in with the development account documented in the README, and confirm the account name appears on the home page. Honor configured `BOOTSTRAP_USER_EMAIL` and `BOOTSTRAP_USER_PASSWORD` values without printing secret overrides. If browser tools are unavailable, report what you verified.
- Leave the app running. If port 3000 belongs to another app, use an available port. Keep `PORT` and `NEXTAUTH_URL` aligned when overriding the defaults.
- Song search requires a Phish.net API key in `.env.local`. Account setup and sign-in can be verified without it.
