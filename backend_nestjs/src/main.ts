import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { json } from 'express';
import { ValidationPipe, Logger } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Logger as PinoLogger } from 'nestjs-pino';
import { randomUUID } from 'crypto';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { initSentry } from './common/observability/sentry';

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
  initSentry();

  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true });
  app.useLogger(app.get(PinoLogger));

  const isProd = (process.env.NODE_ENV ?? 'development') === 'production';
  const prefix = process.env.API_PREFIX ?? 'api/v1';
  app.setGlobalPrefix(prefix);
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(
    (
      req: { id?: string; headers: Record<string, string | undefined> },
      res: { setHeader: (k: string, v: string) => void },
      next: () => void,
    ) => {
      req.id = req.headers['x-request-id'] ?? randomUUID();
      res.setHeader('X-Request-Id', req.id);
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
