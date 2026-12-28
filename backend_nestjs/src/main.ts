import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { json } from 'express';
import { ValidationPipe, Logger } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Logger as PinoLogger } from 'nestjs-pino';
import { randomUUID } from 'crypto';
import { monitorEventLoopDelay } from 'node:perf_hooks';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { initSentry } from './common/observability/sentry';
import { initTracing } from './common/observability/tracing';
import { metricsAndTimeoutMiddleware } from './common/observability/metrics';
import { brotliCompressionMiddleware } from './common/middleware/brotli-compression.middleware';

/**
 * Refuse to boot in production with placeholder secrets. This is the single
 * most common way a staging config accidentally ships as "secure" production.
 */
function assertProductionSecretsAreSet() {
  if ((process.env.NODE_ENV ?? 'development') !== 'production') return;
  const insecureDefaults: Record<string, string> = {
    JWT_ACCESS_SECRET: 'dev_access',
    JWT_REFRESH_SECRET: 'dev_refresh',
  };
  const problems: string[] = [];
  for (const [key, bad] of Object.entries(insecureDefaults)) {
    const value = process.env[key];
    if (!value || value === bad) problems.push(key);
  }
  if (
    (process.env.SMS_PROVIDER ?? 'mock') === 'mock' &&
    process.env.WHATSAPP_PROVIDER?.trim() !== 'renflair'
  ) {
    problems.push('Configure a live SMS or WhatsApp OTP provider');
  }
  if (problems.length) {
    console.error(
      `Refusing to start in production with unset/default secrets: ${problems.join(', ')}`,
    );
    process.exit(1);
  }
}

