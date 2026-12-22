export default () => ({
  env: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 5100),
  apiPrefix: process.env.API_PREFIX ?? 'api/v1',
  database: { url: process.env.DATABASE_URL },
  redis: {
    host: process.env.REDIS_HOST ?? 'localhost',
    port: Number(process.env.REDIS_PORT ?? 6379),
    username: process.env.REDIS_USERNAME || undefined,
    password: process.env.REDIS_PASSWORD || undefined,
  },
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET,
    accessTtl: process.env.JWT_ACCESS_TTL ?? '900s',
    refreshSecret: process.env.JWT_REFRESH_SECRET,
    refreshTtl: process.env.JWT_REFRESH_TTL ?? '30d',
  },
  otp: {
    ttlSeconds: Number(process.env.OTP_TTL_SECONDS ?? 300),
    length: Number(process.env.OTP_LENGTH ?? 6),
    smsProvider: process.env.SMS_PROVIDER ?? 'mock',
    whatsappProvider: process.env.WHATSAPP_PROVIDER?.trim(),
    renflairApiKey: process.env.RENFLAIR_WHATSAPP_API_KEY?.trim(),
    appHash: process.env.SMS_APP_HASH ?? '',
  },
  sms: {
    msg91: {
      authKey: process.env.SMS_MSG91_AUTH_KEY ?? '',
      senderId: process.env.SMS_MSG91_SENDER_ID ?? 'ADTMED',
      templateId: process.env.SMS_MSG91_TEMPLATE_ID ?? '',
    },
    twilio: {
      accountSid: process.env.SMS_TWILIO_SID ?? '',
      authToken: process.env.SMS_TWILIO_TOKEN ?? '',
      from: process.env.SMS_TWILIO_FROM ?? '',
    },
  },
  storage: {
    provider: process.env.STORAGE_PROVIDER ?? 'supabase', // supabase | s3 | r2
    bucket: process.env.STORAGE_BUCKET ?? 'aditya-media',
    stagingBucket: process.env.STORAGE_STAGING_BUCKET,
    publicUrl: process.env.STORAGE_PUBLIC_URL ?? '',
    region: process.env.STORAGE_REGION ?? 'auto',
    endpoint: process.env.STORAGE_ENDPOINT ?? '', // set for Cloudflare R2
    accessKeyId: process.env.STORAGE_ACCESS_KEY_ID ?? '',
    secretAccessKey: process.env.STORAGE_SECRET_ACCESS_KEY ?? '',
    videoCdnProvider: process.env.VIDEO_CDN_PROVIDER ?? 'none', // none | bunny | cloudflare
    bunny: {
      libraryId: process.env.STORAGE_BUNNY_LIBRARY_ID ?? '',
      apiKey: process.env.STORAGE_BUNNY_API_KEY ?? '',
      pullZone: process.env.STORAGE_BUNNY_PULL_ZONE ?? '',
    },
    cloudflare: {
      accountId: process.env.STORAGE_CF_ACCOUNT_ID ?? '',
      apiToken: process.env.STORAGE_CF_API_TOKEN ?? '',
    },
  },
  fcm: {
    projectId: process.env.FCM_PROJECT_ID ?? '',
    clientEmail: process.env.FCM_CLIENT_EMAIL ?? '',
    privateKey: process.env.FCM_PRIVATE_KEY ?? '',
  },
  ai: {
    url: process.env.AI_SERVICE_URL ?? 'http://localhost:8000',
    key: process.env.AI_SERVICE_KEY ?? '',
  },
});
