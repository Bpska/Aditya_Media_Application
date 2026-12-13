import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../common/prisma/prisma.service';
import { RedisService } from '../../common/redis/redis.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { paginate, skip } from '../../common/utils/pagination';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async findById(id: string) {
    const [user, activeSub] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id },
        include: { myVillage: true, _count: { select: { follows: true } } },
        omit: { passwordHash: true },
      }),
      this.prisma.userSubscription.findFirst({
        where: { userId: id, status: 'active', expiresAt: { gt: new Date() } },
        select: { id: true },
      }),
    ]);
    if (!user || user.status === 'deleted') throw new NotFoundException('User not found');
    const { _count, ...profile } = user;
    return {
      ...profile,
      followedTroupesCount: _count.follows,
      district: profile.myVillage?.district,
      myVillageName: profile.myVillage?.name,
      isSubscribed: Boolean(activeSub),
    };
  }

  async update(id: string, dto: UpdateUserDto) {
    const { password, email, ...rest } = dto;
    const data: Record<string, unknown> = { ...rest };
    if (email !== undefined) {
      data.email = email.trim().toLowerCase();
    }
    if (password !== undefined) {
      data.passwordHash = await bcrypt.hash(password, 10);
    }
    try {
      await this.prisma.user.update({ where: { id }, data });
    } catch (e: unknown) {
      if (typeof e === 'object' && e !== null && 'code' in e && (e as { code?: string }).code === 'P2002') {
        throw new ConflictException('Email is already in use by another account');
      }
      throw e;
    }
    return this.findById(id);
  }

  async followedTroupes(id: string) {
    const follows = await this.prisma.follow.findMany({
      where: { userId: id }, include: { troupe: true }, orderBy: { createdAt: 'desc' },
    });
    return follows.map(({ troupe }) => troupe);
  }

  /**
   * Account deletion (Google Play requirement). Removes the user's personal data
   * and content immediately; the row itself stays only as an anonymous stub so
   * other users' referral history and counts remain consistent.
   */
  async softDelete(id: string) {
    await this.prisma.$transaction([
      this.prisma.comment.deleteMany({ where: { userId: id } }),
      this.prisma.reaction.deleteMany({ where: { userId: id } }),
      this.prisma.androidAccountDevice.deleteMany({ where: { userId: id } }),
      this.prisma.articleLike.deleteMany({ where: { userId: id } }),
      this.prisma.shortBookmark.deleteMany({ where: { userId: id } }),
      this.prisma.bookmark.deleteMany({ where: { userId: id } }),
      this.prisma.follow.deleteMany({ where: { userId: id } }),
      this.prisma.pollVote.deleteMany({ where: { userId: id } }),
      this.prisma.quizAttempt.deleteMany({ where: { userId: id } }),
      this.prisma.pointsLedger.deleteMany({ where: { userId: id } }),
      this.prisma.notification.deleteMany({ where: { userId: id } }),
      this.prisma.chatSession.deleteMany({ where: { userId: id } }), // cascades messages
      this.prisma.villageCorrection.updateMany({ where: { userId: id }, data: { userId: null } }),
      this.prisma.refreshToken.deleteMany({ where: { userId: id } }),
      this.prisma.user.update({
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
    await this.redis.del(`user:status:${id}`);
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
