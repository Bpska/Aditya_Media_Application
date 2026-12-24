import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { canonicalRasi } from '../astrology/horoscope-source';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CACHE_KEYS } from '../../common/cache/cache.keys';
import { RedisService } from '../../common/redis/redis.service';
import { AdminListDto, AdminQuizListDto } from './dto/admin.dto';
import { SessionService } from '../auth/session.service';
import {
  BroadcastDto,
  CreatePollDto,
  CreateQuizDto,
  EventDto,
  GreetingTemplateDto,
  LegalPageDto,
  PanchangDto,
  PromoteDto,
  QuizCategoryDto,
  RewardDto,
  SaveAstrologyDto,
  TroupeDto,
  VillageDto,
} from './dto/content.dto';
import { normalizeWebsiteMedia } from './website-media';

const ALLOWED_SETTINGS = [
  'points.checkin',
  'points.referrer',
  'points.newUser',
  'streak.enabled',
  'app.minVersion',
  'app.maintenance',
  'app.announcement',
  'app.modules',
  'home.heroTitle',
  'home.heroSubtitle',
  'home.heroImageUrl',
  'home.heroImages',
  'home.heroActionLabel',
  'home.heroHeight',
  'website.heroDesktopImages',
  'website.heroMobileImages',
  'website.pageImages',
  'website.mediaBranches',
  'admin.appearance',
  'website.heroTitle',
  'website.heroSubtitle',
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
  'auditions.open',
  'staff.permissions',
];

