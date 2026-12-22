/// <reference types="jest" />
jest.mock('@nestjs/common', () => ({
  Controller: () => () => undefined,
  Get: () => () => undefined,
  Res: () => () => undefined,
  Injectable: () => () => undefined,
  SetMetadata: () => () => undefined,
  Logger: class {
    warn() {}
    log() {}
    error() {}
  },
  HttpStatus: { SERVICE_UNAVAILABLE: 503, OK: 200 },
}));
jest.mock('@nestjs/swagger', () => ({
  ApiTags: () => () => undefined,
  ApiOperation: () => () => undefined,
}));
jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
import { HttpStatus } from '@nestjs/common';
import type { Response } from 'express';
import { HealthController } from './health.controller';
import type { PrismaService } from '../../common/prisma/prisma.service';
import type { RedisService } from '../../common/redis/redis.service';

describe('HealthController', () => {
  it('returns healthy when database and Redis are up', async () => {
    const prisma = { isHealthy: jest.fn().mockResolvedValue(true) } as unknown as PrismaService;
    const redis = { isHealthy: jest.fn().mockResolvedValue(true) } as unknown as RedisService;
    const res = { status: jest.fn() } as unknown as Response;

    const result = await new HealthController(prisma, redis).check(res);

    expect(res.status).not.toHaveBeenCalled();
    expect(result.status).toBe('healthy');
    expect(result.checks).toEqual({ api: 'ok', database: 'ok', redis: 'ok' });
  });

  it('sets 503 Service Unavailable when database is down', async () => {
    const prisma = { isHealthy: jest.fn().mockResolvedValue(false) } as unknown as PrismaService;
    const redis = { isHealthy: jest.fn().mockResolvedValue(true) } as unknown as RedisService;
    const res = { status: jest.fn() } as unknown as Response;

    const result = await new HealthController(prisma, redis).check(res);

    expect(res.status).toHaveBeenCalledWith(HttpStatus.SERVICE_UNAVAILABLE);
    expect(result.status).toBe('unhealthy');
  });
});
