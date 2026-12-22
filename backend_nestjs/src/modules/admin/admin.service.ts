import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { RedisService } from '../../common/redis/redis.service';
import { AdjustPointsDto, AdminArticleListDto, AdminListDto } from './dto/admin.dto';
import { SessionService } from '../auth/session.service';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly sessions: SessionService,
  ) {}

  private audit(
    actorId: string,
    action: string,
    entity: string,
    entityId?: string,
    meta?: Prisma.InputJsonValue,
  ) {
    return this.prisma.auditLog.create({ data: { actorId, action, entity, entityId, meta } });
  }

  async stats() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const since = new Date(Date.now() - 29 * 86400000);
    since.setHours(0, 0, 0, 0);

    const [
      users,
      newToday,
      articles,
      published,
      hiddenComments,
      comments,
      topArticles,
      recent,
      recentAudit,
      topStreaks,
      langGroups,
      statusGroups,
      shortAgg,
      todayPollVotes,
      todayQuizAttempts,
      pendingCorrections,
    ] = await Promise.all([
      this.prisma.user.count({ where: { role: 'user', deletedAt: null } }),
      this.prisma.user.count({ where: { createdAt: { gte: today }, role: 'user' } }),
      this.prisma.article.count({ where: { deletedAt: null } }),
      this.prisma.article.count({ where: { status: 'published', deletedAt: null } }),
      this.prisma.comment.count({ where: { isHidden: true } }),
      this.prisma.comment.count(),
      this.prisma.article.findMany({
        where: { status: 'published', deletedAt: null },
        orderBy: { viewCount: 'desc' },
        take: 5,
        select: { id: true, title: true, viewCount: true, language: true },
      }),
      this.prisma.$queryRaw<{ day: Date; count: number }[]>`
          SELECT DATE("createdAt") AS day, COUNT(*)::int AS count
          FROM users
          WHERE role = 'user' AND "createdAt" >= ${since}
          GROUP BY 1
        `,
      this.prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 8 }),
      this.prisma.user.findMany({
        where: { role: 'user', deletedAt: null, streakCount: { gt: 0 } },
        orderBy: [{ streakCount: 'desc' }, { points: 'desc' }],
        take: 5,
        select: { id: true, name: true, phone: true, streakCount: true, points: true },
      }),
      this.prisma.article.groupBy({
        by: ['language'],
        where: { deletedAt: null },
        _count: { id: true },
      }),
      this.prisma.article.groupBy({
        by: ['status'],
        where: { deletedAt: null },
        _count: { id: true },
      }),
      this.prisma.jatraShort.aggregate({
        where: { deletedAt: null },
        _sum: { viewCount: true },
      }),
      this.prisma.pollVote.count({ where: { createdAt: { gte: today } } }),
      this.prisma.quizAttempt.count({ where: { createdAt: { gte: today } } }),
      this.prisma.villageCorrection.count({ where: { status: 'pending' } }),
    ]);

    const actorIds = [...new Set(recentAudit.map((a) => a.actorId))];
    const actors = actorIds.length
      ? await this.prisma.user.findMany({
          where: { id: { in: actorIds } },
          select: { id: true, name: true, phone: true },
        })
      : [];
    const actorName = new Map(actors.map((a) => [a.id, a.name ?? a.phone]));
    const recentActivity = recentAudit.map((a) => ({
      id: a.id,
      actor: actorName.get(a.actorId) ?? 'Unknown',
      action: a.action,
      entity: a.entity,
      createdAt: a.createdAt,
    }));

    const perDay = new Map<string, number>();
    for (let i = 0; i < 30; i++) {
      perDay.set(new Date(since.getTime() + i * 86400000).toISOString().slice(0, 10), 0);
    }
    for (const row of recent) {
      const k = new Date(row.day).toISOString().slice(0, 10);
      if (perDay.has(k)) perDay.set(k, Number(row.count));
    }
    const langLabel: Record<string, string> = { od: 'Odia', en: 'English', hi: 'Hindi' };
    const articlesByLanguage = langGroups.map((g) => ({
      language: langLabel[g.language] ?? g.language,
      count: g._count.id,
    }));
    const articlesByStatus = statusGroups.map((g) => ({
      status: g.status,
      count: g._count.id,
    }));

    return {
      users,
      newToday,
      articles,
      published,
      comments,
      hiddenComments,
      topArticles,
      signups: [...perDay].map(([date, count]) => ({ date, count })),
      recentActivity,
      topStreaks,
      articlesByLanguage,
      articlesByStatus,
      totalShortViews: shortAgg._sum.viewCount ?? 0,
      todayPollVotes,
      todayQuizAttempts,
      pendingCorrections,
      needsAttention: hiddenComments + pendingCorrections,
    };
  }

  async users(q: AdminListDto) {
    const where: Prisma.UserWhereInput = {
      deletedAt: null,
      ...(q.status ? { status: q.status as 'active' | 'suspended' } : {}),
      ...(q.search
        ? {
            OR: [
              { phone: { contains: q.search } },
              { name: { contains: q.search, mode: 'insensitive' } },
              { email: { contains: q.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
        select: {
          id: true,
          phone: true,
          email: true,
          name: true,
          avatarUrl: true,
          languagePref: true,
          darkThemeEnabled: true,
          nightModeEnabled: true,
          notificationsEnabled: true,
          role: true,
          status: true,
          points: true,
          streakCount: true,
          lastCheckIn: true,
          myRasi: true,
          referralCode: true,
          createdAt: true,
          updatedAt: true,
          myVillage: {
            select: {
              id: true,
              name: true,
              district: true,
              pin: true,
              block: true,
              policeStation: true,
            },
          },
          _count: {
            select: { referrals: true, comments: true, bookmarks: true, insurancePolicies: true },
          },
        },
      }),
      this.prisma.user.count({ where }),
    ]);
    return { items, total, page: q.page, limit: q.limit };
  }

  async insurance(q: AdminListDto) {
    const where: Prisma.InsurancePolicyWhereInput = {
      ...(q.status ? { status: q.status } : {}),
      ...(q.search
        ? {
            OR: [
              { fullName: { contains: q.search, mode: 'insensitive' } },
              { policyNumber: { contains: q.search, mode: 'insensitive' } },
              { user: { phone: { contains: q.search } } },
              { user: { name: { contains: q.search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.insurancePolicy.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              phone: true,
              email: true,
              languagePref: true,
              myVillage: { select: { name: true, district: true, pin: true } },
            },
          },
        },
      }),
      this.prisma.insurancePolicy.count({ where }),
    ]);
    return { items, total, page: q.page, limit: q.limit };
  }

  async setInsuranceStatus(actorId: string, id: string, status: 'pending' | 'active' | 'rejected') {
    return this.prisma.$transaction(async (tx) => {
      const policy = await tx.insurancePolicy.findUnique({
        where: { id },
        select: { status: true },
      });
      if (!policy) throw new NotFoundException('Insurance policy not found');
      if (policy.status === status) return { id, status };
      if (policy.status !== 'pending' || status === 'pending')
        throw new ConflictException('Application review is closed');
      const changed = await tx.insurancePolicy.updateMany({
        where: { id, status: 'pending' },
        data: { status },
      });
      if (!changed.count) throw new ConflictException('Application changed. Refresh and retry.');
      await tx.auditLog.create({
        data: {
          actorId,
          action: `insurance.${status}`,
          entity: 'insurance_policy',
          entityId: id,
          meta: { from: policy.status },
        },
      });
      return { id, status };
    });
  }

  async streaks(q: AdminListDto) {
    const where: Prisma.UserWhereInput = {
      deletedAt: null,
      role: 'user',
      ...(q.status === 'active' ? { streakCount: { gt: 0 } } : {}),
      ...(q.search
        ? {
            OR: [
              { phone: { contains: q.search } },
              { name: { contains: q.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        orderBy: [{ streakCount: 'desc' }, { points: 'desc' }],
        skip: (q.page - 1) * q.limit,
        take: q.limit,
        select: {
          id: true,
          phone: true,
          name: true,
          status: true,
          points: true,
          streakCount: true,
          createdAt: true,
        },
      }),
      this.prisma.user.count({ where }),
    ]);
    return { items, total, page: q.page, limit: q.limit };
  }

  async setUserStatus(actorId: string, id: string, status: 'active' | 'suspended') {
    const updated = await this.prisma.$transaction(async (tx) => {
      await this.sessions.lockUser(tx, id);
      const user = await tx.user.findUnique({ where: { id } });
      if (!user || user.deletedAt) throw new NotFoundException('User not found');
      if (user.role !== 'user')
        throw new ForbiddenException('Staff accounts cannot be suspended here');
      const result = await tx.user.update({
        where: { id },
        data: { status },
        select: { id: true, status: true },
      });
      if (status === 'suspended') await this.sessions.revokeAll(tx, id);
      await tx.auditLog.create({
        data: {
          actorId,
          action: `user.${status}`,
          entity: 'user',
          entityId: id,
          meta: { from: user.status },
        },
      });
      return result;
    });
    if (status === 'suspended') {
      this.sessions.notifyRevoked(id);
    }
    return updated;
  }

  async adjustPoints(actorId: string, id: string, dto: AdjustPointsDto) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    const points = Math.max(0, user.points + dto.points);
    const applied = points - user.points; // actual delta after the floor-at-0 clamp
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id }, data: { points } }),
      this.prisma.pointsLedger.create({
        data: { userId: id, delta: applied, reason: `Admin adjustment: ${dto.reason}` },
      }),
      this.prisma.auditLog.create({
        data: {
          actorId,
          action: 'user.points',
          entity: 'user',
          entityId: id,
          meta: { delta: applied, reason: dto.reason },
        },
      }),
    ]);
    return { id, points };
  }

  async articles(q: AdminArticleListDto) {
    const where: Prisma.ArticleWhereInput = {
      deletedAt: null,
      ...(q.kind ? { kind: q.kind } : {}),
      ...(q.status ? { status: q.status as 'draft' | 'scheduled' | 'published' | 'archived' } : {}),
      ...(q.search ? { title: { contains: q.search, mode: 'insensitive' } } : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.article.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
        select: {
          id: true,
          title: true,
          slug: true,
          kind: true,
          language: true,
          status: true,
          isBreaking: true,
          coverMedia: { select: { cdnUrl: true } },
          viewCount: true,
          publishedAt: true,
          scheduledAt: true,
          createdAt: true,
          category: { select: { id: true, slug: true, nameOd: true, nameEn: true, nameHi: true } },
          _count: { select: { bookmarks: true, comments: true, likes: true } },
        },
      }),
      this.prisma.article.count({ where }),
    ]);
    const enriched = await Promise.all(
      items.map(async (item) => {
        const shareCount = await this.redis.get<number>(`article:shareCount:${item.id}`);
        return {
          ...item,
          likeCount: item._count.likes,
          shareCount: shareCount ?? 0,
          saveCount: item._count.bookmarks,
          commentCount: item._count.comments,
        };
      }),
    );
    return { items: enriched, total, page: q.page, limit: q.limit };
  }

  async setArticleStatus(
    actorId: string,
    id: string,
    status: 'draft' | 'scheduled' | 'published' | 'archived',
  ) {
    const a = await this.prisma.article.findFirst({ where: { id, deletedAt: null } });
    if (!a) throw new NotFoundException('Article not found');
    const updated = await this.prisma.article.update({
      where: { id },
      data: {
        status,
        ...(status === 'published' && !a.publishedAt ? { publishedAt: new Date() } : {}),
      },
    });
    await this.redis.set('feed:version', `${Date.now()}-${Math.random()}`);
    await this.audit(actorId, `article.${status}`, 'article', id, { from: a.status });
    return { id: updated.id, status: updated.status };
  }

  async comments(q: AdminListDto) {
    const where: Prisma.CommentWhereInput =
      q.status === 'hidden'
        ? { isHidden: true }
        : q.status === 'visible'
          ? { isHidden: false }
          : {};
    const [items, total] = await Promise.all([
      this.prisma.comment.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
        select: {
          id: true,
          body: true,
          isHidden: true,
          createdAt: true,
          user: { select: { id: true, phone: true, name: true } },
          article: { select: { id: true, title: true } },
        },
      }),
      this.prisma.comment.count({ where }),
    ]);
    return { items, total, page: q.page, limit: q.limit };
  }

  async hideComment(actorId: string, id: string, isHidden: boolean) {
    const c = await this.prisma.comment.findUnique({ where: { id } });
    if (!c) throw new NotFoundException('Comment not found');
    await this.prisma.comment.update({ where: { id }, data: { isHidden } });
    await this.audit(actorId, isHidden ? 'comment.hide' : 'comment.restore', 'comment', id);
    return { id, isHidden };
  }

  async auditLog(q: AdminListDto) {
    const [items, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        orderBy: { createdAt: 'desc' },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
      }),
      this.prisma.auditLog.count(),
    ]);
    return { items, total, page: q.page, limit: q.limit };
  }
}
