/**
 * Fail-fast startup validation for required environment variables.
 * Wired into ConfigModule.forRoot({ validate: validateEnv }).
 */
export function validateEnv(config: Record<string, unknown>): Record<string, unknown> {
  const env = String(config.NODE_ENV ?? 'development');
  if (!['development', 'production', 'test'].includes(env)) {
    throw new Error(`Invalid NODE_ENV "${env}" (expected development | production | test)`);
  }

  const dbUrl = String(config.DATABASE_URL ?? '').trim();
  if (!dbUrl) {
    throw new Error('Missing required environment variable: DATABASE_URL');
  }

  const port = Number(config.PORT ?? 5100);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid PORT "${String(config.PORT)}"`);
  }

  const redisPort = Number(config.REDIS_PORT ?? 6379);
  if (!Number.isInteger(redisPort) || redisPort < 1 || redisPort > 65535) {
    throw new Error(`Invalid REDIS_PORT "${String(config.REDIS_PORT)}"`);
  }

  if (env === 'production') {
    for (const secretKey of ['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET']) {
      const val = String(config[secretKey] ?? '');
      if (val.length < 16 || val === 'dev_access' || val === 'dev_refresh') {
        throw new Error(`Unsafe or missing ${secretKey} in production (must be >= 16 chars)`);
      }
    }
  }

  return config;
}
