# Phish Bingo

A Next.js App Router starter with TypeScript, Prisma, and PostgreSQL.

## Local development

Use Node.js 20.9 or later, npm, and Docker with Compose v2.

```sh
npm ci
cp .env.example .env
npm run dev:full
```

Open <http://localhost:3000>. PostgreSQL runs in Docker on `127.0.0.1:5433` and Next.js runs on the host. The database uses a named volume to persist data across restarts.

| Command | What it does |
| --- | --- |
| `npm run deps:up` | Start PostgreSQL and wait for it to become healthy |
| `npm run dev:prepare` | Apply checked-in migrations and generate Prisma Client |
| `npm run dev` | Start Next.js |
| `npm run dev:full` | Run all three steps in order |
| `npm run deps:down` | Stop PostgreSQL while keeping the volume |
| `npm run prisma:migrate -- --name <name>` | Create and apply a migration after editing the schema |
| `npm run prisma:studio` | Browse and edit local data |

## Creating and scoring cards

Request a [Phish.net API key](https://phish.net/api/keys/) and set `PHISH_NET_API_KEY` in `.env.local`. Restart Next.js after adding the key. In **Create Cards**, select an upcoming Phish show and generate a card or build one using song search. Card creation closes at the start of the show date in Eastern time. In **Results**, select a past show to score its cards once Phish.net publishes the setlist. Cards created before show selection was added are available under **Cards without a show**.

## Accounts

Set `NEXTAUTH_URL` to the app's URL and `NEXTAUTH_SECRET` to a random secret in `.env.local`. Generate a secret with `openssl rand -base64 32`. Run `npm run dev:full` to apply the user migration and load the settings.

Visit `/login` to create an account or sign in with email and password. PostgreSQL stores the user and bcrypt password hash. NextAuth manages the session cookie.

## Bootstrap a local session

After `npm ci`, run `npm run bootstrap:session` to start PostgreSQL, apply migrations, create or reuse the development account, and start Next.js. The script creates a local NextAuth secret when needed. Open <http://localhost:3000/login> and sign in as `dev+bootstrap@example.com` with `phish-bingo-dev-123`. These credentials are for the local development database.

Use `npm run bootstrap:session -- --seed-only` if Next.js is already running. Set `BOOTSTRAP_USER_EMAIL` and `BOOTSTRAP_USER_PASSWORD` to use different local credentials. The script preserves existing accounts and their passwords.

The project skill is available as `$phish-bingo-bootstrap` in Codex and `/phish-bingo-bootstrap` in Claude Code.
