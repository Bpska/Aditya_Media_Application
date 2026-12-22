import { Injectable, Logger, OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common';
import type { MediaTranscodeJob, Prisma } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { StorageService } from './storage/storage.service';
import { VideoProviderService } from './storage/video-provider.service';

const SUBMISSION_WINDOW = 15 * 60_000;
const PROCESSING_WINDOW = 24 * 60 * 60_000;
const STATUS_INTERVAL = 30_000;

@Injectable()
export class MediaTranscodeWorker implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(MediaTranscodeWorker.name);
  private timer?: ReturnType<typeof setTimeout>;
  private stopping = false;

  constructor(
    private readonly db: PrismaService,
    private readonly storage: StorageService,
    private readonly provider: VideoProviderService,
  ) {}

  onApplicationBootstrap() {
    this.schedule();
  }

  onModuleDestroy() {
    this.stopping = true;
    clearTimeout(this.timer);
  }

  private schedule() {
    this.timer = setTimeout(async () => {
      try {
        await this.runOnce();
      } catch {
        this.logger.warn('Could not advance video processing jobs');
      } finally {
        if (!this.stopping) this.schedule();
      }
    }, 5000);
    this.timer.unref();
  }

  async runOnce() {
    const now = new Date();
    const queued = await this.db.mediaTranscodeJob.findFirst({
      where: { state: 'queued', nextRunAt: { lte: now } },
      orderBy: [{ createdAt: 'asc' }, { assetId: 'asc' }],
    });
    if (queued) await this.submit(queued, now);

    const next = await this.db.mediaTranscodeJob.findFirst({
      where: { state: { in: ['submitted', 'submitting'] }, nextRunAt: { lte: now } },
      orderBy: [{ nextRunAt: 'asc' }, { assetId: 'asc' }],
    });
    if (!next) return;
    if (next.state === 'submitting' || Date.now() - next.createdAt.getTime() > PROCESSING_WINDOW) {
      // A provider may already have accepted an interrupted submission. Never submit it twice.
      await this.finish(next, 'failed');
    } else {
      await this.poll(next);
    }
  }

  private snapshot(job: MediaTranscodeJob) {
    return `staging/verified/${job.assetId}.${job.extension}`;
  }

  private async submit(job: MediaTranscodeJob, now: Date) {
    const submitting = await this.db.mediaTranscodeJob.updateMany({
      where: { assetId: job.assetId, state: 'queued' },
      data: { state: 'submitting', nextRunAt: new Date(now.getTime() + SUBMISSION_WINDOW) },
    });
    if (!submitting.count) return;
    const snapshot = this.snapshot(job);
    try {
      await this.storage.copyVerified(job.sourceKey, job.sourceEtag, snapshot, job.contentType);
      const providerId = await this.provider.submit(job.provider, snapshot, job.assetId);
      await this.db.mediaTranscodeJob.updateMany({
        where: { assetId: job.assetId, state: 'submitting' },
        data: { state: 'submitted', providerId, nextRunAt: new Date() },
      });
      await this.storage.removeObject(job.sourceKey, job.sourceEtag);
    } catch {
      this.logger.warn(`Video submission failed for asset ${job.assetId}`);
      await this.finish({ ...job, state: 'submitting' }, 'failed');
    }
  }

  private async poll(job: MediaTranscodeJob) {
    const claimed = await this.db.mediaTranscodeJob.updateMany({
      where: { assetId: job.assetId, state: 'submitted', nextRunAt: job.nextRunAt },
      data: { nextRunAt: new Date(Date.now() + STATUS_INTERVAL) },
    });
    if (!claimed.count) return;
    const status = await this.provider.status(job.provider, job.providerId!);
    if (status.state === 'ready') {
      await this.finish(job, 'succeeded', {
        status: 'ready',
        hlsUrl: status.hlsUrl,
        posterUrl: status.posterUrl,
      });
    } else if (status.state === 'failed') {
      await this.finish(job, 'failed');
    }
  }

  private async finish(
    job: MediaTranscodeJob,
    state: 'failed' | 'succeeded',
    data: Prisma.MediaAssetUpdateManyMutationInput = { status: 'failed' },
  ) {
    const updated = await this.db.$transaction(async (tx) => {
      const result = await tx.mediaTranscodeJob.updateMany({
        where: { assetId: job.assetId, state: job.state },
        data: { state },
      });
      if (!result.count) return false;
      await tx.mediaAsset.updateMany({ where: { id: job.assetId, status: 'processing' }, data });
      return true;
    });
    if (updated) {
      await this.storage.removeObject(this.snapshot(job));
      await this.storage.removeObject(job.sourceKey, job.sourceEtag);
    }
  }
}
