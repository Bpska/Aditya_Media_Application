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

  for (const secretKey of ['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET']) {
    const value = String(config[secretKey] ?? '').trim();
    if (!value) throw new Error(`Missing required environment variable: ${secretKey}`);
    if (
      env === 'production' &&
      (value.length < 16 ||
        [
          'dev_access',
          'dev_refresh',
          'change_me_access_secret',
          'change_me_refresh_secret',
        ].includes(value))
    ) {
      throw new Error(`Unsafe ${secretKey} in production`);
    }
  }
  if (String(config.JWT_ACCESS_SECRET).trim() === String(config.JWT_REFRESH_SECRET).trim()) {
    throw new Error('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must differ');
  }

  const whatsappProvider = String(config.WHATSAPP_PROVIDER ?? '').trim();
  if (whatsappProvider && whatsappProvider !== 'renflair') {
    throw new Error('WHATSAPP_PROVIDER must be renflair when set');
  }
  if (whatsappProvider === 'renflair' && !String(config.RENFLAIR_WHATSAPP_API_KEY ?? '').trim()) {
    throw new Error('RENFLAIR_WHATSAPP_API_KEY is required when WHATSAPP_PROVIDER is renflair');
  }
  const otpLength = Number(config.OTP_LENGTH ?? 6);
  if (
    whatsappProvider === 'renflair' &&
    (!Number.isInteger(otpLength) || otpLength < 4 || otpLength > 6)
  ) {
    throw new Error('OTP_LENGTH must be 4, 5, or 6 for WhatsApp verification');
  }

  return config;
}
