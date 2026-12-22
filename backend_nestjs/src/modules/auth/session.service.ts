import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { Prisma, UserRole } from '@prisma/client';
import { EventEmitter } from 'node:events';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../common/prisma/prisma.service';
import { RedisService } from '../../common/redis/redis.service';

export interface SessionClaims {
  sub: string;
  sessionId: string;
  role: UserRole;
  kind: 'access' | 'refresh';
  exp: number;
}

const REVOCATIONS = 'auth:session-revoked';

@Injectable()
export class SessionService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(SessionService.name);
  private readonly events = new EventEmitter();
  private readonly instanceId = randomUUID();
  private subscriber?: ReturnType<RedisService['client']['duplicate']>;

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  onModuleInit() {
    const subscriber = this.redis.client.duplicate({ lazyConnect: false, maxRetriesPerRequest: 1 });
    this.subscriber = subscriber;
    subscriber.on('error', () => this.logger.warn('Session revocation subscriber unavailable'));
    subscriber.on('ready', () => {
      void subscriber
        .subscribe(REVOCATIONS)
        .catch(() => this.logger.warn('Could not subscribe to session revocations'));
    });
    subscriber.on('message', (channel: string, message: string) => {
      if (channel !== REVOCATIONS) return;
      const [origin, userId] = message.split(':');
      if (origin !== this.instanceId && userId) this.events.emit('revoke', userId);
    });
  }

  onModuleDestroy() {
    this.subscriber?.disconnect();
  }

  async validate(
    payload: SessionClaims,
    kind: SessionClaims['kind'],
    db: Prisma.TransactionClient = this.prisma,
  ) {
    if (payload.kind !== kind || !payload.sessionId || !payload.sub) {
      throw new UnauthorizedException('Sign in again');
    }
    const session = await db.authSession.findFirst({
      where: {
        id: payload.sessionId,
        userId: payload.sub,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      include: {
        user: { select: { id: true, phone: true, role: true, status: true, deletedAt: true } },
      },
    });
    if (
      !session ||
      session.user.role !== payload.role ||
      session.user.status !== 'active' ||
      session.user.deletedAt
    ) {
      throw new UnauthorizedException('Session is unavailable. Sign in again');
    }
    return session;
  }

  async lockUser(tx: Prisma.TransactionClient, userId: string) {
    await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId}::uuid FOR UPDATE`;
  }

  async activeSocketSessions(ids: string[]) {
    return this.prisma.authSession.findMany({
      where: {
        id: { in: ids },
        revokedAt: null,
        expiresAt: { gt: new Date() },
        user: { status: 'active', deletedAt: null },
      },
      select: { id: true, user: { select: { role: true } } },
    });
  }

  async revokeAll(tx: Prisma.TransactionClient, userId: string) {
    await tx.authSession.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await tx.refreshToken.updateMany({
      where: { userId, revoked: false },
      data: { revoked: true },
    });
    await tx.otpRequest.deleteMany({ where: { staffUserId: userId } });
  }

  notifyRevoked(userId: string) {
    this.events.emit('revoke', userId);
    if (this.redis.client.status === 'ready') {
      void this.redis.client
        .publish(REVOCATIONS, `${this.instanceId}:${userId}`)
        .catch(() => this.logger.warn('Could not publish session revocation'));
    }
  }

  onRevoked(listener: (userId: string) => void) {
    this.events.on('revoke', listener);
    return () => this.events.off('revoke', listener);
  }
}
