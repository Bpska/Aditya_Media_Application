/// <reference types="jest" />
jest.mock('@nestjs/common', () => ({
  Injectable: () => () => undefined,
  Logger: class {
    warn() {}
    log() {}
    error() {}
  },
}));
jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
import { RedisThrottlerStorage } from './redis-throttler.storage';
import type { RedisService } from '../redis/redis.service';

describe('RedisThrottlerStorage', () => {
  it('uses Redis eval for distributed rate limiting when Redis is available', async () => {
    const evalMock = jest.fn().mockResolvedValue([3, 45000, 0, 0]);
    const redis = { client: { eval: evalMock } } as unknown as RedisService;
    const storage = new RedisThrottlerStorage(redis);

    const record = await storage.increment('ip:1.2.3.4', 60000, 120, 0, 'default');

    expect(evalMock).toHaveBeenCalledTimes(1);
    expect(record).toEqual({
      totalHits: 3,
      timeToExpire: 45,
      isBlocked: false,
      timeToBlockExpire: 0,
    });
  });

  it('falls back to in-memory limiting if Redis eval fails', async () => {
    const evalMock = jest.fn().mockRejectedValue(new Error('Redis down'));
    const redis = { client: { eval: evalMock } } as unknown as RedisService;
    const storage = new RedisThrottlerStorage(redis);

    const r1 = await storage.increment('ip:5.6.7.8', 60000, 2, 10000, 'default');
    const r2 = await storage.increment('ip:5.6.7.8', 60000, 2, 10000, 'default');
    const r3 = await storage.increment('ip:5.6.7.8', 60000, 2, 10000, 'default');

    expect(r1.totalHits).toBe(1);
    expect(r1.isBlocked).toBe(false);
    expect(r2.totalHits).toBe(2);
    expect(r2.isBlocked).toBe(false);
    expect(r3.totalHits).toBe(3);
    expect(r3.isBlocked).toBe(true);
    expect(r3.timeToBlockExpire).toBe(10);
  });
});
