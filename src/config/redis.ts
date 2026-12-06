import { Redis } from "ioredis";
import { env } from "./env.ts";
import { logger } from "./logger.ts";

export const redis = env.REDIS_URL
  ? new Redis(env.REDIS_URL, {
      lazyConnect: true,
      maxRetriesPerRequest: 3,
      enableReadyCheck: true,
    })
  : null;

if (redis) {
  redis.on("connect", () => logger.info("Redis connected"));
  redis.on("error", (error: Error) => logger.error({ err: error }, "Redis connection error"));
}

export const connectRedis = async () => {
  if (!redis || redis.status === "ready") return;
  await redis.connect();
};

export const closeRedis = async () => {
  if (redis?.status === "ready" || redis?.status === "connecting") {
    await redis.quit();
  }
};
