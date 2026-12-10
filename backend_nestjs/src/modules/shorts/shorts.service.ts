import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { CreateShortDto } from './dto/create-short.dto';
import { paginate, skip } from '../../common/utils/pagination';

@Injectable()
export class ShortsService {
  constructor(private readonly prisma: PrismaService) {}

  async feed(page: number, limit: number) {
    const [items, total] = await this.prisma.$transaction([
      this.prisma.jatraShort.findMany({
        where: { status: 'published', deletedAt: null, videoMedia: { status: 'ready' } },
        include: {
          troupe: true,
          videoMedia: { select: { hlsUrl: true, cdnUrl: true, posterUrl: true, durationSec: true } },
        },
        skip: skip(page, limit),
        take: limit,
        orderBy: { publishedAt: 'desc' },
      }),
      this.prisma.jatraShort.count({ where: { status: 'published', deletedAt: null, videoMedia: { status: 'ready' } } }),
    ]);
    return paginate(items, total, page, limit);
  }

  async toggleLike(shortId: string, userId: string) {
    const existing = await this.prisma.reaction.findUnique({
      where: { userId_shortId: { userId, shortId } },
    });
    if (existing) {
      await this.prisma.$transaction([
        this.prisma.reaction.delete({ where: { id: existing.id } }),
        this.prisma.jatraShort.update({
          where: { id: shortId },
          data: { likeCount: { decrement: 1 } },
        }),
      ]);
      return { liked: false };
    }
    await this.prisma.$transaction([
      this.prisma.reaction.create({ data: { userId, shortId, type: 'like' } }),
      this.prisma.jatraShort.update({
        where: { id: shortId },
        data: { likeCount: { increment: 1 } },
      }),
    ]);
    return { liked: true };
  }

  async create(dto: CreateShortDto) {
    const asset = await this.prisma.mediaAsset.findFirst({ where: { id: dto.videoMediaId, type: 'video', status: 'ready' } });
    if (!asset || (!asset.hlsUrl && !asset.cdnUrl)) throw new BadRequestException('The video must finish processing before publication. You can also use a hosted playback link.');
    return this.prisma.jatraShort.create({ data: { ...dto, publishedAt: new Date() } });
  }
}
