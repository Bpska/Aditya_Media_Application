import {
  INestApplication,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);
  private readonly pool: Pool;
  private readonly primaryClient: PrismaClient;
  private readonly replicaPools: Pool[] = [];
  private readonly replicas: PrismaClient[] = [];
  private replicaCursor = 0;

  constructor(config: ConfigService) {
    const connectionString = config.get<string>('database.url') ?? process.env.DATABASE_URL;
    const pool = new Pool({
      connectionString,
      max: Number(process.env.DB_POOL_MAX ?? 25),
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    });
    pool.on('error', (err) => {
      // Prevent idle pg pool errors from crashing the process
      Logger.warn(`Postgres pool error: ${err.message}`, PrismaService.name);
    });
    const adapter = new PrismaPg(pool);
    super({ adapter });
    this.pool = pool;
    // Capture the proxied PrismaClient instance returned by Prisma 7's constructor.
    // Returning raw `this` inside a getter loses all model delegates (article, appSetting, etc.).
    this.primaryClient = this;

    // Optional Read Replicas (#22): comma-separated DATABASE_READ_URL
    const replicaUrls = (process.env.DATABASE_READ_URL ?? '')
      .split(',')
      .map((u) => u.trim())
      .filter((u) => u.length > 0 && u !== connectionString);
    for (const replicaUrl of replicaUrls) {
      const rPool = new Pool({
        connectionString: replicaUrl,
        max: Number(process.env.DB_READ_POOL_MAX ?? 30),
        idleTimeoutMillis: 30_000,
        connectionTimeoutMillis: 5_000,
      });
      rPool.on('error', (err) => {
        Logger.warn(`Postgres read-replica pool error: ${err.message}`, PrismaService.name);
      });
      this.replicaPools.push(rPool);
      this.replicas.push(new PrismaClient({ adapter: new PrismaPg(rPool) }));
    }
  }

  /**
   * Round-robin read replica client (#22). Automatically falls back to the
   * primary connection when no `DATABASE_READ_URL` replicas are configured.
   */
  get read(): PrismaClient {
    if (this.replicas.length === 0) return this.primaryClient;
    const idx = this.replicaCursor++ % this.replicas.length;
    return this.replicas[idx];
  }

  async onModuleInit() {
    await this.$connect();
    await Promise.all(
      this.replicas.map((r) =>
        r
          .$connect()
          .catch((err: Error) =>
            this.logger.warn(`Read replica connect failed (falling back): ${err.message}`),
          ),
      ),
    );
    this.logger.log(
      `Database pool connected (${this.replicas.length} read replica${this.replicas.length === 1 ? '' : 's'})`,
    );
  }

  async isHealthy(): Promise<boolean> {
    try {
      await this.$queryRaw`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  }

  async onModuleDestroy() {
    await Promise.allSettled(this.replicas.map((r) => r.$disconnect()));
    await Promise.allSettled(this.replicaPools.map((p) => p.end()));
    await this.$disconnect();
    await this.pool.end();
  }

  async enableShutdownHooks(app: INestApplication) {
    process.on('beforeExit', async () => {
      await app.close();
    });
  }
}
