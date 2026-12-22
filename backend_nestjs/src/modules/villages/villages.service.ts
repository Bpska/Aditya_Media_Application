import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { QueryVillageDto } from './dto/query-village.dto';
import { VillageCorrectionDto } from './dto/village-correction.dto';
import { paginate, skip } from '../../common/utils/pagination';

@Injectable()
export class VillagesService {
  constructor(private readonly prisma: PrismaService) {}

  async search(q: QueryVillageDto) {
    const where: Prisma.VillageWhereInput = {
      ...(q.district ? { district: { equals: q.district, mode: 'insensitive' } } : {}),
      ...(q.pin ? { pin: q.pin } : {}),
      ...(q.policeStation
        ? { policeStation: { contains: q.policeStation, mode: 'insensitive' } }
        : {}),
    };

    if (q.search?.trim()) {
      return this.rankedSearch(where, q.search.trim(), q.page, q.limit);
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.village.findMany({
        where,
        skip: skip(q.page, q.limit),
        take: q.limit,
        orderBy: { name: 'asc' },
      }),
      this.prisma.village.count({ where }),
    ]);
    return paginate(items, total, q.page, q.limit);
  }

  /** Full-text search ranked by Postgres tsvector (see prisma/sql/001_fulltext.sql). */
  private async rankedSearch(
    where: Prisma.VillageWhereInput,
    term: string,
    page: number,
    limit: number,
  ) {
    const ranked = await this.prisma.$queryRaw<{ id: string; rank: number }[]>`
      SELECT id, ts_rank("searchVector", plainto_tsquery('simple', ${term})) AS rank
      FROM villages
      WHERE "searchVector" @@ plainto_tsquery('simple', ${term})
      ORDER BY rank DESC
      LIMIT 200
    `;
    const ids = ranked.map((r) => r.id);
    const total = ids.length;
    const pageIds = ids.slice((page - 1) * limit, (page - 1) * limit + limit);
    if (pageIds.length === 0) return paginate([], total, page, limit);

    const rows = await this.prisma.village.findMany({ where: { ...where, id: { in: pageIds } } });
    const byId = new Map(rows.map((r) => [r.id, r]));
    const ordered = pageIds
      .map((id) => byId.get(id))
      .filter((r): r is NonNullable<typeof r> => !!r);
    return paginate(ordered, total, page, limit);
  }

  async detail(id: string) {
    const village = await this.prisma.village.findUnique({ where: { id } });
    if (!village) throw new NotFoundException('Village not found');
    return village;
  }

  submitCorrection(villageId: string, userId: string, dto: VillageCorrectionDto) {
    return this.prisma.villageCorrection.create({ data: { ...dto, villageId, userId } });
  }

  pendingCorrections() {
    return this.prisma.villageCorrection.findMany({
      where: { status: 'pending' },
      include: { village: true },
      orderBy: { createdAt: 'asc' },
    });
  }

  async reviewCorrection(id: string, status: 'approved' | 'rejected', reviewer: string) {
    const ALLOWED_FIELDS = ['name', 'pin', 'policeStation', 'block', 'district', 'state'];
    const pending = await this.prisma.villageCorrection.findUnique({ where: { id } });
    if (!pending) throw new NotFoundException('Correction not found');
    if (status === 'approved' && !ALLOWED_FIELDS.includes(pending.field)) {
      throw new NotFoundException('Field is not editable via corrections');
    }
    const [correction] = await this.prisma.$transaction([
      this.prisma.villageCorrection.update({
        where: { id },
        data: { status, reviewedBy: reviewer },
      }),
      ...(status === 'approved'
        ? [
            this.prisma.village.update({
              where: { id: pending.villageId },
              data: { [pending.field]: pending.suggested } as Prisma.VillageUpdateInput,
            }),
          ]
        : []),
      this.prisma.auditLog.create({
        data: {
          actorId: reviewer,
          action: `correction.${status}`,
          entity: 'village_correction',
          entityId: id,
          meta: { field: pending.field, suggested: pending.suggested },
        },
      }),
    ]);
    return correction;
  }
}
