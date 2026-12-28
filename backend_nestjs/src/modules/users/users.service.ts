import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { hashPasswordArgon2id, verifyPasswordHash } from '../../common/crypto/password-hash';
import { UpdateUserDto } from './dto/update-user.dto';
import { paginate, skip } from '../../common/utils/pagination';
import { SessionService } from '../auth/session.service';
import { ChangePasswordDto } from './dto/password.dto';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sessions: SessionService,
  ) {}

  async findById(id: string) {
    const [user, activeSub] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id },
        include: { myVillage: true, _count: { select: { follows: true } } },
      }),
      this.prisma.userSubscription.findFirst({
        where: { userId: id, status: 'active', expiresAt: { gt: new Date() } },
        select: { id: true },
      }),
    ]);
    if (!user || user.status === 'deleted') throw new NotFoundException('User not found');
    const { _count, passwordHash, ...profile } = user;
    return {
      ...profile,
      hasPassword: Boolean(passwordHash),
      followedTroupesCount: _count.follows,
      district: profile.myVillage?.district,
      myVillageName: profile.myVillage?.name,
      isSubscribed: Boolean(activeSub),
    };
  }

  async update(id: string, dto: UpdateUserDto) {
    const { email, ...rest } = dto;
    const data: Record<string, unknown> = { ...rest };
    if (email !== undefined) {
      data.email = email.trim().toLowerCase();
    }
    try {
      await this.prisma.user.update({ where: { id }, data });
    } catch (e: unknown) {
      if (
        typeof e === 'object' &&
        e !== null &&
        'code' in e &&
        (e as { code?: string }).code === 'P2002'
      ) {
        throw new ConflictException('Email is already in use by another account');
      }
      throw e;
    }
    return this.findById(id);
  }

  private hashPassword(password: string) {
    if (Buffer.byteLength(password, 'utf8') > 128) {
      throw new BadRequestException('Password must be 128 bytes or fewer');
    }
    return hashPasswordArgon2id(password);
  }

  async setPassword(id: string, sessionId: string, newPassword: string) {
    await this.prisma.$transaction(async (tx) => {
      await this.sessions.lockUser(tx, id);
      const session = await tx.authSession.findFirst({
        where: {
          id: sessionId,
          userId: id,
          revokedAt: null,
          expiresAt: { gt: new Date() },
          otpVerifiedAt: { gte: new Date(Date.now() - 10 * 60_000) },
          user: { role: 'user', status: 'active', deletedAt: null },
        },
      });
      if (!session)
        throw new ForbiddenException('Verify your phone again to set your first password');
      const updated = await tx.user.updateMany({
        where: { id, passwordHash: null },
        data: { passwordHash: await this.hashPassword(newPassword) },
      });
      if (updated.count !== 1)
        throw new ConflictException('Use password change for an existing password');
    });
    return { success: true };
  }

  async changePassword(id: string, sessionId: string, dto: ChangePasswordDto) {
    await this.prisma.$transaction(async (tx) => {
      await this.sessions.lockUser(tx, id);
      const session = await tx.authSession.findFirst({
        where: {
          id: sessionId,
          userId: id,
          revokedAt: null,
          expiresAt: { gt: new Date() },
          user: { status: 'active', deletedAt: null },
        },
        select: { user: { select: { passwordHash: true } } },
      });
      const hash = session?.user.passwordHash;
      const check = await verifyPasswordHash(dto.currentPassword, hash);
      if (!check.valid) {
        throw new UnauthorizedException('Current password is incorrect');
      }
      await tx.user.update({
        where: { id },
        data: { passwordHash: await this.hashPassword(dto.newPassword) },
      });
      await this.sessions.revokeAll(tx, id);
    });
    this.sessions.notifyRevoked(id);
    return { success: true };
  }

  async followedTroupes(id: string) {
    const follows = await this.prisma.follow.findMany({
      where: { userId: id },
      include: { troupe: true },
      orderBy: { createdAt: 'desc' },
    });
    return follows.map(({ troupe }) => troupe);
  }

  /**
   * Account deletion (Google Play requirement). Removes the user's personal data
   * and content immediately; the row itself stays only as an anonymous stub so
   * other users' referral history and counts remain consistent.
   */
  async softDelete(id: string) {
    await this.prisma.$transaction(async (tx) => {
      await this.sessions.lockUser(tx, id);
      await this.sessions.revokeAll(tx, id);
      await Promise.all([
        tx.comment.deleteMany({ where: { userId: id } }),
        tx.reaction.deleteMany({ where: { userId: id } }),
        tx.androidAccountDevice.deleteMany({ where: { userId: id } }),
        tx.articleLike.deleteMany({ where: { userId: id } }),
        tx.shortBookmark.deleteMany({ where: { userId: id } }),
        tx.bookmark.deleteMany({ where: { userId: id } }),
        tx.follow.deleteMany({ where: { userId: id } }),
        tx.pollVote.deleteMany({ where: { userId: id } }),
        tx.quizAttempt.deleteMany({ where: { userId: id } }),
        tx.pointsLedger.deleteMany({ where: { userId: id } }),
        tx.notification.deleteMany({ where: { userId: id } }),
        tx.chatSession.deleteMany({ where: { userId: id } }), // cascades messages
        tx.villageCorrection.updateMany({ where: { userId: id }, data: { userId: null } }),
        tx.refreshToken.deleteMany({ where: { userId: id } }),
        tx.user.update({
          where: { id },
          data: {
            status: 'deleted',
            deletedAt: new Date(),
            phone: `deleted:${id}`,
            name: null,
            avatarUrl: null,
            myRasi: null,
            myVillageId: null,
            referralCode: null,
            points: 0,
            streakCount: 0,
            lastCheckIn: null,
          },
        }),
      ]);
    });
    this.sessions.notifyRevoked(id);
    return { success: true };
  }

  async list(page: number, limit: number) {
    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where: { status: { not: 'deleted' } },
        skip: skip(page, limit),
        take: limit,
        omit: { passwordHash: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.user.count({ where: { status: { not: 'deleted' } } }),
    ]);
    return paginate(items, total, page, limit);
  }
}
