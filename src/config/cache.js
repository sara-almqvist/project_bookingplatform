import { createClient } from 'redis';

export const redis = process.env.REDIS_URL
  ? createClient({ url: process.env.REDIS_URL })
  : null;

redis.on('error', (err) => {
  console.error('Redis-fel', err.message);
});

await redis.connect();
