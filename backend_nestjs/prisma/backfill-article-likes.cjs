const { Pool } = require('pg');
const Redis = require('ioredis');

const redis = new Redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: Number(process.env.REDIS_PORT || 6379),
  username: process.env.REDIS_USERNAME || undefined,
  password: process.env.REDIS_PASSWORD || undefined,
  maxRetriesPerRequest: 1,
  lazyConnect: true,
});
const db = new Pool({ connectionString: process.env.DATABASE_URL });
const likeTtlSeconds = 365 * 86400;
const id = '[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}';
const legacyKey = new RegExp(`^article:like:(${id}):(${id})$`, 'i');

async function backfill() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
  await redis.connect();
  let imported = 0;
  let cursor = '0';
  do {
    const [next, keys] = await redis.scan(cursor, 'MATCH', 'article:like:*', 'COUNT', 250);
    cursor = next;
    const matches = keys.map((key) => legacyKey.exec(key)).filter(Boolean);
    if (!matches.length) continue;

    const pipeline = redis.pipeline();
    for (const [key] of matches) {
      pipeline.get(key);
      pipeline.ttl(key);
    }
    const values = await pipeline.exec();
    const now = Date.now();
    const rows = matches.flatMap(([key, articleId, userId], index) => {
      const [valueError, value] = values[index * 2];
      const [ttlError, ttl] = values[index * 2 + 1];
      if (valueError || ttlError) throw valueError || ttlError;
      if (value !== 'true' || ttl === -2) return [];
      const age = ttl >= 0 ? Math.max(0, likeTtlSeconds - ttl) : 0;
      return [{ key, articleId, userId, createdAt: new Date(now - age * 1000) }];
    });
    if (!rows.length) continue;

    const result = await db.query(
      `INSERT INTO article_likes ("userId", "articleId", "createdAt")
       SELECT old."userId", old."articleId", old."createdAt"
       FROM jsonb_to_recordset($1::jsonb) AS old("userId" uuid, "articleId" uuid, "createdAt" timestamp)
       JOIN users u ON u.id = old."userId" AND u."deletedAt" IS NULL
       JOIN articles a ON a.id = old."articleId" AND a."deletedAt" IS NULL
       ON CONFLICT DO NOTHING`,
      [JSON.stringify(rows)],
    );
    imported += result.rowCount;
    await redis.del(...rows.map(({ key }) => key));
  } while (cursor !== '0');
  console.log(`Imported ${imported} legacy article likes.`);
}

backfill().catch((error) => {
  console.error('Article-like backfill failed:', error.message);
  process.exitCode = 1;
}).finally(async () => {
  redis.disconnect();
  await db.end();
});
