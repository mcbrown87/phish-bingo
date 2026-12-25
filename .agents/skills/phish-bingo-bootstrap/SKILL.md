---
name: phish-bingo-bootstrap
description: Start, restart, or verify the local Phish Bingo app, prepare its development account, and check the sign-in flow.
---

# Phish Bingo Bootstrap

Run from the project root. Install dependencies with `npm ci` if needed.

- For startup or restart, run `npm run bootstrap:session -- --demo`. It starts local Postgres, applies migrations, generates Prisma Client, prepares the development account and demo data, and runs Next.js in the foreground. For a restart, stop the existing Phish Bingo Next.js process first. Confirm its working directory before stopping a process on port 3000.
- If Phish Bingo is already running, reuse the server and run `npm run bootstrap:session -- --seed-only --demo`. The seed preserves existing accounts and cards, so a successful rerun can add zero new cards.
- Confirm that demo seeding succeeds. With the development account, open Results and verify that a seeded show lists Bootstrap User, Riley, and Jules with two cards each. For startup requests without sign-in, verify the seed from its command output and leave the browser session as is. If seeding fails, report the failure.
- Wait for the printed Next.js URL and verify the home page. When a signed-in session is requested, use the available browser tools to visit `/login`, sign in with the development account documented in the README, and confirm the account name appears on the home page. Honor configured `BOOTSTRAP_USER_EMAIL` and `BOOTSTRAP_USER_PASSWORD` values without printing secret overrides. If browser tools are unavailable, report what you verified.
- Leave the app running. If port 3000 belongs to another app, use an available port. Keep `PORT` and `NEXTAUTH_URL` aligned when overriding the defaults.
- Song search requires a Phish.net API key in `.env.local`. Account setup and sign-in can be verified without it.
