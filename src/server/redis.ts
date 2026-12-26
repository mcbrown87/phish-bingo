import 'server-only';
import { createClient } from 'redis';

type RedisConnection = {
  client: ReturnType<typeof createRedisClient>;
  ready: Promise<unknown>;
};

const globalRedis = globalThis as typeof globalThis & { phishBingoRedis?: RedisConnection };

function createRedisClient(url: string) {
  return createClient({
    url,
    disableOfflineQueue: true,
    socket: { connectTimeout: 500, reconnectStrategy: false },
  });
}

export async function getRedis() {
  const url = process.env.REDIS_URL?.trim()
    || (process.env.NODE_ENV === 'development' ? 'redis://127.0.0.1:6379' : undefined);
  if (!url) return;

  let connection = globalRedis.phishBingoRedis;
  if (!connection?.client.isOpen) {
    const client = createRedisClient(url);
    client.on('error', () => {
      // The cache is optional. Failed Redis commands fall back to Phish.net.
    });
    connection = { client, ready: client.connect() };
    globalRedis.phishBingoRedis = connection;
  }
  await connection.ready;
  return connection.client.withAbortSignal(AbortSignal.timeout(500));
}
