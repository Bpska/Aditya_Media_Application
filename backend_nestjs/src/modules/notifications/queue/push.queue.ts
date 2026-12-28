import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue, Worker, type Job } from 'bullmq';
import { PushService } from '../push/push.service';

type PushJob = { kind: 'broadcast' | 'user'; title: string; body: string; userId?: string };
type PushDlqEntry = {
  originalJobId?: string;
  payload: PushJob;
  failedReason: string;
  attemptsMade: number;
  failedAt: string;
};

/**
 * Fans out push notifications off the request path using BullMQ with retries,
 * exponential backoff, and a Dead Letter Queue (`push-dlq`, #29) for permanently
 * failed jobs so zero notifications are silently lost.
 */
@Injectable()
export class PushQueue implements OnModuleDestroy {
  private readonly logger = new Logger(PushQueue.name);
  private queue: Queue<PushJob> | null = null;
  private dlq: Queue<PushDlqEntry> | null = null;
  private worker: Worker<PushJob> | null = null;

  constructor(
    private readonly config: ConfigService,
    private readonly push: PushService,
  ) {
    const connection = {
      host: this.config.get<string>('redis.host') ?? 'localhost',
      port: this.config.get<number>('redis.port') ?? 6379,
      username: this.config.get<string>('redis.username') || undefined,
      password: this.config.get<string>('redis.password'),
      maxRetriesPerRequest: null,
    };
    try {
      this.queue = new Queue<PushJob>('push', {
        connection,
        defaultJobOptions: {
          attempts: 3,
          backoff: { type: 'exponential', delay: 2000 },
          removeOnComplete: 500,
          removeOnFail: 1000,
        },
      });
      this.queue.on('error', (err) => this.logger.warn(`Queue error: ${err.message}`));

      this.dlq = new Queue<PushDlqEntry>('push-dlq', {
        connection,
        defaultJobOptions: {
          removeOnComplete: false,
          removeOnFail: false,
        },
      });
      this.dlq.on('error', (err) => this.logger.warn(`DLQ error: ${err.message}`));

      this.worker = new Worker<PushJob>(
        'push',
        async (job: Job<PushJob>) => {
          if (job.data.kind === 'broadcast')
            return this.push.broadcast(job.data.title, job.data.body);
          return this.push.sendToUser(job.data.userId!, job.data.title, job.data.body);
        },
        { connection, concurrency: 8 },
      );
      this.worker.on('failed', (job, err) => {
        this.logger.error(
          `Push job ${job?.id ?? 'unknown'} (${job?.data.kind}) failed: ${err.message}`,
        );
        const maxAttempts = job?.opts.attempts ?? 3;
        if (job && job.attemptsMade >= maxAttempts && this.dlq) {
          void this.dlq
            .add('dead-letter', {
              originalJobId: job.id,
              payload: job.data,
              failedReason: err.message,
              attemptsMade: job.attemptsMade,
              failedAt: new Date().toISOString(),
            })
            .catch((dlqErr: Error) =>
              this.logger.warn(`Failed to persist job to DLQ: ${dlqErr.message}`),
            );
        }
      });
      this.worker.on('error', (err) => this.logger.warn(`Worker error: ${err.message}`));
    } catch (e) {
      this.logger.warn(`Push queue unavailable, will send inline: ${(e as Error).message}`);
    }
  }

  async listDeadLetters(limit = 50) {
    if (!this.dlq) return [];
    const jobs = await this.dlq.getJobs(['waiting', 'delayed', 'failed'], 0, limit - 1);
    return jobs.map((j) => ({ id: j.id, ...j.data }));
  }

  async retryDeadLetter(dlqJobId: string) {
    if (!this.dlq || !this.queue) return { retried: false };
    const job = await this.dlq.getJob(dlqJobId);
    if (!job) return { retried: false };
    await this.queue.add(job.data.payload.kind, job.data.payload);
    await job.remove();
    return { retried: true };
  }

  async enqueueBroadcast(title: string, body: string) {
    if (!this.queue) return this.push.broadcast(title, body);
    try {
      await this.queue.add('broadcast', { kind: 'broadcast', title, body });
    } catch (err) {
      this.logger.warn(
        `Enqueue failed, falling back to inline broadcast: ${(err as Error).message}`,
      );
      return this.push.broadcast(title, body);
    }
  }

  async enqueueUser(userId: string, title: string, body: string) {
    if (!this.queue) return this.push.sendToUser(userId, title, body);
    try {
      await this.queue.add('user', { kind: 'user', userId, title, body });
    } catch (err) {
      this.logger.warn(
        `Enqueue failed, falling back to inline user push: ${(err as Error).message}`,
      );
      return this.push.sendToUser(userId, title, body);
    }
  }

  async onModuleDestroy() {
    await this.worker?.close();
    await this.dlq?.close();
    await this.queue?.close();
  }
}
