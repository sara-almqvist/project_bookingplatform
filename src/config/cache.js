import { createClient } from 'redis';
import { logger } from '../utils/logger.js';

let redisClient = null;

if (process.env.REDIS_URL) {
  const client = createClient({
    url: process.env.REDIS_URL,
    socket: {
      reconnectStrategy: false,
    },
  });

  client.on('error', (err) => {
    logger.warn('Redis-varning (kör utan cache)', { message: err.message });
  });

  try {
    await client.connect();
    logger.info('Ansluten till Redis');
    redisClient = client;
  } catch (err) {
    logger.warn('Kunde inte ansluta till Redis. Appen fortsätter utan cache.', {
      message: err.message,
    });
    redisClient = null;
  }
}

export const redis = redisClient;
