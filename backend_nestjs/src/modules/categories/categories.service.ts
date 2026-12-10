import { Injectable } from '@nestjs/common';
import { CACHE_KEYS } from '../../common/cache/cache.keys';
import { PrismaService } from '../../common/prisma/prisma.service';
import { RedisService } from '../../common/redis/redis.service';
import { CategoryDto } from './dto/category.dto';

@Injectable()
export class CategoriesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  list() {
    return this.redis.getOrSet(CACHE_KEYS.categoriesActive, 300, () =>
      this.prisma.category.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
      }),
    );
  }

  async create(dto: CategoryDto) {
    const row = await this.prisma.category.create({ data: dto });
    await this.redis.del(CACHE_KEYS.categoriesActive);
    return row;
  }

  async update(id: string, dto: CategoryDto) {
    const row = await this.prisma.category.update({ where: { id }, data: dto });
    await this.redis.del(CACHE_KEYS.categoriesActive);
    return row;
  }

  async deactivate(id: string) {
    const row = await this.prisma.category.update({ where: { id }, data: { isActive: false } });
    await this.redis.del(CACHE_KEYS.categoriesActive);
    return row;
  }
}
