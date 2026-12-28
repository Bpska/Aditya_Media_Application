import { Module } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { ConfigModule } from '@nestjs/config';
import { LoggerModule } from 'nestjs-pino';
import { ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ProxyAwareThrottlerGuard } from './common/throttler/proxy-throttler.guard';
import { IdempotencyInterceptor } from './common/interceptors/idempotency.interceptor';
import configuration from './config/configuration';
import { validateEnv } from './config/env.validation';
import { PrismaModule } from './common/prisma/prisma.module';
import { RedisModule } from './common/redis/redis.module';
import { RedisService } from './common/redis/redis.service';
import { RedisThrottlerStorage } from './common/throttler/redis-throttler.storage';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { ArticlesModule } from './modules/articles/articles.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { ShortsModule } from './modules/shorts/shorts.module';
import { VillagesModule } from './modules/villages/villages.module';
import { AstrologyModule } from './modules/astrology/astrology.module';
import { EngagementModule } from './modules/engagement/engagement.module';
import { MediaModule } from './modules/media/media.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { ChatbotModule } from './modules/chatbot/chatbot.module';
import { HealthModule } from './modules/health/health.module';
import { ReferralModule } from './modules/referral/referral.module';
import { LegalModule } from './modules/legal/legal.module';
import { AdminModule } from './modules/admin/admin.module';
import { SocialModule } from './modules/social/social.module';
import { OpportunitiesModule } from './modules/opportunities/opportunities.module';
import { InsuranceModule } from './modules/insurance/insurance.module';
import { FinanceModule } from './modules/finance/finance.module';

const hasPinoPretty = (() => {
  if (process.env.NODE_ENV === 'production') return false;
  try {
    require.resolve('pino-pretty');
    return true;
  } catch {
    return false;
  }
})();

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [configuration], validate: validateEnv }),
    LoggerModule.forRoot({
      pinoHttp: {
        level: process.env.LOG_LEVEL ?? 'info',
        genReqId: (req) => (req as { id?: string }).id ?? randomUUID(),
        transport: hasPinoPretty ? { target: 'pino-pretty' } : undefined,
        redact: {
          paths: [
            'req.headers.authorization',
            'req.headers.cookie',
            'req.body.password',
            'req.body.code',
            'req.body.refreshToken',
          ],
          censor: '[REDACTED]',
        },
        customProps: () => ({ service: 'aditya-media-api', env: process.env.NODE_ENV }),
        formatters: { level: (label: string) => ({ level: label }) },
      },
    }),
    ThrottlerModule.forRootAsync({
      inject: [RedisService],
      useFactory: (redis: RedisService) => ({
        throttlers: [{ ttl: 60_000, limit: 120 }],
        storage: new RedisThrottlerStorage(redis),
      }),
    }),
    PrismaModule,
    RedisModule,
    AuthModule,
    UsersModule,
    ArticlesModule,
    CategoriesModule,
    ShortsModule,
    VillagesModule,
    AstrologyModule,
    EngagementModule,
    MediaModule,
    NotificationsModule,
    ChatbotModule,
    HealthModule,
    ReferralModule,
    LegalModule,
    AdminModule,
    SocialModule,
    InsuranceModule,
    OpportunitiesModule,
    FinanceModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ProxyAwareThrottlerGuard },
    { provide: APP_INTERCEPTOR, useClass: IdempotencyInterceptor },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
