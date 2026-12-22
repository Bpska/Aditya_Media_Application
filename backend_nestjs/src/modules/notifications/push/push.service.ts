import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../common/prisma/prisma.service';

/**
 * FCM push via firebase-admin. Configure FCM_PROJECT_ID / FCM_CLIENT_EMAIL / FCM_PRIVATE_KEY
 * to enable; without them this is a no-op logger so the app still runs in dev.
 * Register device tokens with POST /users/me/device-token.
 */
@Injectable()
export class PushService implements OnModuleInit {
  private readonly logger = new Logger('PushService');
  private app: import('firebase-admin/app').App | null = null;

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  onModuleInit() {
    const projectId = this.config.get<string>('fcm.projectId');
    const clientEmail = this.config.get<string>('fcm.clientEmail');
    const privateKey = this.config.get<string>('fcm.privateKey');
    if (!projectId || !clientEmail || !privateKey) {
      this.logger.warn(
        'FCM not configured (FCM_PROJECT_ID / FCM_CLIENT_EMAIL / FCM_PRIVATE_KEY); push is disabled',
      );
      return;
    }
    // Lazy require: avoids load cost when push is disabled.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const admin = require('firebase-admin');
    this.app = admin.apps.length
      ? admin.app()
      : admin.initializeApp({
          credential: admin.credential.cert({
            projectId,
            clientEmail,
            privateKey: privateKey.replace(/\\n/g, '\n'),
          }),
        });
  }

  async registerToken(userId: string, token: string, platform: 'android' | 'ios' = 'android') {
    await this.prisma.deviceToken.upsert({
      where: { token },
      update: { userId, platform },
      create: { userId, token, platform },
    });
    return { ok: true };
  }

  async sendToUser(userId: string, title: string, body: string, data?: Record<string, string>) {
    const tokens = await this.prisma.deviceToken.findMany({
      where: { userId, user: this.pushEligibleUser() },
    });
    return this.sendToTokens(
      tokens.map((t) => t.token),
      title,
      body,
      data,
    );
  }

  async broadcast(title: string, body: string, data?: Record<string, string>) {
    const batchSize = 500;
    let cursor: string | undefined;
    let sent = 0;
    let failed = 0;

    while (true) {
      const batch = await this.prisma.deviceToken.findMany({
        where: { user: this.pushEligibleUser() },
        select: { id: true, token: true },
        orderBy: { id: 'asc' },
        take: batchSize,
        ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      });
      if (batch.length === 0) break;
      const res = await this.sendToTokens(
        batch.map((t) => t.token),
        title,
        body,
        data,
      );
      sent += res.sent;
      failed += res.failed;
      cursor = batch[batch.length - 1].id;
      if (batch.length < batchSize) break;
    }

    return { sent, failed };
  }

  private pushEligibleUser() {
    const now = new Date(Date.now() + 330 * 60_000);
    const localMinutes = now.getUTCHours() * 60 + now.getUTCMinutes();
    const quietHours = localMinutes >= 22 * 60 + 30 || localMinutes < 7 * 60;
    return {
      status: 'active' as const,
      notificationsEnabled: true,
      ...(quietHours ? { nightModeEnabled: false } : {}),
    };
  }

  private async sendToTokens(
    tokens: string[],
    title: string,
    body: string,
    data?: Record<string, string>,
  ) {
    if (!this.app || tokens.length === 0) {
      this.logger.log(`[PUSH no-op] "${title}" to ${tokens.length} device(s)`);
      return { sent: 0, failed: 0 };
    }
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const admin = require('firebase-admin');
    const messaging = admin.messaging(this.app);
    let sent = 0;
    let failed = 0;
    const batches: string[][] = [];
    for (let i = 0; i < tokens.length; i += 500) batches.push(tokens.slice(i, i + 500));
    for (const batch of batches) {
      const res = await messaging.sendEachForMulticast({
        tokens: batch,
        notification: { title, body },
        data,
      });
      sent += res.successCount;
      failed += res.failureCount;
      const items: { r: { success: boolean; error?: { code?: string } }; token: string }[] =
        res.responses.map((r: { success: boolean; error?: { code?: string } }, i: number) => ({
          r,
          token: batch[i],
        }));
      const stale = items
        .filter(
          ({ r }) => !r.success && r.error?.code === 'messaging/registration-token-not-registered',
        )
        .map(({ token }) => token);
      if (stale.length)
        await this.prisma.deviceToken.deleteMany({ where: { token: { in: stale } } });
    }
    return { sent, failed };
  }
}
