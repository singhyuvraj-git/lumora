import "server-only";
import { prisma } from "@/server/db";
import { AppError } from "@/server/errors";

export interface RateLimitOptions {
  key: string;
  limit: number;
  windowSec: number;
}

export function getWindowStart(windowSec: number, nowMs = Date.now()): Date {
  const windowMs = windowSec * 1000;
  return new Date(Math.floor(nowMs / windowMs) * windowMs);
}

export function computeRetryAfter(windowSec: number, nowMs = Date.now()): number {
  const windowMs = windowSec * 1000;
  const nextWindowMs = (Math.floor(nowMs / windowMs) + 1) * windowMs;
  return Math.max(1, Math.ceil((nextWindowMs - nowMs) / 1000));
}

export async function checkRateLimit(opts: RateLimitOptions): Promise<{
  count: number;
  remaining: number;
  retryAfter: number;
}> {
  const nowMs = Date.now();
  const windowStart = getWindowStart(opts.windowSec, nowMs);

  const rows = await prisma.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimitBucket" ("key", "windowStart", "count")
    VALUES (${opts.key}, ${windowStart}, 1)
    ON CONFLICT ("key", "windowStart")
    DO UPDATE SET "count" = "RateLimitBucket"."count" + 1
    RETURNING "count"
  `;

  const count = Number(rows[0]?.count ?? 1);
  const retryAfter = computeRetryAfter(opts.windowSec, nowMs);

  if (count > opts.limit) {
    throw new AppError(
      "RATE_LIMITED",
      `Too many requests. Please try again in ${retryAfter} seconds.`,
      { retryAfter }
    );
  }

  return {
    count,
    remaining: Math.max(0, opts.limit - count),
    retryAfter,
  };
}
