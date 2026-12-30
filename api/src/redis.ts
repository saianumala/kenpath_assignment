import { createClient } from 'redis';
import { config } from './config.ts';

export const redisClient = createClient({ url: config.redisUrl });

redisClient.on('error', (error: Error) => {
  console.error('Redis connection error', error);
});

export async function connectRedis(): Promise<void> {
  if (!redisClient.isOpen) {
    await redisClient.connect();
  }
}

export async function disconnectRedis(): Promise<void> {
  if (redisClient.isOpen) {
    await redisClient.quit();
  }
}

export async function invalidateReportsCache(userId: string): Promise<void> {
  await redisClient.incr(`reports:version:${userId}`);
}
