import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { RedisService } from '../../common/redis/redis.service';
import { CreateArticleDto } from './dto/create-article.dto';
import { UpdateArticleDto } from './dto/update-article.dto';
import { QueryArticleDto } from './dto/query-article.dto';
import { paginate, skip } from '../../common/utils/pagination';

@Injectable()
export class ArticlesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async list(q: QueryArticleDto) {
    const where: Prisma.ArticleWhereInput = {
      status: 'published',
      deletedAt: null,
      ...(q.kind ? { kind: q.kind } : {}),
      ...(q.categoryId ? { categoryId: q.categoryId } : {}),
      ...(q.language ? { language: q.language } : {}),
      ...(q.breaking ? { isBreaking: true } : {}),
    };

    if (q.search?.trim()) {
      return this.rankedSearch(where, q.search.trim(), q.page, q.limit);
    }

    const version = (await this.redis.get<string>('feed:version')) ?? 'initial';
    return this.redis.getOrSet(`feed:list:${version}:${JSON.stringify(q)}`, 60, async () => {
      const db = this.prisma.read;
      const [items, total] = await Promise.all([
        db.article.findMany({
          where,
          include: {
            category: true,
            coverMedia: true,
            author: { select: { id: true, name: true } },
            _count: { select: { likes: true } },
          },
          skip: skip(q.page, q.limit),
          take: q.limit,
          orderBy:
            q.sort === 'popular'
              ? [{ viewCount: 'desc' }, { publishedAt: 'desc' }, { id: 'asc' }]
              : [{ publishedAt: 'desc' }, { id: 'asc' }],
        }),
        db.article.count({ where }),
      ]);
      return paginate(
        items.map(({ _count, ...item }) => ({ ...item, likeCount: _count.likes })),
        total,
        q.page,
        q.limit,
      );
    });
  }

  /**
   * Full-text search ranked by Postgres tsvector (see prisma/sql/001_fulltext.sql).
   * Falls back to the caller's `where` filters (status, category, language, breaking).
   */
  private async rankedSearch(
    where: Prisma.ArticleWhereInput,
    term: string,
    page: number,
    limit: number,
  ) {
    const ranked = await this.prisma.$queryRaw<{ id: string; rank: number }[]>`
      SELECT id, ts_rank("searchVector", plainto_tsquery('simple', ${term})) AS rank
      FROM articles
      WHERE "deletedAt" IS NULL
        AND status = 'published'
        AND "searchVector" @@ plainto_tsquery('simple', ${term})
      ORDER BY rank DESC
      LIMIT 200
    `;
    const ids = ranked.map((r) => r.id);
    const total = ids.length;
    const pageIds = ids.slice((page - 1) * limit, (page - 1) * limit + limit);
    if (pageIds.length === 0) return paginate([], total, page, limit);

    const rows = await this.prisma.article.findMany({
      where: { ...where, id: { in: pageIds } },
      include: {
        category: true,
        coverMedia: true,
        author: { select: { id: true, name: true } },
        _count: { select: { likes: true } },
      },
    });
    const byId = new Map(rows.map((r) => [r.id, r]));
    const ordered = pageIds
      .map((id) => byId.get(id))
      .filter((r): r is NonNullable<typeof r> => !!r);
    return paginate(
      ordered.map(({ _count, ...item }) => ({ ...item, likeCount: _count.likes })),
      total,
      page,
      limit,
    );
  }

  async bySlug(slug: string) {
    const version = (await this.redis.get<string>('feed:version')) ?? 'initial';
    const detail = await this.redis.getOrSet(`feed:slug:${version}:${slug}`, 60, async () => {
      const legacyId = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(slug);
      const article = await this.prisma.read.article.findFirst({
        where: {
          status: 'published',
          deletedAt: null,
          ...(legacyId ? { OR: [{ slug }, { id: slug }] } : { slug }),
        },
        include: {
          category: true,
          coverMedia: true,
          audioMedia: true,
          author: { select: { id: true, name: true, avatarUrl: true } },
          _count: { select: { likes: true } },
        },
      });
      if (!article) return null;
      const { _count, ...rest } = article;
      return { ...rest, likeCount: _count.likes };
    });
    if (!detail) throw new NotFoundException('Article not found');
    // Fire-and-forget view count increment on primary DB
    this.prisma.article
      .update({ where: { id: detail.id }, data: { viewCount: { increment: 1 } } })
      .catch(() => undefined);
    return detail;
  }

  private async checkCover(id: string | null | undefined) {
    if (!id) return;
    const cover = await this.prisma.mediaAsset.findFirst({
      where: { id, type: 'image', status: 'ready', cdnUrl: { not: null } },
      select: { id: true },
    });
    if (!cover) throw new BadRequestException('Choose an available image from the library');
  }

  private async uniqueSlug(rawSlug: string): Promise<string> {
    const base =
      rawSlug
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'post';
    let candidate = base;
    let attempt = 0;
    while (
      await this.prisma.article.findUnique({
        where: { slug: candidate },
        select: { id: true },
      })
    ) {
      attempt += 1;
      const suffix = `${Date.now().toString(36).slice(-4)}${attempt > 1 ? attempt : ''}`;
      candidate = `${base}-${suffix}`;
    }
    return candidate;
  }

  async create(authorId: string, dto: CreateArticleDto) {
    await this.checkCover(dto.coverMediaId);
    const slug = await this.uniqueSlug(dto.slug || dto.title);
    const article = await this.prisma.article.create({
      data: {
        ...dto,
        slug,
        authorId,
        publishedAt: dto.status === 'published' ? new Date() : null,
      },
    });
    await this.redis.set('feed:version', `${Date.now()}-${Math.random()}`);
    return article;
  }

  async update(id: string, dto: UpdateArticleDto) {
    await this.checkCover(dto.coverMediaId);
    const data: Prisma.ArticleUncheckedUpdateInput = { ...dto };
    if (dto.status === 'published') data.publishedAt = new Date();
    const article = await this.prisma.article.update({ where: { id }, data });
    await this.redis.set('feed:version', `${Date.now()}-${Math.random()}`);
    return article;
  }

  async softDelete(id: string) {
    await this.prisma.article.update({
      where: { id },
      data: { deletedAt: new Date(), status: 'archived' },
    });
    await this.redis.set('feed:version', `${Date.now()}-${Math.random()}`);
    return { success: true };
  }
}