async function bootstrap() {
  assertProductionSecretsAreSet();
  initTracing();
  initSentry();

  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true });
  app.useLogger(app.get(PinoLogger));

  const isProd = (process.env.NODE_ENV ?? 'development') === 'production';
  const prefix = process.env.API_PREFIX ?? 'api/v1';
  app.setGlobalPrefix(prefix);
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'none'"],
          frameAncestors: ["'none'"],
          baseUri: ["'none'"],
          formAction: ["'none'"],
        },
      },
      hsts: { maxAge: 63_072_000, includeSubDomains: true, preload: true },
      referrerPolicy: { policy: 'no-referrer' },
    }),
  );

  // Force HTTPS in production behind reverse proxy (#19), excluding local health probes
  const forceHttps = isProd && process.env.FORCE_HTTPS !== 'false';
  // Backpressure (#26) & Graceful Shutdown (#27) state
  const maxInflight = Number(process.env.MAX_INFLIGHT_REQUESTS ?? 1500);
  const maxLoopLagMs = Number(process.env.MAX_EVENT_LOOP_LAG_MS ?? 450);
  const loopMonitor = monitorEventLoopDelay({ resolution: 20 });
  loopMonitor.enable();
  let inFlightRequests = 0;
  let isShuttingDown = false;

  app.use(
    (
      req: {
        id?: string;
        url?: string;
        headers: Record<string, string | undefined>;
      },
      res: {
        statusCode: number;
        setHeader: (k: string, v: string) => void;
        end: (body?: string) => void;
        on: (ev: string, cb: () => void) => void;
      },
      next: () => void,
    ) => {
      req.id = req.headers['x-request-id'] ?? randomUUID();
      res.setHeader('X-Request-Id', req.id);

      const isHealthCheck = (req.url ?? '').includes('/health');
      if (
        forceHttps &&
        !isHealthCheck &&
        req.headers['x-forwarded-proto'] === 'http' &&
        req.headers.host
      ) {
        res.statusCode = 308;
        res.setHeader('Location', `https://${req.headers.host}${req.url ?? '/'}`);
        res.end();
        return;
      }

      if (isShuttingDown && !isHealthCheck) {
        res.statusCode = 503;
        res.setHeader('Connection', 'close');
        res.setHeader('Retry-After', '2');
        res.setHeader('Content-Type', 'application/json');
        res.end(
          JSON.stringify({
            success: false,
            error: { message: 'Server is restarting, retry shortly' },
          }),
        );
        return;
      }

      const currentLagMs = loopMonitor.mean / 1e6;
      if (
        !isHealthCheck &&
        (inFlightRequests >= maxInflight ||
          (Number.isFinite(currentLagMs) && currentLagMs > maxLoopLagMs))
      ) {
        res.statusCode = 503;
        res.setHeader('Retry-After', '2');
        res.setHeader('Content-Type', 'application/json');
        res.end(
          JSON.stringify({
            success: false,
            error: { message: 'Server busy (backpressure), please retry' },
          }),
        );
        return;
      }

      inFlightRequests++;
      let settled = false;
      const decrement = () => {
        if (!settled) {
          settled = true;
          inFlightRequests = Math.max(0, inFlightRequests - 1);
        }
      };
      res.on('finish', decrement);
      res.on('close', decrement);
      if (isShuttingDown) {
        res.setHeader('Connection', 'close');
      }
      next();
    },
  );
  const corsOrigins = (process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  if (corsOrigins.length === 0) {
    // '*' + credentials:true is both meaningless to browsers (they reject it) and a
    // configuration smell: fail fast in prod, warn loudly in dev instead of silently
    // falling back to a wildcard that looks like it's "working".
    if (isProd) {
      console.error('Refusing to start: CORS_ORIGINS is empty in production.');
      process.exit(1);
    }
    Logger.warn(
      'CORS_ORIGINS not set; allowing http://localhost:3100 for local dev only.',
      'Bootstrap',
    );
    corsOrigins.push('http://localhost:3100');
  }
  app.enableCors({ origin: corsOrigins, credentials: true });
  app.use(metricsAndTimeoutMiddleware);
  app.use(brotliCompressionMiddleware);
  app.use(json({ limit: '30mb' }));
  app.set('trust proxy', 1); // behind Nginx/Caddy/load balancer: trust X-Forwarded-* for correct req.ip

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(new TransformInterceptor());
  app.enableShutdownHooks();

  if (!isProd) {
    const config = new DocumentBuilder()
      .setTitle('Aditya Media API')
      .setDescription('Backend API for the Aditya Media app — Logisaar Technology Pvt Ltd')
      .setVersion('1.0')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup(`${prefix}/docs`, app, document);
  }

  const port = Number(process.env.PORT ?? 5100);
  const server = await app.listen(port);
  // Keep-alive slightly above standard 60s load-balancer idle timeout to prevent 502s.
  server.keepAliveTimeout = 65_000;
  server.headersTimeout = 66_000;

  // Graceful shutdown (#27): stop accepting new traffic, drain in-flight requests, close DB & Redis
  const gracefulShutdown = async (signal: string) => {
    if (isShuttingDown) return;
    isShuttingDown = true;
    loopMonitor.disable();
    Logger.log(
      `Received ${signal}: draining ${inFlightRequests} in-flight request(s)...`,
      'Shutdown',
    );
    const forceTimer = setTimeout(() => {
      Logger.warn('Graceful shutdown timeout reached; forcing exit', 'Shutdown');
      process.exit(1);
    }, 15_000);
    forceTimer.unref();
    try {
      await app.close();
      Logger.log('Clean shutdown complete.', 'Shutdown');
      process.exit(0);
    } catch (err) {
      Logger.error('Error during graceful shutdown', (err as Error).stack, 'Shutdown');
      process.exit(1);
    }
  };
  process.once('SIGTERM', () => void gracefulShutdown('SIGTERM'));
  process.once('SIGINT', () => void gracefulShutdown('SIGINT'));

  process.on('unhandledRejection', (reason) => {
    Logger.error(
      'Unhandled promise rejection',
      reason instanceof Error ? reason.stack : String(reason),
      'Process',
    );
  });
  process.on('uncaughtException', (err) => {
    Logger.error('Uncaught exception', err.stack ?? err.message, 'Process');
  });

  Logger.log(`Aditya Media API running on http://localhost:${port}/${prefix}`, 'Bootstrap');
}
bootstrap();
