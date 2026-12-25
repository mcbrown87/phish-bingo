const { spawnSync } = require('node:child_process');
const { randomBytes } = require('node:crypto');
const { appendFileSync } = require('node:fs');
const { loadEnvConfig } = require('@next/env');
const { compare, hash } = require('bcryptjs');
const { z } = require('zod');
const { seedDemoCards } = require('./seed-demo-cards.cjs');

const localDatabase = 'postgresql://postgres:postgres@127.0.0.1:5433/phish_bingo?schema=public';

function runNpm(...args) {
  const result = spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', args, { stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`npm ${args.join(' ')} exited with ${result.status ?? result.signal}.`);
}

async function main() {
  const args = process.argv.slice(2);
  if (args.some(arg => !['--seed-only', '--demo'].includes(arg)) || new Set(args).size !== args.length) {
    throw new Error('Usage: npm run bootstrap:session [-- --seed-only --demo]');
  }

  loadEnvConfig(process.cwd(), true);
  process.env.DATABASE_URL ||= localDatabase;
  const database = new URL(process.env.DATABASE_URL);
  if (
    !['postgresql:', 'postgres:'].includes(database.protocol) ||
    !['localhost', '127.0.0.1'].includes(database.hostname) ||
    database.port !== '5433' ||
    database.pathname !== '/phish_bingo' ||
    !['public', null].includes(database.searchParams.get('schema')) ||
    [...database.searchParams.keys()].some((key) => key !== 'schema')
  ) {
    throw new Error('Bootstrap requires the local Compose database phish_bingo on port 5433.');
  }

  const email = z.string().trim().max(254).email().toLowerCase().parse(
    process.env.BOOTSTRAP_USER_EMAIL || 'dev+bootstrap@example.com',
  );
  const password = process.env.BOOTSTRAP_USER_PASSWORD || 'phish-bingo-dev-123';
  if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
    throw new Error('Bootstrap password must be at least 8 characters and at most 72 bytes.');
  }

  const port = z.coerce.number().int().min(1).max(65535).parse(process.env.PORT || '3000');
  process.env.NEXTAUTH_URL ||= `http://localhost:${port}`;
  if (!process.env.NEXTAUTH_SECRET && !process.env.AUTH_SECRET) {
    process.env.NEXTAUTH_SECRET = randomBytes(32).toString('base64');
    appendFileSync('.env.local', `\nNEXTAUTH_SECRET="${process.env.NEXTAUTH_SECRET}"\n`, { mode: 0o600 });
  }

  runNpm('run', 'deps:up');
  runNpm('run', 'dev:prepare');

  // Load the client after dev:prepare has generated it for this schema.
  const { PrismaClient } = require('@prisma/client');
  const prisma = new PrismaClient();
  try {
    const { count } = await prisma.user.createMany({
      data: { email, name: 'Bootstrap User', passwordHash: await hash(password, 12) },
      skipDuplicates: true,
    });
    if (count === 0) {
      const user = await prisma.user.findUniqueOrThrow({ where: { email } });
      if (!(await compare(password, user.passwordHash))) {
        throw new Error('That bootstrap email already exists with a different password. Use its password or choose another BOOTSTRAP_USER_EMAIL.');
      }
    }
    if (args.includes('--demo')) await seedDemoCards(prisma, email);
  } finally {
    await prisma.$disconnect();
  }

  console.log(`Bootstrap account ready: ${email}`);
  if (!args.includes('--seed-only')) {
    runNpm('run', 'dev', '--', '--hostname', '127.0.0.1', '--port', String(port));
  }
}

main().catch((error) => {
  console.error(error instanceof z.ZodError ? 'Check BOOTSTRAP_USER_EMAIL and PORT.' : error.message);
  process.exitCode = 1;
});
