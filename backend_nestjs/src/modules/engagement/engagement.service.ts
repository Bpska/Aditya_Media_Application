import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CACHE_KEYS } from '../../common/cache/cache.keys';
import { RedisService } from '../../common/redis/redis.service';
import { PrismaService } from '../../common/prisma/prisma.service';

const kolkataOffsetMs = 330 * 60 * 1000;
const dayMs = 24 * 60 * 60 * 1000;

function kolkataDateLabel(now = new Date()): Date {
  const label = new Date(now.getTime() + kolkataOffsetMs);
  label.setUTCHours(0, 0, 0, 0);
  return label;
}

function kolkataWeekday(date = new Date()): number {
  const d = new Date(date.getTime() + kolkataOffsetMs);
  const utcDay = d.getUTCDay(); // 0=Sun..6=Sat
  return utcDay === 0 ? 7 : utcDay; // 1=Mon..7=Sun
}

function startOfToday(now = new Date()): Date {
  return new Date(kolkataDateLabel(now).getTime() - kolkataOffsetMs);
}

function startOfCurrentWeek(now = new Date()): Date {
  const today = startOfToday(now);
  const weekday = kolkataWeekday(now); // 1=Mon..7=Sun
  return new Date(today.getTime() - (weekday - 1) * dayMs);
}