@Injectable()
export class AdminContentService implements OnModuleInit, OnModuleDestroy {
  private sweepTimer?: ReturnType<typeof setInterval>;

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly redis: RedisService,
    private readonly sessions: SessionService,
  ) {}

  onModuleInit() {
    void this.syncRecycleBin().catch(() => {});
    this.sweepTimer = setInterval(
      () => {
        void this.syncRecycleBin().catch(() => {});
      },
      6 * 60 * 60 * 1000,
    );
  }

  onModuleDestroy() {
    if (this.sweepTimer) clearInterval(this.sweepTimer);
  }

  private audit(
    actorId: string,
    action: string,
    entity: string,
    entityId?: string,
    meta?: Prisma.InputJsonValue,
  ) {
    return this.prisma.auditLog.create({ data: { actorId, action, entity, entityId, meta } });
  }
  private page<T>(items: T[], total: number, q: { page: number; limit: number }) {
    return { items, total, page: q.page, limit: q.limit };
  }

  // ---------- articles (single) ----------
  async article(id: string) {
    const a = await this.prisma.article.findFirst({
      where: { id, deletedAt: null },
      include: { coverMedia: { select: { cdnUrl: true } } },
    });
    if (!a) throw new NotFoundException('Article not found');
    return a;
  }
  categories() {
    return this.prisma.category.findMany({ orderBy: { sortOrder: 'asc' } });
  }

  // ---------- polls ----------
  async polls(q: AdminListDto) {
    const [items, total] = await Promise.all([
      this.prisma.poll.findMany({
        orderBy: { createdAt: 'desc' },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
        include: { options: { include: { _count: { select: { votes: true } } } } },
      }),
      this.prisma.poll.count(),
    ]);
    return this.page(items, total, q);
  }
  async createPoll(actor: string, dto: CreatePollDto) {
    const p = await this.prisma.poll.create({
      data: {
        question: dto.question,
        closesAt: dto.closesAt ? new Date(dto.closesAt) : null,
        options: { create: dto.options.map((label) => ({ label })) },
      },
    });
    await this.audit(actor, 'poll.create', 'poll', p.id);
    return p;
  }
  async setPollActive(actor: string, id: string, isActive: boolean) {
    await this.prisma.poll.update({ where: { id }, data: { isActive } }).catch(() => {
      throw new NotFoundException();
    });
    await this.audit(actor, isActive ? 'poll.open' : 'poll.close', 'poll', id);
    return { id, isActive };
  }
  async deletePoll(actor: string, id: string) {
    await this.prisma.poll.delete({ where: { id } }).catch(() => {
      throw new NotFoundException();
    });
    await this.audit(actor, 'poll.delete', 'poll', id);
    return { id };
  }

  // ---------- quiz categories & quizzes ----------
  quizCategories() {
    return this.prisma.quizCategory.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: {
        _count: {
          select: { quizzes: { where: { deletedAt: null } } },
        },
      },
    });
  }

  async saveQuizCategory(actor: string, dto: QuizCategoryDto, id?: string) {
    const name = dto.name.trim();
    if (!name) throw new BadRequestException('Enter a category name');
    const description = dto.description?.trim() || null;
    const duplicate = await this.prisma.quizCategory.findFirst({
      where: {
        name: { equals: name, mode: 'insensitive' },
        ...(id ? { id: { not: id } } : {}),
      },
      select: { id: true },
    });
    if (duplicate) throw new ConflictException('A quiz category with this name already exists');

    if (id) {
      const existing = await this.prisma.quizCategory.findUnique({ where: { id } });
      if (!existing) throw new NotFoundException('Quiz category not found');
      const updated = await this.prisma.quizCategory.update({
        where: { id },
        data: {
          name,
          description,
          ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
          ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        },
      });
      await this.audit(actor, 'quiz_category.update', 'quiz_category', id);
      return updated;
    }

    const created = await this.prisma.quizCategory.create({
      data: {
        name,
        description,
        sortOrder: dto.sortOrder ?? 0,
        isActive: dto.isActive ?? true,
      },
    });
    await this.audit(actor, 'quiz_category.create', 'quiz_category', created.id);
    return created;
  }

  async deleteQuizCategory(actor: string, id: string) {
    const existing = await this.prisma.quizCategory.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Quiz category not found');
    await this.prisma.quizCategory.delete({ where: { id } });
    await this.audit(actor, 'quiz_category.delete', 'quiz_category', id);
    return { id };
  }

  private kolkataDateFromInstant(instant: Date): Date {
    const shifted = new Date(instant.getTime() + 330 * 60 * 1000);
    shifted.setUTCHours(0, 0, 0, 0);
    return shifted;
  }

  async quizzes(q: AdminQuizListDto) {
    await this.syncRecycleBin();
    const now = new Date();
    const stateFilter: Prisma.QuizWhereInput =
      q.state === 'scheduled'
        ? { isPublished: true, scheduledAt: { gt: now } }
        : q.state === 'published'
          ? { isPublished: true, OR: [{ scheduledAt: null }, { scheduledAt: { lte: now } }] }
          : q.state === 'draft'
            ? { isPublished: false }
            : {};

    const where: Prisma.QuizWhereInput = {
      deletedAt: null,
      ...(q.categoryId ? { categoryId: q.categoryId } : {}),
      ...(q.search?.trim() ? { question: { contains: q.search.trim(), mode: 'insensitive' } } : {}),
      ...stateFilter,
    };

    const [items, total] = await Promise.all([
      this.prisma.quiz.findMany({
        where,
        orderBy: [{ forDate: 'desc' }, { sortOrder: 'asc' }, { id: 'asc' }],
        skip: (q.page - 1) * q.limit,
        take: q.limit,
        include: {
          category: { select: { id: true, name: true } },
          _count: { select: { attempts: true } },
        },
      }),
      this.prisma.quiz.count({ where }),
    ]);
    return this.page(items, total, q);
  }

  async saveQuiz(actor: string, dto: CreateQuizDto, id?: string) {
    const options = dto.options.map((option) => option.trim());
    const question = dto.question.trim();
    if (!question || options.some((option) => !option) || dto.answerIndex >= options.length) {
      throw new BadRequestException('Enter a question, valid options and a correct answer');
    }
    const categoryId = dto.categoryId?.trim() || null;
    if (categoryId) {
      const cat = await this.prisma.quizCategory.findUnique({
        where: { id: categoryId },
        select: { id: true },
      });
      if (!cat) throw new BadRequestException('Selected quiz category was not found');
    }

    const scheduledAt = dto.scheduledAt ? new Date(dto.scheduledAt) : null;
    if (scheduledAt && Number.isNaN(scheduledAt.getTime())) {
      throw new BadRequestException('Invalid scheduled date/time');
    }
    const forDate = scheduledAt
      ? this.kolkataDateFromInstant(scheduledAt)
      : new Date(dto.forDate.slice(0, 10));

    return this.prisma.$transaction(async (tx) => {
      const data = {
        categoryId,
        question,
        options,
        answerIndex: dto.answerIndex,
        points: dto.points,
        forDate,
        scheduledAt,
        sortOrder: dto.sortOrder ?? 0,
        isPublished: dto.isPublished ?? Boolean(scheduledAt),
      };
      if (id) {
        await tx.$queryRaw`SELECT id FROM quizzes WHERE id = ${id}::uuid FOR UPDATE`;
        const old = await tx.quiz.findUnique({
          where: { id },
          include: { _count: { select: { attempts: true } } },
        });
        if (!old || old.deletedAt) throw new NotFoundException('Quiz question not found');
        if (
          old._count.attempts &&
          (old.question !== question ||
            old.answerIndex !== dto.answerIndex ||
            old.points !== dto.points ||
            old.forDate.valueOf() !== data.forDate.valueOf() ||
            JSON.stringify(old.options) !== JSON.stringify(options))
        ) {
          throw new BadRequestException(
            'Answered questions retain their original content and scoring',
          );
        }
      }
      const quiz = id
        ? await tx.quiz.update({
            where: { id },
            data,
            include: { category: { select: { id: true, name: true } } },
          })
        : await tx.quiz.create({
            data,
            include: { category: { select: { id: true, name: true } } },
          });
      await tx.auditLog.create({
        data: {
          actorId: actor,
          action: id ? 'quiz.update' : 'quiz.create',
          entity: 'quiz',
          entityId: quiz.id,
        },
      });
      return quiz;
    });
  }

  deleteQuiz(actor: string, id: string) {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM quizzes WHERE id = ${id}::uuid FOR UPDATE`;
      const row = await tx.quiz.findUnique({ where: { id } });
      if (!row || row.deletedAt) throw new NotFoundException('Quiz question not found');
      await tx.quiz.update({
        where: { id },
        data: { deletedAt: new Date(), isPublished: false },
      });
      await tx.auditLog.create({
        data: { actorId: actor, action: 'quiz.recycle', entity: 'quiz', entityId: id },
      });
      return { id, movedToRecycleBin: true };
    });
  }

  // ---------- astrology ----------
  async astrology(date: string, language: 'od' | 'en' | 'hi') {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !['od', 'en', 'hi'].includes(language))
      throw new BadRequestException('Invalid date or language');
    const rows = await this.prisma.astrologyRasi.findMany({
      where: { date: new Date(date), language },
      orderBy: { createdAt: 'asc' },
    });
    return [...new Map(rows.map((row) => [canonicalRasi(row.rasi) ?? row.rasi, row])).values()].map(
      (row) => ({ ...row, rasi: canonicalRasi(row.rasi) ?? row.rasi }),
    );
  }
  async saveAstrology(actor: string, dto: SaveAstrologyDto) {
    const date = new Date(dto.date);
    if (dto.rows.some((row) => !canonicalRasi(row.rasi)))
      throw new BadRequestException('Invalid zodiac sign');
    await this.prisma.$transaction(
      dto.rows
        .filter((r) => r.prediction.trim())
        .map((r) =>
          this.prisma.astrologyRasi.upsert({
            where: {
              rasi_date_language: { rasi: canonicalRasi(r.rasi)!, date, language: dto.language },
            },
            update: {
              prediction: r.prediction,
              luckyNumber: r.luckyNumber,
              luckyColor: r.luckyColor,
              luckyStar: r.luckyStar,
            },
            create: { ...r, rasi: canonicalRasi(r.rasi)!, date, language: dto.language },
          }),
        ),
    );
    await this.audit(actor, 'astrology.save', 'astrology', undefined, {
      date: dto.date,
      language: dto.language,
      rows: dto.rows.length,
    });
    return { saved: dto.rows.length };
  }

  // ---------- villages ----------
  async villages(q: AdminListDto) {
    const where: Prisma.VillageWhereInput = q.search
      ? {
          OR: [
            { name: { contains: q.search, mode: 'insensitive' } },
            { district: { contains: q.search, mode: 'insensitive' } },
            { pin: { contains: q.search } },
          ],
        }
      : {};
    const [items, total] = await Promise.all([
      this.prisma.village.findMany({
        where,
        orderBy: { name: 'asc' },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
      }),
      this.prisma.village.count({ where }),
    ]);
    return this.page(items, total, q);
  }
  async createVillage(actor: string, dto: VillageDto) {
    const v = await this.prisma.village.create({ data: dto });
    await this.audit(actor, 'village.create', 'village', v.id);
    return v;
  }
  async updateVillage(actor: string, id: string, dto: VillageDto) {
    const v = await this.prisma.village.update({ where: { id }, data: dto }).catch(() => {
      throw new NotFoundException();
    });
    await this.audit(actor, 'village.update', 'village', id);
    return v;
  }
  async deleteVillage(actor: string, id: string) {
    await this.prisma.user.updateMany({ where: { myVillageId: id }, data: { myVillageId: null } });
    await this.prisma.village.delete({ where: { id } }).catch(() => {
      throw new NotFoundException();
    });
    await this.audit(actor, 'village.delete', 'village', id);
    return { id };
  }

  // ---------- shorts ----------
  async shorts(q: AdminListDto) {
    const where: Prisma.JatraShortWhereInput = {
      deletedAt: null,
      ...(q.status ? { status: q.status as 'draft' | 'published' | 'archived' | 'scheduled' } : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.jatraShort.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
        select: {
          id: true,
          caption: true,
          language: true,
          troupeId: true,
          status: true,
          likeCount: true,
          viewCount: true,
          createdAt: true,
          videoMedia: { select: { durationSec: true, posterUrl: true } },
        },
      }),
      this.prisma.jatraShort.count({ where }),
    ]);
    const enriched = await Promise.all(
      items.map(async (s) => ({
        ...s,
        shareCount: (await this.redis.get<number>(`short:shareCount:${s.id}`)) ?? 0,
      })),
    );
    return this.page(enriched, total, q);
  }
  async setShortStatus(actor: string, id: string, status: 'draft' | 'published' | 'archived') {
    const current = await this.prisma.jatraShort.findUnique({
      where: { id },
      select: { publishedAt: true },
    });
    if (!current) throw new NotFoundException();
    await this.prisma.jatraShort.update({
      where: { id },
      data: {
        status,
        ...(status === 'published' && !current.publishedAt ? { publishedAt: new Date() } : {}),
      },
    });
    await this.redis.set('feed:version', `${Date.now()}-${Math.random()}`);
    await this.audit(actor, `short.${status}`, 'short', id);
    return { id, status };
  }

  async setShortThumbnail(actor: string, id: string, posterUrl: string) {
    const current = await this.prisma.jatraShort.findUnique({
      where: { id },
      select: { videoMediaId: true },
    });
    if (!current) throw new NotFoundException();
    const trimmed = posterUrl?.trim();
    if (!trimmed) throw new BadRequestException('posterUrl is required');
    const media = await this.prisma.mediaAsset.update({
      where: { id: current.videoMediaId },
      data: { posterUrl: trimmed },
      select: { id: true, posterUrl: true },
    });
    await this.redis.set('feed:version', `${Date.now()}-${Math.random()}`);
    await this.audit(actor, 'short.thumbnail', 'short', id);
    return media;
  }

  async updateShort(
    actor: string,
    id: string,
    d: { caption?: string; language?: 'od' | 'en' | 'hi'; troupeId?: string | null },
  ) {
    const current = await this.prisma.jatraShort.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!current) throw new NotFoundException();
    const row = await this.prisma.jatraShort.update({
      where: { id },
      data: {
        ...(d.caption !== undefined ? { caption: d.caption.trim() || null } : {}),
        ...(d.language ? { language: d.language } : {}),
        ...(d.troupeId !== undefined ? { troupeId: d.troupeId || null } : {}),
      },
      select: { id: true, caption: true, language: true, troupeId: true, status: true },
    });
    await this.redis.set('feed:version', `${Date.now()}-${Math.random()}`);
    await this.audit(actor, 'short.update', 'short', id);
    return row;
  }

  async deleteShort(actor: string, id: string) {
    const current = await this.prisma.jatraShort.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!current) throw new NotFoundException();
    await this.prisma.jatraShort.update({
      where: { id },
      data: { deletedAt: new Date(), status: 'archived' },
    });
    await this.redis.set('feed:version', `${Date.now()}-${Math.random()}`);
    await this.audit(actor, 'short.delete', 'short', id);
    return { deleted: true, id };
  }

  // ---------- rewards ----------
  async rewardsSummary() {
    const [totals, top, topReferrers, issued] = await Promise.all([
      this.prisma.user.aggregate({
        where: { role: 'user', deletedAt: null },
        _sum: { points: true },
        _count: true,
      }),
      this.prisma.user.findMany({
        where: { role: 'user', deletedAt: null },
        orderBy: { points: 'desc' },
        take: 10,
        select: { id: true, name: true, phone: true, points: true, streakCount: true },
      }),
      this.prisma.user.groupBy({
        by: ['referredById'],
        where: { referredById: { not: null } },
        _count: true,
        orderBy: { _count: { referredById: 'desc' } },
        take: 10,
      }),
      this.prisma.user.count({ where: { referredById: { not: null } } }),
    ]);
    const refUsers = await this.prisma.user.findMany({
      where: { id: { in: topReferrers.map((r) => r.referredById!) } },
      select: { id: true, name: true, phone: true },
    });
    return {
      totalPoints: totals._sum.points ?? 0,
      users: totals._count,
      referralsMade: issued,
      top,
      referrers: topReferrers.map((r) => ({
        ...refUsers.find((u) => u.id === r.referredById),
        count: r._count,
      })),
    };
  }
  async ledger(q: AdminListDto) {
    const [items, total] = await Promise.all([
      this.prisma.pointsLedger.findMany({
        orderBy: { createdAt: 'desc' },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
        include: { user: { select: { name: true, phone: true } } },
      }),
      this.prisma.pointsLedger.count(),
    ]);
    return this.page(items, total, q);
  }

  // ---------- notifications ----------
  async notificationHistory(q: AdminListDto) {
    const where = { userId: null };
    const [items, total] = await Promise.all([
      this.prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
      }),
      this.prisma.notification.count({ where }),
    ]);
    return this.page(items, total, q);
  }
  async broadcast(actor: string, dto: BroadcastDto) {
    const n = await this.notifications.broadcast(dto.title, dto.body);
    await this.audit(actor, 'notification.broadcast', 'notification', n.id, { title: dto.title });
    return n;
  }

  private readonly activeStaff: Prisma.UserWhereInput = {
    role: { in: ['editor', 'admin', 'superadmin'] },
    status: 'active',
    deletedAt: null,
  };

  staffNoticeRecipients() {
    return this.prisma.user.findMany({
      where: this.activeStaff,
      select: { id: true, name: true, role: true },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
    });
  }

  async staffNotices(recipientId: string) {
    const where = { recipientId, readAt: null };
    const [items, unread] = await this.prisma.$transaction([
      this.prisma.staffNotice.findMany({
        where,
        select: { id: true, title: true, body: true, createdAt: true },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: 20,
      }),
      this.prisma.staffNotice.count({ where }),
    ]);
    return { items, unread };
  }

  readStaffNotices(recipientId: string, id?: string) {
    return this.prisma.staffNotice.updateMany({
      where: { recipientId, ...(id && { id }), readAt: null },
      data: { readAt: new Date() },
    });
  }

  async sendStaffNotice(
    actorId: string,
    input: { title: string; body: string; recipientId?: string },
  ) {
    const title = input.title.trim();
    const body = input.body.trim();
    if (!title || !body) throw new BadRequestException('Enter a title and a message');
    return this.prisma.$transaction(async (tx) => {
      const recipients = await tx.user.findMany({
        where: { ...this.activeStaff, ...(input.recipientId && { id: input.recipientId }) },
        select: { id: true },
      });
      if (!recipients.length) throw new NotFoundException('No active staff recipients found');
      const { count } = await tx.staffNotice.createMany({
        data: recipients.map(({ id }) => ({ recipientId: id, title, body })),
      });
      await tx.auditLog.create({
        data: {
          actorId,
          action: 'staff-notice.send',
          entity: 'staff-notice',
          meta: { title, count, recipientId: input.recipientId ?? null },
        },
      });
      return { count };
    });
  }

  // ---------- settings & staff ----------
  async panelAppearance() {
    const setting = await this.prisma.appSetting.findUnique({
      where: { key: 'admin.appearance' },
      select: { value: true },
    });
    return setting?.value ?? {};
  }

  async settings() {
    const rows = await this.prisma.appSetting.findMany({
      where: { key: { in: ALLOWED_SETTINGS } },
    });
    return Object.fromEntries(rows.map((r) => [r.key, r.value]));
  }
  private async isValidImageSource(source: string): Promise<boolean> {
    const local = /^\/media\/[0-9a-f-]{36}\/image$/i.test(source);
    if (local) {
      return !!(await this.prisma.mediaAsset.findFirst({
        where: { cdnUrl: source, type: 'image', status: 'ready' },
        select: { id: true },
      }));
    }
    try {
      const url = new URL(source);
      return url.protocol === 'https:' && !url.username && !url.password;
    } catch {
      return false;
    }
  }

  async saveSetting(actor: string, key: string, value: unknown) {
    if (!ALLOWED_SETTINGS.includes(key)) throw new BadRequestException('Unknown setting');
    if (
      (key === 'points.referrer' || key === 'points.newUser') &&
      (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > 10000)
    ) {
      throw new BadRequestException('Referral points must be a whole number between 0 and 10000');
    }
    if (key === 'auditions.open' && typeof value !== 'boolean') {
      throw new BadRequestException('Auditions open setting must be true or false');
    }
    if (key === 'admin.appearance') {
      if (!value || typeof value !== 'object' || Array.isArray(value)) {
        throw new BadRequestException('Enter valid panel appearance settings');
      }
      const { accent, background, image, showClock, showTimer, timerMinutes } = value as Record<
        string,
        unknown
      >;
      for (const color of [accent, background]) {
        if (color !== null && (typeof color !== 'string' || !/^#[a-f0-9]{6}$/i.test(color))) {
          throw new BadRequestException('Choose valid accent and background colors');
        }
      }
      if (
        image !== null &&
        (typeof image !== 'string' ||
          !/^\/media\/[0-9a-f-]{36}\/image$/i.test(image) ||
          !(await this.isValidImageSource(image)))
      ) {
        throw new BadRequestException('Choose an uploaded image from the Image Library');
      }
      if (
        typeof showClock !== 'boolean' ||
        typeof showTimer !== 'boolean' ||
        typeof timerMinutes !== 'number' ||
        !Number.isInteger(timerMinutes) ||
        timerMinutes < 1 ||
        timerMinutes > 120
      ) {
        throw new BadRequestException('Set a timer between 1 and 120 minutes');
      }
      value = { accent, background, image, showClock, showTimer, timerMinutes };
    }
    if (
      key === 'home.heroImages' ||
      key === 'website.heroDesktopImages' ||
      key === 'website.heroMobileImages'
    ) {
      if (!Array.isArray(value) || value.length > 10) {
        throw new BadRequestException('Hero slider accepts up to 10 banners');
      }
      const cleaned: (string | { image: string; link: string })[] = [];
      for (const item of value) {
        let image: string;
        let link = '';
        if (typeof item === 'string') {
          image = item.trim();
        } else if (
          item &&
          typeof item === 'object' &&
          typeof (item as { image?: unknown }).image === 'string'
        ) {
          image = (item as { image: string }).image.trim();
          const rawLink = (item as { link?: unknown }).link;
          if (typeof rawLink === 'string') link = rawLink.trim();
        } else {
          throw new BadRequestException('Each hero banner must be an image URL or { image, link }');
        }
        if (!image) continue;
        if (image.length > 2048 || !(await this.isValidImageSource(image))) {
          throw new BadRequestException('Choose library images or public HTTPS image URLs');
        }
        if (link) {
          if (link.length > 2048 || !/^(\/|https?:\/\/)/i.test(link)) {
            throw new BadRequestException(
              'Custom banner links must start with /, https://, or http://',
            );
          }
          cleaned.push({ image, link });
        } else {
          cleaned.push(image);
        }
      }
      value = cleaned;
    } else if (key === 'website.mediaBranches') {
      value = await normalizeWebsiteMedia(
        value,
        (source) => this.isValidImageSource(source),
        async (source) =>
          !!(await this.prisma.mediaAsset.findFirst({
            where: {
              type: 'video',
              status: 'ready',
              OR: [{ cdnUrl: source }, { hlsUrl: source }],
            },
            select: { id: true },
          })),
      );
    } else if (key === 'website.pageImages') {
      if (!value || typeof value !== 'object' || Array.isArray(value)) {
        throw new BadRequestException('Website page images must be a key-value map');
      }
      const images: Record<string, string | null> = {};
      for (const [placement, source] of Object.entries(value)) {
        if (!['homeHero', 'home', 'about', 'services', 'media', 'blog'].includes(placement)) {
          throw new BadRequestException('Unknown website image placement');
        }
        if (source === null) {
          images[placement] = null;
          continue;
        }
        if (
          typeof source !== 'string' ||
          source.length > 2048 ||
          !source.trim() ||
          !(await this.isValidImageSource(source.trim()))
        ) {
          throw new BadRequestException('Choose a library image or enter a public HTTPS image URL');
        }
        images[placement] = source.trim();
      }
      value = images;
    } else if (key === 'website.heroTitle' || key === 'website.heroSubtitle') {
      if (typeof value !== 'string' || value.length > 400) {
        throw new BadRequestException('Invalid website hero text');
      }
      value = value.trim();
    } else if (key === 'website.sections') {
      if (!value || typeof value !== 'object' || Array.isArray(value)) {
        throw new BadRequestException('Website sections must be a key-value map');
      }
      const raw = value as Record<string, unknown>;
      value = {
        showHero: raw.showHero !== false,
        showStats: raw.showStats !== false,
        showAchievements: raw.showAchievements !== false,
        showHighlights: raw.showHighlights !== false,
        showServices: raw.showServices !== false,
        showBlogs: raw.showBlogs !== false,
        showVideos: raw.showVideos !== false,
        showAppShowcase: raw.showAppShowcase !== false,
        showFaqs: raw.showFaqs !== false,
      };
    } else if (key === 'website.stats') {
      if (!Array.isArray(value) || value.length > 8) {
        throw new BadRequestException('Website stats accepts up to 8 items');
      }
      value = value
        .filter((item): item is Record<string, unknown> =>
          Boolean(item && typeof item === 'object'),
        )
        .map((item) => ({
          value: String(item.value ?? '')
            .trim()
            .slice(0, 32),
          label: String(item.label ?? '')
            .trim()
            .slice(0, 60),
        }))
        .filter((item) => item.value.length > 0 && item.label.length > 0);
    } else if (key === 'website.achievements') {
      if (!Array.isArray(value) || value.length > 24) {
        throw new BadRequestException('Website achievements accepts up to 24 items');
      }
      const cleanedAch: {
        title: string;
        subtitle: string;
        year: string;
        image: string;
        link: string;
      }[] = [];
      for (const item of value) {
        if (!item || typeof item !== 'object') continue;
        const row = item as Record<string, unknown>;
        const title = String(row.title ?? '')
          .trim()
          .slice(0, 140);
        const subtitle = String(row.subtitle ?? '')
          .trim()
          .slice(0, 320);
        const year = String(row.year ?? '')
          .trim()
          .slice(0, 40);
        const image = String(row.image ?? '')
          .trim()
          .slice(0, 2048);
        const link = String(row.link ?? '')
          .trim()
          .slice(0, 1024);
        if (!title && !image) continue;
        if (image && !(await this.isValidImageSource(image))) {
          throw new BadRequestException(
            'Achievement image must be from Image Library or a public HTTPS URL',
          );
        }
        if (link && !/^(\/|https?:\/\/)/i.test(link)) {
          throw new BadRequestException('Achievement link must start with /, https://, or http://');
        }
        cleanedAch.push({ title, subtitle, year, image, link });
      }
      value = cleanedAch;
    } else if (key === 'website.services') {
      if (!Array.isArray(value) || value.length > 24) {
        throw new BadRequestException('Website services accepts up to 24 items');
      }
      value = value
        .filter((item): item is Record<string, unknown> =>
          Boolean(item && typeof item === 'object'),
        )
        .map((item) => ({
          title: String(item.title ?? '')
            .trim()
            .slice(0, 100),
          badge: String(item.badge ?? '')
            .trim()
            .slice(0, 40),
          desc: String(item.desc ?? '')
            .trim()
            .slice(0, 400),
          icon: String(item.icon ?? 'sparkles')
            .trim()
            .slice(0, 40),
        }))
        .filter((item) => item.title.length > 0);
    } else if (key === 'website.featuredVideos') {
      if (!Array.isArray(value) || value.length > 50) {
        throw new BadRequestException('Featured videos accepts up to 50 items');
      }
      const cleanedVideos: {
        title: string;
        category: string;
        meta: string;
        url: string;
        thumb: string;
      }[] = [];
      for (const item of value) {
        if (!item || typeof item !== 'object') continue;
        const row = item as Record<string, unknown>;
        const title = String(row.title ?? '')
          .trim()
          .slice(0, 140);
        const category =
          String(row.category ?? '')
            .trim()
            .slice(0, 60) || 'Entertainment';
        const meta = String(row.meta ?? '')
          .trim()
          .slice(0, 100);
        const url = String(row.url ?? '')
          .trim()
          .slice(0, 1024);
        const thumb = String(row.thumb ?? '')
          .trim()
          .slice(0, 1024);
        if (!title) continue;
        if (url && !/^(\/|https?:\/\/)/i.test(url)) {
          throw new BadRequestException('Video URL must start with https://, http://, or /');
        }
        cleanedVideos.push({ title, category, meta, url, thumb });
      }
      value = cleanedVideos;
    } else if (key === 'website.links') {
      if (!value || typeof value !== 'object' || Array.isArray(value)) {
        throw new BadRequestException('Website links must be an object');
      }
      const raw = value as Record<string, unknown>;
      const cleanUrl = (v: unknown) => {
        const s = String(v ?? '')
          .trim()
          .slice(0, 1024);
        if (s && !/^(\/|#|https?:\/\/|mailto:|tel:)/i.test(s)) {
          throw new BadRequestException(
            'Links must start with /, #, https://, http://, mailto:, or tel:',
          );
        }
        return s;
      };
      const cleanLinkList = (arr: unknown) => {
        if (!Array.isArray(arr)) return [];
        return arr
          .slice(0, 20)
          .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
          .map((x) => ({
            label: String(x.label ?? '')
              .trim()
              .slice(0, 60),
            href: cleanUrl(x.href),
          }))
          .filter((x) => x.label.length > 0 && x.href.length > 0);
      };
      value = {
        appDownloadUrl: cleanUrl(raw.appDownloadUrl),
        youtube: cleanUrl(raw.youtube),
        instagram: cleanUrl(raw.instagram),
        facebook: cleanUrl(raw.facebook),
        whatsapp: cleanUrl(raw.whatsapp),
        heroSecondaryLabel: String(raw.heroSecondaryLabel ?? '')
          .trim()
          .slice(0, 60),
        heroSecondaryUrl: cleanUrl(raw.heroSecondaryUrl),
        navLinks: cleanLinkList(raw.navLinks),
        footerLinks: cleanLinkList(raw.footerLinks),
      };
    } else if (key === 'website.pageCopy') {
      if (!value || typeof value !== 'object' || Array.isArray(value)) {
        throw new BadRequestException('Website page copy must be an object');
      }
      const raw = value as Record<string, unknown>;
      const cleanText = (v: unknown, max: number) =>
        String(v ?? '')
          .trim()
          .slice(0, max);
      value = {
        heroKicker: cleanText(raw.heroKicker, 80),
        heroAccent: cleanText(raw.heroAccent, 120),
        servicesBadge: cleanText(raw.servicesBadge, 80),
        servicesTitle: cleanText(raw.servicesTitle, 140),
        servicesSubtitle: cleanText(raw.servicesSubtitle, 320),
        mediaBadge: cleanText(raw.mediaBadge, 80),
        mediaTitle: cleanText(raw.mediaTitle, 140),
        mediaSubtitle: cleanText(raw.mediaSubtitle, 320),
        blogBadge: cleanText(raw.blogBadge, 80),
        blogTitle: cleanText(raw.blogTitle, 140),
        blogSubtitle: cleanText(raw.blogSubtitle, 320),
      };
    } else if (key === 'website.logoUrl') {
      if (typeof value !== 'string' || value.length > 2048) {
        throw new BadRequestException('Invalid logo image URL');
      }
      const trimmed = value.trim();
      if (trimmed && !(await this.isValidImageSource(trimmed))) {
        throw new BadRequestException('Choose a library image or enter a public HTTPS image URL');
      }
      value = trimmed;
    } else if (key === 'staff.permissions') {
      if (!value || typeof value !== 'object' || Array.isArray(value)) {
        throw new BadRequestException('Staff permissions must be a user-to-areas map');
      }
      const VALID_AREAS = new Set([
        'overview',
        'website',
        'images',
        'articles',
        'quizzes',
        'astrology',
        'villages',
        'events',
        'greetings',
        'health',
        'shorts',
        'opportunities',
        'users',
        'streaks',
        'staff',
        'insurance',
        'subscriptions',
        'finance',
        'legal',
        'moderation',
        'rewards',
        'notifications',
        'settings',
      ]);
      const cleaned: Record<string, string[]> = {};
      for (const [uid, list] of Object.entries(value as Record<string, unknown>)) {
        if (!uid.trim() || !Array.isArray(list)) continue;
        cleaned[uid.trim()] = Array.from(
          new Set(
            list
              .filter((x): x is string => typeof x === 'string')
              .map((x) => x.trim())
              .filter((x) => VALID_AREAS.has(x)),
          ),
        );
      }
      value = cleaned;
    } else if (key === 'website.faqs') {
      if (!Array.isArray(value) || value.length > 20) {
        throw new BadRequestException('Website FAQs accepts up to 20 items');
      }
      value = value
        .filter((item): item is Record<string, unknown> =>
          Boolean(item && typeof item === 'object'),
        )
        .map((item) => ({
          q: String(item.q ?? '')
            .trim()
            .slice(0, 240),
          a: String(item.a ?? '')
            .trim()
            .slice(0, 1000),
        }))
        .filter((item) => item.q.length > 0 && item.a.length > 0);
    } else if (key === 'website.about') {
      if (!value || typeof value !== 'object' || Array.isArray(value)) {
        throw new BadRequestException('Website about settings must be an object');
      }
      const raw = value as Record<string, unknown>;
      value = {
        headline: String(raw.headline ?? '')
          .trim()
          .slice(0, 200),
        description: String(raw.description ?? '')
          .trim()
          .slice(0, 1000),
        gstin: String(raw.gstin ?? '')
          .trim()
          .slice(0, 40),
        address: String(raw.address ?? '')
          .trim()
          .slice(0, 240),
        email: String(raw.email ?? '')
          .trim()
          .slice(0, 120),
        phone: String(raw.phone ?? '')
          .trim()
          .slice(0, 40),
      };
    } else if (key === 'app.modules') {
      if (!value || typeof value !== 'object' || Array.isArray(value)) {
        throw new BadRequestException('App modules must be a boolean map');
      }
      const raw = value as Record<string, unknown>;
      value = {
        kalyanBima: raw.kalyanBima === true,
        auditions: raw.auditions !== false,
        health: raw.health !== false,
        events: raw.events !== false,
        quiz: raw.quiz !== false,
        greetings: raw.greetings !== false,
        rasi: raw.rasi !== false,
        villages: raw.villages !== false,
        rewards: raw.rewards !== false,
        subscriptions: raw.subscriptions !== false,
      };
    } else if (key === 'home.heroHeight') {
      if (typeof value !== 'number' || !Number.isInteger(value) || value < 220 || value > 440) {
        throw new BadRequestException('Hero height must be between 220 and 440');
      }
    } else if (key.startsWith('home.')) {
      if (typeof value !== 'string' || value.length > (key === 'home.heroImageUrl' ? 2048 : 100)) {
        throw new BadRequestException('Invalid Home setting');
      }
      if (key === 'home.heroImageUrl' && value.trim()) {
        if (!(await this.isValidImageSource(value.trim()))) {
          throw new BadRequestException('Choose a library image or enter a public HTTPS image URL');
        }
      }
      value = value.trim();
    }
    if (
      key === 'points.checkin' &&
      (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > 1000)
    ) {
      throw new BadRequestException('Enter a whole daily reward between 0 and 1000');
    }
    if (key.startsWith('support.')) {
      const text = typeof value === 'string' ? value.trim() : null;
      const valid = key === 'support.whatsapp' ? /^\d{8,15}$/ : /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (text == null || text.length > 160 || (text && !valid.test(text))) {
        throw new BadRequestException('Enter a valid support contact');
      }
      value = text;
    }
    const v = value as Prisma.InputJsonValue;
    await this.prisma.appSetting.upsert({
      where: { key },
      update: { value: v },
      create: { key, value: v },
    });
    await this.redis.del('home:settings');
    await this.redis.del('website:config');
    await this.audit(actor, 'setting.save', 'setting', key, { value: v });
    return { key, value };
  }
  async myPermissions(userId: string) {
    const row = await this.prisma.appSetting.findUnique({
      where: { key: 'staff.permissions' },
      select: { value: true },
    });
    const map =
      row?.value && typeof row.value === 'object' && !Array.isArray(row.value)
        ? (row.value as Record<string, unknown>)
        : {};
    const list = map[userId];
    return {
      permissions: Array.isArray(list)
        ? list.filter((x): x is string => typeof x === 'string')
        : null,
    };
  }
  staff() {
    return this.prisma.user.findMany({
      where: { role: { in: ['editor', 'admin', 'superadmin'] }, deletedAt: null },
      orderBy: { createdAt: 'asc' },
      select: { id: true, name: true, phone: true, role: true, status: true },
    });
  }
  async promote(actor: string, dto: PromoteDto) {
    const u = await this.prisma.user.findUnique({
      where: { phone: dto.phone },
      select: { id: true },
    });
    if (!u)
      throw new NotFoundException(
        'No app user with this phone. They must sign in to the app once first.',
      );
    return this.setRole(actor, u.id, dto.role);
  }
  async setRole(actor: string, id: string, role: 'user' | 'editor' | 'admin') {
    const changed = await this.prisma.$transaction(async (tx) => {
      await this.sessions.lockUser(tx, id);
      const u = await tx.user.findUnique({ where: { id } });
      if (!u || u.deletedAt) throw new NotFoundException();
      if (u.role === 'superadmin') throw new ForbiddenException('Cannot change a superadmin');
      if (u.role === role) return false;
      if (role !== 'user' && (u.status !== 'active' || !u.email || !u.passwordHash)) {
        throw new BadRequestException(
          'Staff need an active account, email address, and password before promotion',
        );
      }
      await tx.user.update({ where: { id }, data: { role } });
      await this.sessions.revokeAll(tx, id);
      await tx.auditLog.create({
        data: {
          actorId: actor,
          action: 'staff.role',
          entity: 'user',
          entityId: id,
          meta: { role },
        },
      });
      return true;
    });
    if (changed) this.sessions.notifyRevoked(id);
    return { id, role };
  }

  // ---------- panchang ----------
  async savePanchang(actor: string, dto: PanchangDto) {
    const date = new Date(dto.date);
    const row = await this.prisma.panchang.upsert({
      where: { date },
      update: {
        tithi: dto.tithi,
        nakshatra: dto.nakshatra,
        sunrise: dto.sunrise,
        sunset: dto.sunset,
        festival: dto.festival,
      },
      create: {
        date,
        tithi: dto.tithi,
        nakshatra: dto.nakshatra,
        sunrise: dto.sunrise,
        sunset: dto.sunset,
        festival: dto.festival,
      },
    });
    const isToday = date.toISOString().slice(0, 10) === new Date().toISOString().slice(0, 10);
    if (isToday) await this.redis.del('panchang:today');
    await this.audit(actor, 'panchang.save', 'panchang', row.id, { date: dto.date });
    return row;
  }

  // ---------- events ----------
  async events(q: AdminListDto) {
    const [items, total] = await Promise.all([
      this.prisma.event.findMany({
        orderBy: { startsAt: 'asc' },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
      }),
      this.prisma.event.count(),
    ]);
    return this.page(items, total, q);
  }
  async createEvent(actor: string, dto: EventDto) {
    const e = await this.prisma.event.create({
      data: {
        title: dto.title.trim(),
        category: dto.category?.trim() || 'Jatra Event',
        description: dto.description?.trim() || null,
        district: dto.district?.trim() || null,
        venue: dto.venue?.trim() || null,
        startsAt: new Date(dto.startsAt),
        endsAt: dto.endsAt ? new Date(dto.endsAt) : null,
      },
    });
    await this.redis.del(CACHE_KEYS.eventsUpcoming);
    await this.audit(actor, 'event.create', 'event', e.id);
    return e;
  }
  async updateEvent(actor: string, id: string, dto: EventDto) {
    const e = await this.prisma.event
      .update({
        where: { id },
        data: {
          title: dto.title.trim(),
          category: dto.category?.trim() || 'Jatra Event',
          description: dto.description?.trim() || null,
          district: dto.district?.trim() || null,
          venue: dto.venue?.trim() || null,
          startsAt: new Date(dto.startsAt),
          endsAt: dto.endsAt ? new Date(dto.endsAt) : null,
        },
      })
      .catch(() => {
        throw new NotFoundException();
      });
    await this.redis.del(CACHE_KEYS.eventsUpcoming);
    await this.audit(actor, 'event.update', 'event', id);
    return e;
  }
  async deleteEvent(actor: string, id: string) {
    await this.prisma.event.delete({ where: { id } }).catch(() => {
      throw new NotFoundException();
    });
    await this.redis.del(CACHE_KEYS.eventsUpcoming);
    await this.audit(actor, 'event.delete', 'event', id);
    return { id };
  }

  // ---------- troupes ----------
  async troupes(q: AdminListDto) {
    const where: Prisma.TroupeWhereInput = q.search
      ? { name: { contains: q.search, mode: 'insensitive' } }
      : {};
    const [items, total] = await Promise.all([
      this.prisma.troupe.findMany({
        where,
        orderBy: { name: 'asc' },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
        include: { _count: { select: { shorts: true, follows: true } } },
      }),
      this.prisma.troupe.count({ where }),
    ]);
    return this.page(items, total, q);
  }
  async createTroupe(actor: string, dto: TroupeDto) {
    const t = await this.prisma.troupe.create({ data: dto });
    await this.audit(actor, 'troupe.create', 'troupe', t.id);
    return t;
  }
  async updateTroupe(actor: string, id: string, dto: TroupeDto) {
    const t = await this.prisma.troupe.update({ where: { id }, data: dto }).catch(() => {
      throw new NotFoundException();
    });
    await this.audit(actor, 'troupe.update', 'troupe', id);
    return t;
  }
  async deleteTroupe(actor: string, id: string) {
    const used = await this.prisma.jatraShort.count({ where: { troupeId: id } });
    if (used > 0)
      throw new BadRequestException('Troupe has shorts attached; reassign or remove them first');
    await this.prisma.troupe.delete({ where: { id } }).catch(() => {
      throw new NotFoundException();
    });
    await this.audit(actor, 'troupe.delete', 'troupe', id);
    return { id };
  }

  // ---------- rewards catalog ----------
  async rewardsCatalog(q: AdminListDto) {
    const [items, total] = await Promise.all([
      this.prisma.reward.findMany({
        orderBy: { createdAt: 'desc' },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
        include: { _count: { select: { redemptions: true } } },
      }),
      this.prisma.reward.count(),
    ]);
    return this.page(items, total, q);
  }
  async createReward(actor: string, dto: RewardDto) {
    const r = await this.prisma.reward.create({ data: dto });
    await this.audit(actor, 'reward.create', 'reward', r.id);
    return r;
  }
  async updateReward(actor: string, id: string, dto: RewardDto) {
    const r = await this.prisma.reward.update({ where: { id }, data: dto }).catch(() => {
      throw new NotFoundException();
    });
    await this.audit(actor, 'reward.update', 'reward', id);
    return r;
  }
  async deleteReward(actor: string, id: string) {
    await this.prisma.reward.update({ where: { id }, data: { isActive: false } }).catch(() => {
      throw new NotFoundException();
    });
    await this.audit(actor, 'reward.deactivate', 'reward', id);
    return { id };
  }
  async fulfillRedemption(actorId: string, id: string) {
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.rewardRedemption.updateMany({
        where: { id, fulfilledAt: null },
        data: { fulfilledAt: new Date() },
      });
      const redemption = await tx.rewardRedemption.findUnique({ where: { id } });
      if (!redemption) throw new NotFoundException('Redemption not found');
      if (updated.count) {
        await tx.auditLog.create({
          data: { actorId, action: 'reward.fulfill', entity: 'redemption', entityId: id },
        });
      }
      return redemption;
    });
  }

  async redemptions(q: AdminListDto) {
    const [items, total] = await Promise.all([
      this.prisma.rewardRedemption.findMany({
        orderBy: { createdAt: 'desc' },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
        include: {
          reward: { select: { title: true } },
          user: { select: { name: true, phone: true } },
        },
      }),
      this.prisma.rewardRedemption.count(),
    ]);
    return this.page(items, total, q);
  }

  // ---------- greeting templates ----------
  async greetings(q: AdminListDto) {
    const [items, total] = await Promise.all([
      this.prisma.greetingTemplate.findMany({
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        skip: (q.page - 1) * q.limit,
        take: q.limit,
      }),
      this.prisma.greetingTemplate.count(),
    ]);
    return this.page(items, total, q);
  }
  async createGreeting(actor: string, dto: GreetingTemplateDto) {
    const g = await this.prisma.greetingTemplate.create({
      data: {
        key: dto.key.trim().toLowerCase(),
        label: dto.label.trim(),
        greeting: dto.greeting.trim(),
        imageUrl: dto.imageUrl?.trim() || null,
        isActive: dto.isActive ?? true,
        sortOrder: dto.sortOrder ?? 0,
      },
    });
    await this.redis.del(CACHE_KEYS.greetingsActive);
    await this.audit(actor, 'greeting.create', 'greeting_template', g.id);
    return g;
  }
  async updateGreeting(actor: string, id: string, dto: GreetingTemplateDto) {
    const g = await this.prisma.greetingTemplate
      .update({
        where: { id },
        data: {
          key: dto.key.trim().toLowerCase(),
          label: dto.label.trim(),
          greeting: dto.greeting.trim(),
          imageUrl: dto.imageUrl?.trim() || null,
          isActive: dto.isActive ?? true,
          sortOrder: dto.sortOrder ?? 0,
        },
      })
      .catch(() => {
        throw new NotFoundException();
      });
    await this.redis.del(CACHE_KEYS.greetingsActive);
    await this.audit(actor, 'greeting.update', 'greeting_template', id);
    return g;
  }
  async deleteGreeting(actor: string, id: string) {
    await this.prisma.greetingTemplate.delete({ where: { id } }).catch(() => {
      throw new NotFoundException();
    });
    await this.redis.del(CACHE_KEYS.greetingsActive);
    await this.audit(actor, 'greeting.delete', 'greeting_template', id);
    return { id };
  }

  // ---------- legal pages ----------
  legalPages() {
    return this.prisma.legalPage.findMany({ orderBy: [{ slug: 'asc' }, { language: 'asc' }] });
  }
  async saveLegalPage(actor: string, slug: string, dto: LegalPageDto) {
    const page = await this.prisma.legalPage.upsert({
      where: { slug_language: { slug, language: dto.language } },
      create: { slug, language: dto.language, title: dto.title.trim(), bodyHtml: dto.bodyHtml },
      update: { title: dto.title.trim(), bodyHtml: dto.bodyHtml },
    });
    await this.audit(actor, 'legal.update', 'legal_page', page.id, {
      slug,
      language: dto.language,
    });
    return page;
  }

  // ---------- recycle bin (articles: 30d -> bin, 7d purge | quizzes: 30d -> bin, 20d purge) ----------
  async syncRecycleBin() {
    const now = Date.now();
    const archiveCutoff = new Date(now - 30 * 86400_000);
    const articlePurgeCutoff = new Date(now - 7 * 86400_000);
    const quizPurgeCutoff = new Date(now - 20 * 86400_000);

    await Promise.all([
      this.prisma.article.updateMany({
        where: {
          deletedAt: null,
          createdAt: { lte: archiveCutoff },
        },
        data: { deletedAt: new Date(), status: 'archived' },
      }),
      this.prisma.article.deleteMany({
        where: {
          deletedAt: { lte: articlePurgeCutoff },
        },
      }),
      this.prisma.quiz.updateMany({
        where: {
          deletedAt: null,
          forDate: { lte: archiveCutoff },
        },
        data: { deletedAt: new Date(), isPublished: false },
      }),
      this.prisma.quiz.deleteMany({
        where: {
          deletedAt: { lte: quizPurgeCutoff },
        },
      }),
    ]);
  }

  async quizRecycleBin(q: AdminListDto) {
    await this.syncRecycleBin();
    const where: Prisma.QuizWhereInput = { deletedAt: { not: null } };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.quiz.findMany({
        where,
        orderBy: { deletedAt: 'desc' },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
        include: {
          category: { select: { id: true, name: true } },
          _count: { select: { attempts: true } },
        },
      }),
      this.prisma.quiz.count({ where }),
    ]);

    const now = Date.now();
    const items = rows.map((r) => {
      const deletedMs = r.deletedAt ? r.deletedAt.getTime() : now;
      const daysInBin = Math.floor((now - deletedMs) / 86400_000);
      return {
        ...r,
        daysLeft: Math.max(0, 20 - daysInBin),
      };
    });
    return this.page(items, total, q);
  }

  async restoreQuizFromRecycleBin(actor: string, id: string) {
    const found = await this.prisma.quiz.findFirst({ where: { id, deletedAt: { not: null } } });
    if (!found) throw new NotFoundException('Quiz not found in Recycle Bin');
    const restored = await this.prisma.quiz.update({
      where: { id },
      data: { deletedAt: null, isPublished: false },
      include: { category: { select: { id: true, name: true } } },
    });
    await this.audit(actor, 'quiz.restore', 'quiz', id);
    return restored;
  }

  async purgeQuizFromRecycleBin(actor: string, id: string) {
    const found = await this.prisma.quiz.findFirst({ where: { id, deletedAt: { not: null } } });
    if (!found) throw new NotFoundException('Quiz not found in Recycle Bin');
    await this.prisma.quiz.delete({ where: { id } });
    await this.audit(actor, 'quiz.purge', 'quiz', id);
    return { id };
  }

  async recycleBin(q: AdminListDto) {
    await this.syncRecycleBin();
    const where: Prisma.ArticleWhereInput = { deletedAt: { not: null } };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.article.findMany({
        where,
        orderBy: { deletedAt: 'desc' },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
        select: {
          id: true,
          title: true,
          kind: true,
          language: true,
          deletedAt: true,
          createdAt: true,
        },
      }),
      this.prisma.article.count({ where }),
    ]);

    const now = Date.now();
    const items = rows.map((r) => {
      const deletedMs = r.deletedAt ? r.deletedAt.getTime() : now;
      const daysInBin = Math.floor((now - deletedMs) / 86400_000);
      return {
        ...r,
        daysLeft: Math.max(0, 7 - daysInBin),
      };
    });

    return this.page(items, total, q);
  }

  async restoreFromRecycleBin(actor: string, id: string) {
    const found = await this.prisma.article.findFirst({ where: { id, deletedAt: { not: null } } });
    if (!found) throw new NotFoundException('Item not found in Recycle Bin');
    const restored = await this.prisma.article.update({
      where: { id },
      data: { deletedAt: null, status: 'draft' },
    });
    await this.audit(actor, 'article.restore', 'article', id);
    return restored;
  }

  async purgeFromRecycleBin(actor: string, id: string) {
    const found = await this.prisma.article.findFirst({ where: { id, deletedAt: { not: null } } });
    if (!found) throw new NotFoundException('Item not found in Recycle Bin');
    await this.prisma.article.delete({ where: { id } });
    await this.audit(actor, 'article.purge', 'article', id);
    return { id };
  }
}
