import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  readonly client: Redis;

  constructor(private readonly config: ConfigService) {
    this.client = new Redis({
      host: this.config.get<string>('redis.host') ?? 'localhost',
      port: this.config.get<number>('redis.port') ?? 6379,
      username: this.config.get<string>('redis.username'),
      password: this.config.get<string>('redis.password'),
      maxRetriesPerRequest: null,
      enableReadyCheck: true,
      connectTimeout: 5000,
      lazyConnect: false,
      retryStrategy: (times: number) => Math.min(times * 150, 3000),
    });

    // Always attach an error listener so transient Redis blips never crash Node via unhandled 'error' events.
    this.client.on('error', (err: Error) => {
      this.logger.warn(`Redis error: ${err.message}`);
    });
    this.client.on('ready', () => {
      this.logger.log('Redis connection ready');
    });
  }

  async isHealthy(): Promise<boolean> {
    try {
      const pong = await this.client.ping();
      return pong === 'PONG';
    } catch {
      return false;
    }
  }

  async get<T>(key: string): Promise<T | null> {
    try {
      const raw = await this.client.get(key);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch (err) {
      this.logger.warn(`Redis GET failed for "${key}": ${(err as Error).message}`);
      return null;
    }
  }

  async set(key: string, value: unknown, ttlSeconds?: number): Promise<void> {
    try {
      const raw = JSON.stringify(value);
      if (ttlSeconds && ttlSeconds > 0) await this.client.set(key, raw, 'EX', ttlSeconds);
      else await this.client.set(key, raw);
    } catch (err) {
      this.logger.warn(`Redis SET failed for "${key}": ${(err as Error).message}`);
    }
  }

  async getOrSet<T>(key: string, ttlSeconds: number, loader: () => Promise<T>): Promise<T> {
    const cached = await this.get<T>(key);
    if (cached !== null) return cached;
    const fresh = await loader();
    if (fresh !== null && fresh !== undefined) {
      await this.set(key, fresh, ttlSeconds);
    }
    return fresh;
  }

  async del(key: string): Promise<void> {
    try {
      await this.client.del(key);
    } catch (err) {
      this.logger.warn(`Redis DEL failed for "${key}": ${(err as Error).message}`);
    }
  }

  /**
   * Non-blocking cursor-based prefix invalidation using SCAN (#1, #34).
   * Safe under production load and compatible with ACLs that disable `KEYS`.
   */
  async delByPrefix(prefix: string): Promise<number> {
    let cursor = '0';
    let deleted = 0;
    try {
      do {
        const [nextCursor, keys] = await this.client.scan(
          cursor,
          'MATCH',
          `${prefix}*`,
          'COUNT',
          100,
        );
        cursor = nextCursor;
        if (keys.length > 0) {
          deleted += await this.client.del(...keys);
        }
      } while (cursor !== '0');
    } catch (err) {
      this.logger.warn(`Redis SCAN/DEL failed for "${prefix}*": ${(err as Error).message}`);
    }
    return deleted;
  }

  /** O(1) stateless cross-replica cache namespace version lookup (#1, #34). */
  async getVersion(namespace: string): Promise<string> {
    try {
      return (await this.client.get(`cache:ver:${namespace}`)) ?? '1';
    } catch {
      return '1';
    }
  }

  /** Atomically bumps a cache namespace version across all stateless API replicas. */
  async bumpVersion(namespace: string): Promise<void> {
    try {
      await this.client.incr(`cache:ver:${namespace}`);
    } catch (err) {
      this.logger.warn(`Redis bumpVersion failed for "${namespace}": ${(err as Error).message}`);
    }
  }

  async onModuleDestroy() {
    try {
      await this.client.quit();
    } catch {
      this.client.disconnect();
    }
  }
}
