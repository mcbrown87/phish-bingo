# Phish Bingo

A Next.js App Router starter with TypeScript, Prisma, PostgreSQL, and Redis.

## Local development

Use Node.js 20.9 or later, npm, and Docker with Compose v2.

```sh
npm ci
cp .env.example .env
npm run dev:full
```

Open <http://localhost:3000>. PostgreSQL runs in Docker on `127.0.0.1:5433` and Next.js runs on the host. The database uses a named volume to persist data across restarts. Redis runs on `127.0.0.1:6379` with disk persistence disabled.

| Command | What it does |
| --- | --- |
| `npm run deps:up` | Start PostgreSQL and Redis and wait for them to become healthy |
| `npm run dev:prepare` | Apply checked-in migrations and generate Prisma Client |
| `npm run dev` | Start Next.js |
| `npm run dev:full` | Run all three steps in order |
| `npm run deps:down` | Stop PostgreSQL and Redis while keeping the database volume |
| `npm run prisma:migrate -- --name <name>` | Create and apply a migration after editing the schema |
| `npm run prisma:studio` | Browse and edit local data |

## Redis Insight

Run `docker compose up -d redisinsight` and open <http://127.0.0.1:5540>. Complete the first-run terms and privacy screen to use the preconfigured **Phish Bingo Cache** connection. Open its key browser and filter by `phish-bingo:v5:*` to inspect cached entries and their remaining TTL. Run `docker compose stop redisinsight` to stop the dashboard.

## Creating and scoring cards

Request a [Phish.net API key](https://phish.net/api/keys/) and set `PHISH_NET_API_KEY` in `.env.local`. Restart Next.js after adding the key. In **Create Cards**, select an upcoming Phish show and generate a card or build one using song search. Card creation closes at the start of the show date in Eastern time. In **Results**, the next scheduled show opens by default. Expand a player to see their cards for the selected show. Signed-in players can see each other’s display names and show cards. Select a past show with saved cards to score them once Phish.net publishes the setlist. Cards created before show selection was added are available under **Cards without a show**.

Saved cards keep the show ID, song IDs, and square positions. The server resolves show and song labels through a one-hour Redis cache. If Redis is unavailable, requests go directly to Phish.net. If Phish.net cannot supply the metadata, Results can still show saved cards by ID. Set `REDIS_URL` to use a shared cache in production.

## Accounts

Set `NEXTAUTH_URL` to the app's URL and `NEXTAUTH_SECRET` to a random secret in `.env.local`. Generate a secret with `openssl rand -base64 32`. Run `npm run dev:full` to apply the user migration and load the settings.

Visit `/login` to create an account or sign in with email and password. PostgreSQL stores the user and bcrypt password hash. NextAuth manages the session cookie.

## Bootstrap a local session

After `npm ci`, run `npm run bootstrap:session` to start PostgreSQL, apply migrations, create or reuse the development account, and start Next.js. The script creates a local NextAuth secret when needed. Open <http://localhost:3000/login> and sign in as `dev+bootstrap@example.com` with `phish-bingo-dev-123`. These credentials are for the local development database.

Use `npm run bootstrap:session -- --seed-only` if Next.js is already running. Set `BOOTSTRAP_USER_EMAIL` and `BOOTSTRAP_USER_PASSWORD` to use different local credentials. The script preserves existing accounts and their passwords.

Run `npm run bootstrap:session -- --seed-only --demo` to add local demo cards using the configured Phish.net API key. The seed gives the bootstrap account, Riley, and Jules two cards each for Nov. 21–22, 1997 and up to two upcoming shows. The bootstrap account has a winning card for each past show. Sign in as `dev+demo-riley@example.com` or `dev+demo-jules@example.com` with `phish-bingo-demo-123` to see another player’s view. Rerunning the seed preserves existing accounts and cards.

The project skill is available as `$phish-bingo-bootstrap` in Codex and `/phish-bingo-bootstrap` in Claude Code.
