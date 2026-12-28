import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { RedisService } from '../../common/redis/redis.service';
import { CreateShortDto } from './dto/create-short.dto';
import { clampPagination, paginate, skip } from '../../common/utils/pagination';

@Injectable()
export class ShortsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async feed(rawPage: number, rawLimit: number, userId?: string) {
    const { page, limit } = clampPagination(rawPage, rawLimit);
    const ver = await this.redis.getVersion('shorts');
    const basePage = await this.redis.getOrSet(
      `shorts:feed:${ver}:p${page}:l${limit}`,
      45,
      async () => {
        const db = this.prisma.read;
        const where = {
          status: 'published' as const,
          deletedAt: null,
          videoMedia: { status: 'ready' as const },
        };
        const [items, total] = await Promise.all([
          db.jatraShort.findMany({
            where,
            include: {
              troupe: true,
              videoMedia: {
                select: { hlsUrl: true, cdnUrl: true, posterUrl: true, durationSec: true },
              },
            },
            skip: skip(page, limit),
            take: limit,
            orderBy: { publishedAt: 'desc' },
          }),
          db.jatraShort.count({ where }),
        ]);
        return { items, total };
      },
    );

    // Batched user reaction/bookmark overlay (eliminates N+1 queries while keeping feed cached in Redis)
    let likedIds = new Set<string>();
    let savedIds = new Set<string>();
    if (userId && basePage.items.length > 0) {
      const shortIds = basePage.items.map((item) => item.id);
      const [reactions, bookmarks] = await Promise.all([
        this.prisma.read.reaction.findMany({
          where: { userId, shortId: { in: shortIds } },
          select: { shortId: true },
        }),
        this.prisma.read.shortBookmark.findMany({
          where: { userId, shortId: { in: shortIds } },
          select: { shortId: true },
        }),
      ]);
      likedIds = new Set(reactions.map((r) => r.shortId));
      savedIds = new Set(bookmarks.map((b) => b.shortId));
    }

    return paginate(
      basePage.items.map((item) => ({
        ...item,
        isLiked: likedIds.has(item.id),
        isSaved: savedIds.has(item.id),
      })),
      basePage.total,
      page,
      limit,
    );
  }

  async item(id: string, userId?: string) {
    const db = this.prisma.read;
    const item = await db.jatraShort.findFirst({
      where: { id, status: 'published', deletedAt: null, videoMedia: { status: 'ready' } },
      include: {
        troupe: true,
        videoMedia: { select: { hlsUrl: true, cdnUrl: true, posterUrl: true, durationSec: true } },
        reactions: userId ? { where: { userId }, select: { id: true } } : false,
        bookmarks: userId ? { where: { userId }, select: { userId: true } } : false,
      },
    });
    if (!item) throw new NotFoundException('Short not found');
    const { reactions, bookmarks, ...short } = item;
    return { ...short, isLiked: Boolean(reactions?.length), isSaved: Boolean(bookmarks?.length) };
  }

  async toggleLike(shortId: string, userId: string) {
    const result = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM jatra_shorts WHERE id = ${shortId}::uuid FOR UPDATE`;
      const short = await tx.jatraShort.findFirst({
        where: { id: shortId, status: 'published', deletedAt: null },
        select: { id: true },
      });
      if (!short) throw new NotFoundException('Short not found');
      const removed = await tx.reaction.deleteMany({ where: { shortId, userId } });
      const liked = !removed.count;
      if (liked) await tx.reaction.create({ data: { shortId, userId, type: 'like' } });
      const { likeCount } = await tx.jatraShort.update({
        where: { id: shortId },
        data: { likeCount: { increment: liked ? 1 : -1 } },
        select: { likeCount: true },
      });
      return { liked, likeCount };
    });
    await this.redis.bumpVersion('shorts');
    return result;
  }

  async create(dto: CreateShortDto) {
    const asset = await this.prisma.mediaAsset.findFirst({
      where: { id: dto.videoMediaId, type: 'video', status: 'ready' },
    });
    if (!asset || (!asset.hlsUrl && !asset.cdnUrl))
      throw new BadRequestException(
        'The video must finish processing before publication. You can also use a hosted playback link.',
      );
    const { posterUrl, ...shortData } = dto;
    if (posterUrl?.trim()) {
      await this.prisma.mediaAsset.update({
        where: { id: asset.id },
        data: { posterUrl: posterUrl.trim() },
      });
    }
    const created = await this.prisma.jatraShort.create({
      data: { ...shortData, publishedAt: new Date() },
    });
    await this.redis.bumpVersion('shorts');
    return created;
  }
}
