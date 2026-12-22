import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { CreateShortDto } from './dto/create-short.dto';
import { paginate, skip } from '../../common/utils/pagination';

@Injectable()
export class ShortsService {
  constructor(private readonly prisma: PrismaService) {}

  async feed(page: number, limit: number, userId?: string) {
    const [items, total] = await this.prisma.$transaction([
      this.prisma.jatraShort.findMany({
        where: { status: 'published', deletedAt: null, videoMedia: { status: 'ready' } },
        include: {
          troupe: true,
          reactions: userId ? { where: { userId }, select: { id: true } } : false,
          bookmarks: userId ? { where: { userId }, select: { userId: true } } : false,
          videoMedia: {
            select: { hlsUrl: true, cdnUrl: true, posterUrl: true, durationSec: true },
          },
        },
        skip: skip(page, limit),
        take: limit,
        orderBy: { publishedAt: 'desc' },
      }),
      this.prisma.jatraShort.count({
        where: { status: 'published', deletedAt: null, videoMedia: { status: 'ready' } },
      }),
    ]);
    return paginate(
      items.map(({ reactions, bookmarks, ...item }) => ({
        ...item,
        isLiked: Boolean(reactions?.length),
        isSaved: Boolean(bookmarks?.length),
      })),
      total,
      page,
      limit,
    );
  }

  async item(id: string, userId?: string) {
    const item = await this.prisma.jatraShort.findFirst({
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
    return this.prisma.$transaction(async (tx) => {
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
    return this.prisma.jatraShort.create({ data: { ...shortData, publishedAt: new Date() } });
  }
}
