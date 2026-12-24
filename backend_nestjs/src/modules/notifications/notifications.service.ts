import { Injectable, NotFoundException } from '@nestjs/common';
import { NotificationType } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { NotificationsGateway } from './notifications.gateway';
import { PushQueue } from './queue/push.queue';
import { paginate, skip } from '../../common/utils/pagination';

@Injectable()
export class NotificationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: NotificationsGateway,
    private readonly pushQueue: PushQueue,
  ) {}

  private async visibleWhere(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { createdAt: true },
    });
    const broadcastFilter = {
      userId: null,
      reads: { none: { userId } },
      ...(user?.createdAt ? { createdAt: { gte: user.createdAt } } : {}),
    };
    return {
      isRead: false,
      OR: [{ userId }, broadcastFilter],
    };
  }

  async listForUser(userId: string, page: number, limit: number) {
    const where = await this.visibleWhere(userId);
    const [items, total] = await this.prisma.$transaction([
      this.prisma.notification.findMany({
        where,
        skip: skip(page, limit),
        take: limit,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      }),
      this.prisma.notification.count({ where }),
    ]);
    return paginate(
      items.map((item) => ({ ...item, isRead: false })),
      total,
      page,
      limit,
    );
  }

  async create(userId: string | null, type: NotificationType, title: string, body?: string) {
    const n = await this.prisma.notification.create({ data: { userId, type, title, body } });
    this.gateway.emitToUser(userId, n);
    return n;
  }

  async markRead(id: string, userId: string) {
    const notification = await this.prisma.notification.findFirst({
      where: { id, OR: [{ userId }, { userId: null }] },
      select: { userId: true },
    });
    if (!notification) throw new NotFoundException('Notification not found');
    if (notification.userId !== null) {
      // Personal notification: automatically delete once read.
      const deleted = await this.prisma.notification.deleteMany({ where: { id, userId } });
      return { count: deleted.count, deleted: true };
    }
    // Broadcast notification: hide for this user without deleting it for other users.
    await this.prisma.notificationRead.createMany({
      data: [{ notificationId: id, userId }],
      skipDuplicates: true,
    });
    return { count: 1, deleted: true };
  }

  async markAllRead(userId: string) {
    const [personal, broadcasts] = await this.prisma.$transaction([
      this.prisma.notification.deleteMany({
        where: { userId },
      }),
      this.prisma.$executeRaw`
        INSERT INTO notification_reads ("notificationId", "userId")
        SELECT id, ${userId}::uuid FROM notifications WHERE "userId" IS NULL
        ON CONFLICT ("notificationId", "userId") DO NOTHING
      `,
    ]);
    return { count: personal.count + broadcasts, deleted: true };
  }

  async unreadCount(userId: string) {
    const where = await this.visibleWhere(userId);
    const count = await this.prisma.notification.count({ where });
    return { count };
  }

  async broadcast(title: string, body: string) {
    const n = await this.prisma.notification.create({
      data: { userId: null, type: 'system', title, body },
    });
    this.gateway.broadcast(n);
    await this.pushQueue.enqueueBroadcast(title, body);
    return n;
  }
}
