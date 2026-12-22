import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { RedisService } from '../../common/redis/redis.service';
import { CreateCommentDto, ListCommentsDto } from './dto/social.dto';

@Injectable()
export class SocialService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  private async commentsFor(where: { articleId?: string; shortId?: string }, q: ListCommentsDto) {
    const [items, total] = await Promise.all([
      this.prisma.comment.findMany({
        where: { ...where, isHidden: false, parentId: null },
        orderBy: { createdAt: 'desc' },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
        include: {
          user: { select: { id: true, name: true, avatarUrl: true } },
          replies: {
            where: { isHidden: false },
            orderBy: { createdAt: 'asc' },
            include: { user: { select: { id: true, name: true, avatarUrl: true } } },
          },
        },
      }),
      this.prisma.comment.count({ where: { ...where, isHidden: false, parentId: null } }),
    ]);
    return { items, total, page: q.page, limit: q.limit };
  }

  articleComments(articleId: string, q: ListCommentsDto) {
    return this.commentsFor({ articleId }, q);
  }
  async addArticleComment(userId: string, articleId: string, dto: CreateCommentDto) {
    const article = await this.prisma.article.findFirst({
      where: { id: articleId, deletedAt: null },
    });
    if (!article) throw new NotFoundException('Article not found');
    return this.prisma.comment.create({
      data: { body: dto.body, userId, articleId, targetType: 'article', parentId: dto.parentId },
      include: { user: { select: { id: true, name: true, avatarUrl: true } } },
    });
  }

  shortComments(shortId: string, q: ListCommentsDto) {
    return this.commentsFor({ shortId }, q);
  }
  async addShortComment(userId: string, shortId: string, dto: CreateCommentDto) {
    const short = await this.prisma.jatraShort.findFirst({
      where: { id: shortId, deletedAt: null },
    });
    if (!short) throw new NotFoundException('Short not found');
    return this.prisma.comment.create({
      data: { body: dto.body, userId, shortId, targetType: 'short', parentId: dto.parentId },
      include: { user: { select: { id: true, name: true, avatarUrl: true } } },
    });
  }

  async toggleBookmark(userId: string, articleId: string) {
    const existing = await this.prisma.bookmark.findUnique({
      where: { userId_articleId: { userId, articleId } },
    });
    if (existing) {
      await this.prisma.bookmark.delete({ where: { id: existing.id } });
      return { bookmarked: false };
    }
    const article = await this.prisma.article.findFirst({
      where: { id: articleId, deletedAt: null },
    });
    if (!article) throw new NotFoundException('Article not found');
    await this.prisma.bookmark.create({ data: { userId, articleId } });
    return { bookmarked: true };
  }

  async bookmarkStatus(userId: string, articleId: string) {
    const bookmark = await this.prisma.bookmark.findUnique({
      where: { userId_articleId: { userId, articleId } },
    });
    return { bookmarked: bookmark !== null };
  }

  async setBookmark(userId: string, articleId: string, bookmarked: boolean) {
    if (bookmarked) {
      const article = await this.prisma.article.findFirst({
        where: { id: articleId, status: 'published', deletedAt: null },
        select: { id: true },
      });
      if (!article) throw new NotFoundException('Article not found');
      await this.prisma.bookmark.createMany({
        data: [{ userId, articleId }],
        skipDuplicates: true,
      });
    } else {
      await this.prisma.bookmark.deleteMany({ where: { userId, articleId } });
    }
    return { bookmarked };
  }

  myBookmarks(userId: string) {
    return this.prisma.bookmark.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        article: {
          select: { id: true, title: true, slug: true, language: true, coverMediaId: true },
        },
      },
    });
  }

  async toggleFollow(userId: string, troupeId: string) {
    const existing = await this.prisma.follow.findUnique({
      where: { userId_troupeId: { userId, troupeId } },
    });
    if (existing) {
      await this.prisma.follow.delete({ where: { id: existing.id } });
      return { following: false };
    }
    const troupe = await this.prisma.troupe.findUnique({ where: { id: troupeId } });
    if (!troupe) throw new NotFoundException('Troupe not found');
    await this.prisma.follow.create({ data: { userId, troupeId } });
    return { following: true };
  }

  async toggleArticleLike(userId: string, articleId: string) {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM articles WHERE id = ${articleId}::uuid FOR UPDATE`;
      const article = await tx.article.findFirst({
        where: { id: articleId, status: 'published', deletedAt: null },
        select: { id: true },
      });
      if (!article) throw new NotFoundException('Article not found');
      const where = { userId, articleId };
      const removed = await tx.articleLike.deleteMany({ where });
      const liked = !removed.count;
      if (liked) await tx.articleLike.create({ data: where });
      const likeCount = await tx.articleLike.count({ where: { articleId } });
      return { liked, likeCount };
    });
  }

  async articleLikeStatus(userId: string, articleId: string) {
    const [entry, likeCount] = await Promise.all([
      this.prisma.articleLike.findUnique({ where: { userId_articleId: { userId, articleId } } }),
      this.prisma.articleLike.count({ where: { articleId } }),
    ]);
    return { liked: entry !== null, likeCount };
  }

  async setShortBookmark(userId: string, shortId: string, bookmarked: boolean) {
    if (bookmarked) {
      const short = await this.prisma.jatraShort.findFirst({
        where: { id: shortId, status: 'published', deletedAt: null },
        select: { id: true },
      });
      if (!short) throw new NotFoundException('Short not found');
      await this.prisma.shortBookmark.createMany({
        data: { userId, shortId },
        skipDuplicates: true,
      });
    } else {
      await this.prisma.shortBookmark.deleteMany({ where: { userId, shortId } });
    }
    return { bookmarked };
  }

  async recentActivity(userId: string) {
    const orderBy = { createdAt: 'desc' } as const;
    const article = { status: 'published', deletedAt: null } as const;
    const short = { ...article, videoMedia: { status: 'ready' } } as const;
    const articleSelect = {
      article: { select: { id: true, title: true, slug: true } },
      createdAt: true,
    };
    const shortSelect = { short: { select: { id: true, caption: true } }, createdAt: true };
    const [savedArticles, likedArticles, savedShorts, likedShorts] = await Promise.all([
      this.prisma.bookmark.findMany({
        where: { userId, article },
        orderBy,
        take: 50,
        select: articleSelect,
      }),
      this.prisma.articleLike.findMany({
        where: { userId, article },
        orderBy,
        take: 50,
        select: articleSelect,
      }),
      this.prisma.shortBookmark.findMany({
        where: { userId, short },
        orderBy,
        take: 50,
        select: shortSelect,
      }),
      this.prisma.reaction.findMany({
        where: { userId, short },
        orderBy,
        take: 50,
        select: shortSelect,
      }),
    ]);
    return [
      ...savedArticles.map(({ article, createdAt }) => ({
        ...article,
        createdAt,
        type: 'article',
        action: 'saved',
      })),
      ...likedArticles.map(({ article, createdAt }) => ({
        ...article,
        createdAt,
        type: 'article',
        action: 'liked',
      })),
      ...savedShorts.map(({ short, createdAt }) => ({
        id: short.id,
        title: short.caption ?? 'Stage highlight',
        createdAt,
        type: 'short',
        action: 'saved',
      })),
      ...likedShorts.map(({ short, createdAt }) => ({
        id: short.id,
        title: short.caption ?? 'Stage highlight',
        createdAt,
        type: 'short',
        action: 'liked',
      })),
    ].sort((a, b) => b.createdAt.valueOf() - a.createdAt.valueOf());
  }

  async articleInteractions(userId: string, articleIds: string[]) {
    const [likes, bookmarks, counts] = await Promise.all([
      this.prisma.articleLike.findMany({
        where: { userId, articleId: { in: articleIds } },
        select: { articleId: true },
      }),
      this.prisma.bookmark.findMany({
        where: { userId, articleId: { in: articleIds } },
        select: { articleId: true },
      }),
      this.prisma.articleLike.groupBy({
        by: ['articleId'],
        where: { articleId: { in: articleIds } },
        _count: { _all: true },
      }),
    ]);
    return {
      liked: likes.map(({ articleId }) => articleId),
      saved: bookmarks.map(({ articleId }) => articleId),
      counts: Object.fromEntries(counts.map(({ articleId, _count }) => [articleId, _count._all])),
    };
  }

  async recordShare(kind: 'article' | 'short', id: string) {
    const countKey = `${kind}:shareCount:${id}`;
    const current = (await this.redis.get<number>(countKey)) ?? 0;
    const next = current + 1;
    await this.redis.set(countKey, next, 365 * 86400);
    return { shareCount: next };
  }
}
