import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { Public } from '../../common/decorators/public.decorator';
import { PrismaService } from '../../common/prisma/prisma.service';
import { RedisService } from '../../common/redis/redis.service';
import { CircuitBreaker } from '../../common/resilience/circuit-breaker';
import { latencySnapshot, prometheusText } from '../../common/observability/metrics';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  @Public()
  @Get('live')
  @ApiOperation({ summary: 'Liveness probe (process is responsive)' })
  live() {
    return {
      status: 'ok',
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    };
  }

  @Public()
  @Get('latency')
  @ApiOperation({ summary: 'Rolling P50/P95/P99 latency and circuit breaker states' })
  latency() {
    return { ...latencySnapshot(), circuits: CircuitBreaker.snapshots() };
  }

  @Public()
  @Get('metrics')
  @ApiOperation({ summary: 'Prometheus metrics' })
  metrics(@Res() res: Response) {
    res.type('text/plain; version=0.0.4').send(prometheusText());
  }

  @Public()
  @Get('ready')
  @ApiOperation({ summary: 'Readiness probe (database and Redis connectivity)' })
  async ready(@Res({ passthrough: true }) res: Response) {
    return this.check(res);
  }

  @Public()
  @Get()
  @ApiOperation({ summary: 'Full health check (returns 503 if database is down)' })
  async check(@Res({ passthrough: true }) res: Response) {
    const [dbOk, redisOk] = await Promise.all([this.prisma.isHealthy(), this.redis.isHealthy()]);
    const checks = {
      api: 'ok',
      database: dbOk ? 'ok' : 'down',
      redis: redisOk ? 'ok' : 'down',
    };
    const healthy = dbOk && redisOk;
    if (!dbOk) {
      res.status(HttpStatus.SERVICE_UNAVAILABLE);
    }
    return {
      status: healthy ? 'healthy' : dbOk ? 'degraded' : 'unhealthy',
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
      checks,
    };
  }
}
