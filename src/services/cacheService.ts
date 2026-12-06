import { redis } from "../config/redis.ts";

export const cacheGet = async <T>(key: string): Promise<T | null> => {
  if (!redis) return null;
  const value = await redis.get(key);
  return value ? JSON.parse(value) as T : null;
};

export const cacheSet = async (key: string, value: unknown, ttlSeconds = 60) => {
  if (!redis) return;
  await redis.set(key, JSON.stringify(value), "EX", ttlSeconds);
};

export const cacheDelete = async (key: string) => {
  if (!redis) return;
  await redis.del(key);
};

export const cacheDeleteByPattern = async (pattern: string) => {
  if (!redis) return;
  let cursor = "0";

  do {
    const [nextCursor, keys] = await redis.scan(cursor, "MATCH", pattern, "COUNT", 100);
    cursor = nextCursor;
    if (keys.length > 0) await redis.del(...keys);
  } while (cursor !== "0");
};
