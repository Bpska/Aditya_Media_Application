import {
  BadRequestException,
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
import { AdminListDto } from './dto/admin.dto';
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
  RewardDto,
  SaveAstrologyDto,
  TroupeDto,
  VillageDto,
} from './dto/content.dto';

const ALLOWED_SETTINGS = [
  'points.checkin',
  'points.referrer',
  'points.newUser',
  'streak.enabled',
  'app.minVersion',
  'app.maintenance',
  'app.announcement',
  'home.heroTitle',
  'home.heroSubtitle',
  'home.heroImageUrl',
  'home.heroImages',
  'home.heroActionLabel',
  'home.heroHeight',
  'website.heroDesktopImages',
  'website.heroMobileImages',
  'support.whatsapp',
  'support.email',
  'auditions.open',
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

  // ---------- quizzes ----------
  async quizzes(q: AdminListDto) {
    const [items, total] = await Promise.all([
      this.prisma.quiz.findMany({
        orderBy: [{ forDate: 'desc' }, { sortOrder: 'asc' }, { id: 'asc' }],
        skip: (q.page - 1) * q.limit,
        take: q.limit,
        include: { _count: { select: { attempts: true } } },
      }),
      this.prisma.quiz.count(),
    ]);
    return this.page(items, total, q);
  }
  async saveQuiz(actor: string, dto: CreateQuizDto, id?: string) {
    const options = dto.options.map((option) => option.trim());
    const question = dto.question.trim();
    if (!question || options.some((option) => !option) || dto.answerIndex >= options.length) {
      throw new BadRequestException('Enter a question, valid options and a correct answer');
    }
    return this.prisma.$transaction(async (tx) => {
      const data = { ...dto, question, options, forDate: new Date(dto.forDate.slice(0, 10)) };
      if (id) {
        await tx.$queryRaw`SELECT id FROM quizzes WHERE id = ${id}::uuid FOR UPDATE`;
        const old = await tx.quiz.findUnique({
          where: { id },
          include: { _count: { select: { attempts: true } } },
        });
        if (!old) throw new NotFoundException('Quiz question not found');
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
        ? await tx.quiz.update({ where: { id }, data })
        : await tx.quiz.create({ data });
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
      const row = await tx.quiz.findUnique({
        where: { id },
        include: { _count: { select: { attempts: true } } },
      });
      if (!row) throw new NotFoundException('Quiz question not found');
      if (row._count.attempts)
        throw new BadRequestException('Unpublish this question to retain its results');
      await tx.quiz.delete({ where: { id } });
      await tx.auditLog.create({
        data: { actorId: actor, action: 'quiz.delete', entity: 'quiz', entityId: id },
      });
      return { id };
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

  // ---------- settings & staff ----------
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
    await this.audit(actor, 'setting.save', 'setting', key, { value: v });
    return { key, value };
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
        title: dto.title,
        district: dto.district,
        venue: dto.venue,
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
          title: dto.title,
          district: dto.district,
          venue: dto.venue,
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

  // ---------- recycle bin (30 days -> bin, 7 days in bin -> permanent delete) ----------
  async syncRecycleBin() {
    const now = Date.now();
    const archiveCutoff = new Date(now - 30 * 86400_000);
    const purgeCutoff = new Date(now - 7 * 86400_000);

    await this.prisma.article.updateMany({
      where: {
        deletedAt: null,
        createdAt: { lte: archiveCutoff },
      },
      data: { deletedAt: new Date(), status: 'archived' },
    });

    await this.prisma.article.deleteMany({
      where: {
        deletedAt: { lte: purgeCutoff },
      },
    });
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