@Injectable()
export class EngagementService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async homeSettings() {
    return this.redis.getOrSet('home:settings', 60, async () => {
      const db = this.prisma.read;
      const [rows, rawOpenAuditions] = await Promise.all([
        db.appSetting.findMany({
          where: {
            key: {
              in: [
                'home.heroTitle',
                'home.heroSubtitle',
                'home.heroImageUrl',
                'home.heroImages',
                'home.heroActionLabel',
                'home.heroHeight',
                'website.heroDesktopImages',
                'website.heroMobileImages',
                'auditions.open',
                'app.modules',
              ],
            },
          },
          select: { key: true, value: true },
        }),
        db.castingOpportunity.count({
          where: { type: 'audition', status: 'published', deadline: { gt: new Date() } },
        }),
      ]);
      const auditionsSetting = rows.find((r) => r.key === 'auditions.open')?.value;
      const auditionsOpen = auditionsSetting !== false;
      const openAuditions = auditionsOpen ? rawOpenAuditions : 0;
      const rawModules = rows.find((r) => r.key === 'app.modules')?.value;
      const m =
        rawModules && typeof rawModules === 'object' && !Array.isArray(rawModules)
          ? (rawModules as Record<string, unknown>)
          : {};
      const modules = {
        kalyanBima: m.kalyanBima === true,
        auditions: m.auditions !== false,
        health: m.health !== false,
        events: m.events !== false,
        quiz: m.quiz !== false,
        greetings: m.greetings !== false,
        rasi: m.rasi !== false,
        villages: m.villages !== false,
        rewards: m.rewards !== false,
        subscriptions: m.subscriptions !== false,
      };
      return {
        ...Object.fromEntries(
          rows
            .filter(
              ({ key, value }) =>
                key !== 'auditions.open' &&
                key !== 'app.modules' &&
                (typeof value === 'number' ||
                  (typeof value === 'string' && value.trim()) ||
                  (Array.isArray(value) && value.length > 0)),
            )
            .map(({ key, value }) => [key, value]),
        ),
        openAuditions,
        auditionsOpen,
        modules,
      };
    });
  }

  async websiteConfig() {
    return this.redis.getOrSet('website:config', 30, async () => {
      const rows = await this.prisma.read.appSetting.findMany({
        where: {
          key: {
            in: [
              'website.heroDesktopImages',
              'website.heroMobileImages',
              'website.heroTitle',
              'website.heroSubtitle',
              'website.pageImages',
              'website.mediaBranches',
              'website.sections',
              'website.stats',
              'website.achievements',
              'website.services',
              'website.featuredVideos',
              'website.faqs',
              'website.about',
              'website.links',
              'website.pageCopy',
              'website.logoUrl',
              'support.whatsapp',
              'support.email',
            ],
          },
        },
        select: { key: true, value: true },
      });
      const config = Object.fromEntries(rows.map(({ key, value }) => [key, value]));
      if (Array.isArray(config['website.mediaBranches'])) {
        config['website.mediaBranches'] = config['website.mediaBranches'].flatMap((branch) => {
          if (
            !branch ||
            typeof branch !== 'object' ||
            Array.isArray(branch) ||
            branch.published !== true
          )
            return [];
          const posts = Array.isArray(branch.posts) ? branch.posts : [];
          return [
            {
              ...branch,
              posts: posts.filter(
                (post) =>
                  post &&
                  typeof post === 'object' &&
                  !Array.isArray(post) &&
                  post.published === true,
              ),
            },
          ];
        });
      }
      return config;
    });
  }

  async supportContacts() {
    return this.redis.getOrSet('engagement:support-contacts', 120, async () => {
      const rows = await this.prisma.read.appSetting.findMany({
        where: { key: { in: ['support.whatsapp', 'support.email'] } },
        select: { key: true, value: true },
      });
      return Object.fromEntries(
        rows
          .filter(({ value }) => typeof value === 'string' && value)
          .map(({ key, value }) => [key, value]),
      );
    });
  }

  async greetingTemplates() {
    return this.redis.getOrSet('engagement:greetings', 120, () =>
      this.prisma.read.greetingTemplate.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        select: {
          id: true,
          key: true,
          label: true,
          greeting: true,
          imageUrl: true,
          sortOrder: true,
        },
      }),
    );
  }

  private checkInPoints(value: unknown): number {
    return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 1000
      ? value
      : 9;
  }

  async streak(userId: string) {
    const now = new Date();
    const today = startOfToday(now);
    const weekStart = startOfCurrentWeek(now);
    const [user, setting, enabledSetting, weekLedger] = await Promise.all([
      this.prisma.user.findUniqueOrThrow({ where: { id: userId } }),
      this.prisma.appSetting.findUnique({ where: { key: 'points.checkin' } }),
      this.prisma.appSetting.findUnique({ where: { key: 'streak.enabled' } }),
      this.prisma.pointsLedger.findMany({
        where: {
          userId,
          reason: 'daily_check_in',
          createdAt: { gte: weekStart },
        },
        select: { createdAt: true },
      }),
    ]);
    const streakEnabled = enabledSetting?.value !== false;
    const yesterday = new Date(today.getTime() - dayMs);
    const checkedInToday = !!user.lastCheckIn && user.lastCheckIn >= today;
    // Streak is broken if the last check-in was before yesterday.
    const alive = !!user.lastCheckIn && user.lastCheckIn >= yesterday;
    const todayWeekday = kolkataWeekday(now); // 1=Mon..7=Sun
    const checkedInWeekdays = Array.from(
      new Set([
        ...weekLedger.map((r) => kolkataWeekday(r.createdAt)),
        ...(checkedInToday ? [todayWeekday] : []),
      ]),
    ).sort((a, b) => a - b);
    return {
      streak: alive ? user.streakCount : 0,
      checkedInToday,
      points: user.points,
      lastCheckIn: user.lastCheckIn,
      rewardPerCheckIn: this.checkInPoints(setting?.value),
      streakEnabled,
      todayWeekday,
      checkedInWeekdays,
    };
  }

  checkIn(userId: string) {
    return this.prisma.$transaction(async (tx) => {
      const enabledSetting = await tx.appSetting.findUnique({ where: { key: 'streak.enabled' } });
      if (enabledSetting?.value === false) {
        throw new BadRequestException('Daily streak feature is currently disabled by admin');
      }
      await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId}::uuid FOR UPDATE`;
      const user = await tx.user.findUniqueOrThrow({ where: { id: userId } });
      const now = new Date();
      const today = startOfToday(now);
      if (user.lastCheckIn && user.lastCheckIn >= today) {
        return { alreadyCheckedIn: true, streak: user.streakCount, points: user.points };
      }
      const yesterday = new Date(today.getTime() - dayMs);
      const continued = user.lastCheckIn && user.lastCheckIn >= yesterday;
      const streak = continued ? user.streakCount + 1 : 1;
      const setting = await tx.appSetting.findUnique({ where: { key: 'points.checkin' } });
      const earned = this.checkInPoints(setting?.value);
      const updated = await tx.user.update({
        where: { id: userId },
        data: { streakCount: streak, lastCheckIn: now, points: { increment: earned } },
        select: { points: true },
      });
      await tx.pointsLedger.create({ data: { userId, delta: earned, reason: 'daily_check_in' } });
      return { alreadyCheckedIn: false, streak, points: updated.points, earned };
    });
  }

  activePolls() {
    return this.prisma.poll.findMany({
      where: { isActive: true, OR: [{ closesAt: null }, { closesAt: { gt: new Date() } }] },
      include: { options: { include: { _count: { select: { votes: true } } } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async pollResults() {
    const rows = await this.prisma.poll.findMany({
      where: { OR: [{ isActive: false }, { closesAt: { lte: new Date() } }] },
      include: { options: { include: { _count: { select: { votes: true } } } } },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 20,
    });
    return rows.map((row) => ({ ...row, isActive: false }));
  }

  vote(pollId: string, optionId: string, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      const [poll] = await tx.$queryRaw<{ isActive: boolean; closesAt: Date | null }[]>`
        SELECT "isActive", "closesAt" FROM polls WHERE id = ${pollId}::uuid FOR SHARE
      `;
      if (!poll) throw new NotFoundException('Poll not found');
      const key = { pollId, userId };
      const prior = await tx.pollVote.findUnique({ where: { pollId_userId: key } });
      if (prior) {
        if (prior.optionId === optionId) return prior;
        throw new ConflictException('Already voted');
      }
      if (!poll.isActive || (poll.closesAt && poll.closesAt <= new Date())) {
        throw new ConflictException('Voting is closed');
      }
      if (
        !(await tx.pollOption.findFirst({ where: { id: optionId, pollId }, select: { id: true } }))
      ) {
        throw new BadRequestException('Option does not belong to this poll');
      }
      await tx.pollVote.createMany({ data: { ...key, optionId }, skipDuplicates: true });
      const vote = await tx.pollVote.findUniqueOrThrow({ where: { pollId_userId: key } });
      if (vote.optionId !== optionId) throw new ConflictException('Already voted');
      return vote;
    });
  }

  private quizDate() {
    // PostgreSQL stores a date label here, represented by Prisma as UTC midnight.
    return kolkataDateLabel();
  }

  async quizCategories() {
    const ver = await this.redis.getVersion('quizzes');
    const dateKey = this.quizDate().toISOString().slice(0, 10);
    return this.redis.getOrSet(`quiz:categories:${ver}:${dateKey}`, 30, () => {
      const now = new Date();
      return this.prisma.read.quizCategory.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        select: {
          id: true,
          name: true,
          description: true,
          _count: {
            select: {
              quizzes: {
                where: {
                  deletedAt: null,
                  forDate: this.quizDate(),
                  isPublished: true,
                  OR: [{ scheduledAt: null }, { scheduledAt: { lte: now } }],
                },
              },
            },
          },
        },
      });
    });
  }

  async quizToday() {
    const [first] = await this.quizQuestions(1);
    return first ?? null;
  }

  async quizQuestions(take?: number, categoryId?: string) {
    const ver = await this.redis.getVersion('quizzes');
    const dateKey = this.quizDate().toISOString().slice(0, 10);
    return this.redis.getOrSet(
      `quiz:questions:${ver}:${dateKey}:t${take ?? 'all'}:c${categoryId ?? 'all'}`,
      30,
      () => {
        const now = new Date();
        return this.prisma.read.quiz.findMany({
          where: {
            deletedAt: null,
            forDate: this.quizDate(),
            isPublished: true,
            OR: [{ scheduledAt: null }, { scheduledAt: { lte: now } }],
            ...(categoryId ? { categoryId } : {}),
          },
          select: {
            id: true,
            question: true,
            options: true,
            points: true,
            categoryId: true,
            category: { select: { id: true, name: true } },
          },
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
          take,
        });
      },
    );
  }

  async quizLeaderboard() {
    return this.redis.getOrSet('quiz:leaderboard', 30, async () => {
      const users = await this.prisma.read.user.findMany({
        where: { status: 'active', deletedAt: null },
        select: { id: true, name: true, streakCount: true, points: true, myRasi: true },
        orderBy: [{ streakCount: 'desc' }, { points: 'desc' }],
        take: 20,
      });
      return users.map((u, idx) => ({
        rank: idx + 1,
        id: u.id,
        name: u.name?.trim() || 'Aditya Member',
        streakCount: u.streakCount,
        points: u.points,
        myRasi: u.myRasi,
      }));
    });
  }

  answerQuiz(quizId: string, userId: string, chosen: number) {
    return this.prisma.$transaction(async (tx) => {
      // Publication and edits use the same database row lock.
      await tx.$queryRaw`SELECT id FROM quizzes WHERE id = ${quizId}::uuid FOR SHARE`;
      const quiz = await tx.quiz.findUnique({ where: { id: quizId } });
      const now = new Date();
      if (
        !quiz ||
        quiz.deletedAt ||
        !quiz.isPublished ||
        (quiz.scheduledAt && quiz.scheduledAt > now) ||
        quiz.forDate.valueOf() !== this.quizDate().valueOf()
      ) {
        throw new NotFoundException('Quiz is not available today');
      }
      if (chosen >= quiz.options.length) throw new BadRequestException('Choose a valid option');
      const key = { quizId, userId };
      const isCorrect = quiz.answerIndex === chosen;
      const earned = isCorrect ? quiz.points : 0;
      const inserted = await tx.quizAttempt.createMany({
        data: { ...key, chosen, isCorrect, pointsAwarded: earned },
        skipDuplicates: true,
      });
      const attempt = await tx.quizAttempt.findUniqueOrThrow({ where: { quizId_userId: key } });
      if (inserted.count && earned) {
        await tx.pointsLedger.create({ data: { userId, delta: earned, reason: 'quiz' } });
        await tx.user.update({ where: { id: userId }, data: { points: { increment: earned } } });
      }
      return {
        isCorrect: attempt.isCorrect,
        correctIndex: quiz.answerIndex,
        chosen: attempt.chosen,
        earned: attempt.pointsAwarded ?? (attempt.isCorrect ? quiz.points : 0),
      };
    });
  }

  upcomingEvents() {
    return this.redis.getOrSet(CACHE_KEYS.eventsUpcoming, 60, () => {
      const todayStart = startOfToday();
      return this.prisma.read.event.findMany({
        where: {
          OR: [{ startsAt: { gte: todayStart } }, { endsAt: { gte: todayStart } }],
        },
        orderBy: { startsAt: 'asc' },
        take: 100,
      });
    });
  }

  async rewardsCatalog() {
    return this.redis.getOrSet('rewards:catalog', 30, () =>
      this.prisma.read.reward.findMany({
        where: { isActive: true, stock: { gt: 0 } },
        orderBy: { costPoints: 'asc' },
        take: 50,
      }),
    );
  }

  async redeemReward(userId: string, rewardId: string) {
    return this.prisma.$transaction(async (tx) => {
      // Lock the catalog row before reading price and stock. The guarded
      // balance update also coordinates with concurrent awards and debits.
      await tx.$queryRaw`SELECT id FROM rewards WHERE id = ${rewardId}::uuid FOR UPDATE`;
      const reward = await tx.reward.findUnique({ where: { id: rewardId } });
      if (!reward || !reward.isActive) throw new NotFoundException('Reward not found');
      if (reward.stock <= 0) throw new BadRequestException('Out of stock');
      const debit = await tx.user.updateMany({
        where: { id: userId, points: { gte: reward.costPoints } },
        data: { points: { decrement: reward.costPoints } },
      });
      if (!debit.count) throw new BadRequestException('Not enough points');

      await tx.reward.update({ where: { id: rewardId }, data: { stock: { decrement: 1 } } });
      await tx.pointsLedger.create({
        data: { userId, delta: -reward.costPoints, reason: `Redeemed: ${reward.title}` },
      });
      const redemption = await tx.rewardRedemption.create({
        data: { rewardId, userId, pointsPaid: reward.costPoints },
      });
      const user = await tx.user.findUniqueOrThrow({
        where: { id: userId },
        select: { points: true },
      });
      return { redemption, remainingPoints: user.points };
    });
  }

  async myRedemptions(userId: string) {
    return this.prisma.rewardRedemption.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { reward: { select: { title: true, description: true } } },
    });
  }
}
