import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue, Worker, type Job } from 'bullmq';
import nodemailer, { type Transporter } from 'nodemailer';
import { CircuitBreaker } from '../../common/resilience/circuit-breaker';
import {
  renderAuditionConfirmationEmail,
  type AuditionConfirmationEmailData,
} from './templates/audition-confirmation.email';

const LOGO_CID = 'aditya-media-logo@adityamedia.in';

type AuditionEmailJob = Omit<
  AuditionConfirmationEmailData,
  'logoSrc' | 'supportEmail' | 'registeredAt'
> & {
  registeredAt: string | Date;
};

function cleanEnv(raw?: string): string {
  return (raw ?? '')
    .trim()
    .replace(/^['"]+|['"]+$/g, '')
    .trim();
}

@Injectable()
export class AuditionMailerService implements OnModuleDestroy {
  private readonly logger = new Logger(AuditionMailerService.name);
  private readonly smtpBreaker = new CircuitBreaker({
    name: 'smtp-mailer',
    failureThreshold: 5,
    resetTimeoutMs: 30_000,
    callTimeoutMs: 18_000,
  });
  private queue: Queue<AuditionEmailJob> | null = null;
  private dlq: Queue<{ payload: AuditionEmailJob; failedReason: string; failedAt: string }> | null =
    null;
  private worker: Worker<AuditionEmailJob> | null = null;

  constructor(private readonly config: ConfigService) {
    if (process.env.NODE_ENV === 'test') return;
    const connection = {
      host: this.config.get<string>('redis.host') ?? 'localhost',
      port: this.config.get<number>('redis.port') ?? 6379,
      username: this.config.get<string>('redis.username') || undefined,
      password: this.config.get<string>('redis.password'),
      maxRetriesPerRequest: null,
    };
    try {
      this.queue = new Queue<AuditionEmailJob>('audition-email', {
        connection,
        defaultJobOptions: {
          attempts: 4,
          backoff: { type: 'exponential', delay: 3_000 },
          removeOnComplete: 500,
          removeOnFail: 1000,
        },
      });
      this.queue.on('error', (err) => this.logger.warn(`Email queue error: ${err.message}`));

      this.dlq = new Queue('audition-email-dlq', {
        connection,
        defaultJobOptions: { removeOnComplete: false, removeOnFail: false },
      });
      this.dlq.on('error', (err) => this.logger.warn(`Email DLQ error: ${err.message}`));

      this.worker = new Worker<AuditionEmailJob>(
        'audition-email',
        async (job: Job<AuditionEmailJob>) => {
          const res = await this.sendAuditionConfirmation({
            ...job.data,
            registeredAt: new Date(job.data.registeredAt),
          });
          if (!res.sent && res.reason !== 'no_email' && res.reason !== 'smtp_unconfigured') {
            throw new Error(res.reason ?? 'SMTP delivery failed');
          }
          return res;
        },
        { connection, concurrency: 5 },
      );
      this.worker.on('failed', (job, err) => {
        const maxAttempts = job?.opts?.attempts ?? 4;
        if (job && job.attemptsMade >= maxAttempts && this.dlq) {
          this.dlq
            .add('email-dead-letter', {
              payload: job.data,
              failedReason: err.message,
              failedAt: new Date().toISOString(),
            })
            .catch(() => undefined);
        }
      });
      this.worker.on('error', (err) => this.logger.warn(`Email worker error: ${err.message}`));
    } catch (err) {
      this.logger.warn(`BullMQ email queue unavailable: ${(err as Error).message}`);
    }
  }

  /**
   * Enqueues audition confirmation emails onto the BullMQ background job queue (#29)
   * so user registration responses return immediately in <20ms instead of blocking on SMTP.
   */
  async enqueueAuditionConfirmation(
    payload: Omit<AuditionConfirmationEmailData, 'logoSrc' | 'supportEmail'>,
  ): Promise<{ queued: boolean }> {
    const jobPayload: AuditionEmailJob = {
      ...payload,
      registeredAt:
        payload.registeredAt instanceof Date
          ? payload.registeredAt.toISOString()
          : payload.registeredAt,
    };
    if (this.queue) {
      try {
        await this.queue.add('confirm', jobPayload, {
          jobId: `aud-mail-${payload.serialNumber}`,
        });
        return { queued: true };
      } catch (err) {
        this.logger.warn(
          `Email queue add failed for ${payload.serialNumber}, sending inline async: ${(err as Error).message}`,
        );
      }
    }
    setImmediate(() => {
      this.sendAuditionConfirmation(payload).catch(() => undefined);
    });
    return { queued: true };
  }

  private buildTransporter(port: number): Transporter | null {
    const user = cleanEnv(process.env.SMTP_USER) || cleanEnv(process.env.SMTP_SUPPORT_EMAIL);
    const pass = cleanEnv(process.env.SMTP_PASS).replace(/\s+/g, '');
    if (!user || !pass) return null;

    const host = cleanEnv(process.env.SMTP_HOST) || 'smtp.gmail.com';
    return nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      requireTLS: port === 587,
      auth: { user, pass },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });
  }

  private resolveLocalLogoPath(): string | null {
    const candidates = [
      resolve(process.cwd(), '..', 'website', 'public', 'brand-logo.jpeg'),
      resolve(process.cwd(), 'public', 'brand-logo.jpeg'),
    ];
    return candidates.find((p) => existsSync(p)) ?? null;
  }

  async sendAuditionConfirmation(
    payload: Omit<AuditionConfirmationEmailData, 'logoSrc' | 'supportEmail'>,
  ): Promise<{ sent: boolean; reason?: string }> {
    const recipient = payload.applicantEmail?.trim();
    if (!recipient) {
      return { sent: false, reason: 'no_email' };
    }

    const primaryPort = Number(cleanEnv(process.env.SMTP_PORT) || 465);
    const primary = this.buildTransporter(primaryPort);
    if (!primary) {
      return { sent: false, reason: 'smtp_unconfigured' };
    }

    const configuredLogo = cleanEnv(process.env.ADITYA_MEDIA_LOGO_URL);
    const localLogo = this.resolveLocalLogoPath();
    const useCid = Boolean(localLogo);
    const logoSrc = useCid
      ? `cid:${LOGO_CID}`
      : configuredLogo || 'https://adityamedia.in/brand-logo.jpeg';
    const supportEmail = cleanEnv(process.env.SMTP_SUPPORT_EMAIL) || 'contact@adityamedia.in';
    const senderEmail = cleanEnv(process.env.SMTP_USER) || supportEmail;
    const from = cleanEnv(process.env.SMTP_FROM) || `Aditya Media Casting <${senderEmail}>`;

    const rendered = renderAuditionConfirmationEmail({
      ...payload,
      logoSrc,
      supportEmail,
    });

    const mailOptions = {
      from,
      to: recipient,
      subject: rendered.subject,
      text: rendered.text,
      html: rendered.html,
      attachments:
        useCid && localLogo
          ? [{ filename: 'aditya-media-logo.jpeg', path: localLogo, cid: LOGO_CID }]
          : undefined,
    };

    return this.smtpBreaker.execute<{ sent: boolean; reason?: string }>(
      async () => {
        try {
          await primary.sendMail(mailOptions);
          this.logger.log(
            `Audition confirmation email sent to ${recipient} (${payload.serialNumber}) via port ${primaryPort}.`,
          );
          return { sent: true };
        } catch (primaryErr) {
          const fallbackPort = primaryPort === 465 ? 587 : 465;
          const fallback = this.buildTransporter(fallbackPort);
          if (!fallback) throw primaryErr;
          await fallback.sendMail(mailOptions);
          this.logger.log(
            `Audition confirmation email sent to ${recipient} (${payload.serialNumber}) via fallback port ${fallbackPort}.`,
          );
          return { sent: true };
        }
      },
      (err) => {
        this.logger.error(
          `SMTP delivery failed/circuit-open for ${recipient} (${payload.serialNumber}): ${err.message}`,
        );
        return { sent: false, reason: err.message };
      },
    );
  }

  async onModuleDestroy() {
    await this.worker?.close();
    await this.queue?.close();
    await this.dlq?.close();
  }
}
