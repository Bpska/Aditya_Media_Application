import { Injectable, Logger } from '@nestjs/common';
import type { ThrottlerStorage } from '@nestjs/throttler';
import type { ThrottlerStorageRecord } from '@nestjs/throttler/dist/throttler-storage-record.interface';
import { RedisService } from '../redis/redis.service';

/**
 * Distributed Redis-backed ThrottlerStorage so rate limits are shared across
 * all horizontally scaled API instances. Falls back to an in-memory map if
 * Redis is temporarily unreachable.
 */
@Injectable()
export class RedisThrottlerStorage implements ThrottlerStorage {
  private readonly logger = new Logger(RedisThrottlerStorage.name);
  private readonly fallback = new Map<
    string,
    { hits: number; expiresAt: number; blockedUntil: number }
  >();

  // Atomic INCR + PEXPIRE + optional block key in a single Redis round-trip.
  private static readonly SCRIPT = `
    local hitKey = KEYS[1]
    local blockKey = KEYS[2]
    local ttlMs = tonumber(ARGV[1])
    local limit = tonumber(ARGV[2])
    local blockMs = tonumber(ARGV[3])

    local blockTtl = redis.call('PTTL', blockKey)
    if blockTtl > 0 then
      local hits = tonumber(redis.call('GET', hitKey) or limit)
      return { hits, math.max(0, redis.call('PTTL', hitKey)), 1, blockTtl }
    end

    local totalHits = redis.call('INCR', hitKey)
    if totalHits == 1 then
      redis.call('PEXPIRE', hitKey, ttlMs)
    end
    local pttl = redis.call('PTTL', hitKey)
    if pttl < 0 then
      redis.call('PEXPIRE', hitKey, ttlMs)
      pttl = ttlMs
    end

    if totalHits > limit and blockMs > 0 then
      redis.call('SET', blockKey, '1', 'PX', blockMs)
      return { totalHits, pttl, 1, blockMs }
    end

    return { totalHits, pttl, 0, 0 }
  `;

  constructor(private readonly redis: RedisService) {}

  async increment(
    key: string,
    ttl: number,
    limit: number,
    blockDuration: number,
    throttlerName: string,
  ): Promise<ThrottlerStorageRecord> {
    const prefix = `throttle:${throttlerName}:${key}`;
    try {
      const res = (await this.redis.client.eval(
        RedisThrottlerStorage.SCRIPT,
        2,
        `${prefix}:hits`,
        `${prefix}:block`,
        ttl,
        limit,
        blockDuration,
      )) as [number, number, number, number];

      return {
        totalHits: Number(res[0]),
        timeToExpire: Math.ceil(Math.max(0, Number(res[1])) / 1000),
        isBlocked: Number(res[2]) === 1,
        timeToBlockExpire: Math.ceil(Math.max(0, Number(res[3])) / 1000),
      };
    } catch (err) {
      this.logger.warn(`Redis throttler fallback for ${throttlerName}: ${(err as Error).message}`);
      return this.incrementFallback(prefix, ttl, limit, blockDuration);
    }
  }

  private incrementFallback(
    key: string,
    ttl: number,
    limit: number,
    blockDuration: number,
  ): ThrottlerStorageRecord {
    const now = Date.now();
    const existing = this.fallback.get(key);

    if (existing && existing.blockedUntil > now) {
      return {
        totalHits: existing.hits,
        timeToExpire: Math.ceil(Math.max(0, existing.expiresAt - now) / 1000),
        isBlocked: true,
        timeToBlockExpire: Math.ceil((existing.blockedUntil - now) / 1000),
      };
    }

    const entry =
      existing && existing.expiresAt > now
        ? { ...existing, hits: existing.hits + 1 }
        : { hits: 1, expiresAt: now + ttl, blockedUntil: 0 };

    let isBlocked = false;
    if (entry.hits > limit && blockDuration > 0) {
      entry.blockedUntil = now + blockDuration;
      isBlocked = true;
    }
    this.fallback.set(key, entry);

    // Opportunistic cleanup to keep fallback map bounded
    if (this.fallback.size > 5000) {
      for (const [k, v] of this.fallback) {
        if (v.expiresAt <= now && v.blockedUntil <= now) this.fallback.delete(k);
      }
    }

    return {
      totalHits: entry.hits,
      timeToExpire: Math.ceil(Math.max(0, entry.expiresAt - now) / 1000),
      isBlocked,
      timeToBlockExpire: isBlocked ? Math.ceil(blockDuration / 1000) : 0,
    };
  }
}
