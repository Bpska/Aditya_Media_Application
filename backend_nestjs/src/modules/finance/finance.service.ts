import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CACHE_KEYS } from '../../common/cache/cache.keys';
import { PrismaService } from '../../common/prisma/prisma.service';
import { RedisService } from '../../common/redis/redis.service';
import { AdminListDto } from '../admin/dto/admin.dto';
import { RecordTransactionDto, SubscribeDto, SubscriptionPlanDto } from './dto/finance.dto';

@Injectable()
export class FinanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  private async ensureDefaultPlans() {
    const count = await this.prisma.subscriptionPlan.count();
    if (count > 0) return;
    await this.prisma.subscriptionPlan.createMany({
      data: [
        {
          code: 'free',
          name: 'Free Reader',
          description: 'Daily Odisha news, village directory, and Panchang.',
          priceInr: 0,
          durationDays: 365,
          features: ['All regional news', 'Village directory', 'Daily Rasi Phal'],
          sortOrder: 0,
        },
        {
          code: 'plus',
          name: 'Aditya Plus (Monthly)',
          description: 'Ad-free reading, offline audio news, and 2x daily streak points.',
          priceInr: 49,
          durationDays: 30,
          features: ['Ad-free experience', '2x streak & quiz points', 'Priority Jatra alerts'],
          sortOrder: 1,
        },
        {
          code: 'vip',
          name: 'Aditya VIP (Annual)',
          description: 'Full annual access + Jatra VIP pass discounts + priority support.',
          priceInr: 399,
          durationDays: 365,
          features: ['All Plus benefits', 'VIP Jatra pass priority', 'Annual member badge'],
          sortOrder: 2,
        },
      ],
      skipDuplicates: true,
    });
  }

  async activePlans() {
    return this.redis.getOrSet(CACHE_KEYS.financePlans, 300, async () => {
      await this.ensureDefaultPlans();
      return this.prisma.subscriptionPlan.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: 'asc' }, { priceInr: 'asc' }],
      });
    });
  }

  async mySubscription(userId: string) {
    return this.prisma.userSubscription.findFirst({
      where: { userId, status: 'active', expiresAt: { gt: new Date() } },
      orderBy: { expiresAt: 'desc' },
      include: { plan: true },
    });
  }

  async subscribe(userId: string, dto: SubscribeDto) {
    const plan = await this.prisma.subscriptionPlan.findUnique({ where: { id: dto.planId } });
    if (!plan || !plan.isActive) throw new NotFoundException('Subscription plan not found');

    const now = new Date();
    const expiresAt = new Date(now.getTime() + plan.durationDays * 86400000);
    const paymentRef = plan.priceInr > 0 ? 'DEMO' : null;

    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId}::uuid FOR UPDATE`;
      const current = await tx.userSubscription.findFirst({
        where: { userId, planId: plan.id, status: 'active', expiresAt: { gt: now } },
        include: { plan: true },
      });
      if (current) return current;
      await tx.userSubscription.updateMany({
        where: { userId, status: 'active' },
        data: { status: 'expired' },
      });
      const sub = await tx.userSubscription.create({
        data: { userId, planId: plan.id, status: 'active', amountInr: 0, paymentRef, expiresAt },
        include: { plan: true },
      });
      return sub;
    });
  }

  async adminSubscriptions(q: AdminListDto) {
    await this.ensureDefaultPlans();
    const [plans, items, total] = await Promise.all([
      this.prisma.subscriptionPlan.findMany({
        orderBy: [{ sortOrder: 'asc' }, { priceInr: 'asc' }],
      }),
      this.prisma.userSubscription.findMany({
        orderBy: { startedAt: 'desc' },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
        include: {
          user: { select: { id: true, name: true, phone: true, email: true } },
          plan: { select: { name: true, code: true } },
        },
      }),
      this.prisma.userSubscription.count(),
    ]);
    return { plans, items, total, page: q.page, limit: q.limit };
  }

  async createPlan(dto: SubscriptionPlanDto) {
    const plan = await this.prisma.subscriptionPlan.create({
      data: {
        code: dto.code.trim().toLowerCase(),
        name: dto.name.trim(),
        description: dto.description?.trim() || null,
        priceInr: dto.priceInr,
        durationDays: dto.durationDays,
        isActive: dto.isActive ?? true,
        features: [],
      },
    });
    await this.redis.del(CACHE_KEYS.financePlans);
    return plan;
  }

  async togglePlan(id: string, isActive: boolean) {
    const plan = await this.prisma.subscriptionPlan.findUnique({ where: { id } });
    if (!plan) throw new NotFoundException('Plan not found');
    const updated = await this.prisma.subscriptionPlan.update({
      where: { id },
      data: { isActive },
    });
    await this.redis.del(CACHE_KEYS.financePlans);
    return updated;
  }

  async financeSummary() {
    const [subAgg, adAgg, insPolicyAgg, payoutAgg, expenseAgg, activeSubscribers] =
      await Promise.all([
        this.prisma.financeTransaction.aggregate({
          where: { type: 'subscription', status: 'completed' },
          _sum: { amountInr: true },
        }),
        this.prisma.financeTransaction.aggregate({
          where: { type: 'ad_revenue', status: 'completed' },
          _sum: { amountInr: true },
        }),
        this.prisma.insurancePolicy.aggregate({
          where: { status: 'active' },
          _sum: { yearlyPremium: true },
        }),
        this.prisma.financeTransaction.aggregate({
          where: { type: 'payout', status: 'completed' },
          _sum: { amountInr: true },
        }),
        this.prisma.financeTransaction.aggregate({
          where: { type: 'expense', status: 'completed' },
          _sum: { amountInr: true },
        }),
        this.prisma.userSubscription.count({
          where: { status: 'active', expiresAt: { gt: new Date() } },
        }),
      ]);

    const subscriptionRevenue = subAgg._sum.amountInr ?? 0;
    const adRevenue = adAgg._sum.amountInr ?? 0;
    const insuranceRevenue = insPolicyAgg._sum.yearlyPremium ?? 0;
    const totalRevenue = subscriptionRevenue + adRevenue + insuranceRevenue;
    const totalOutflow = (payoutAgg._sum.amountInr ?? 0) + (expenseAgg._sum.amountInr ?? 0);

    return {
      totalRevenue,
      subscriptionRevenue,
      insuranceRevenue,
      adRevenue,
      totalOutflow,
      netBalance: totalRevenue - totalOutflow,
      activeSubscribers,
    };
  }

  async transactions(q: AdminListDto) {
    const where = q.status ? { type: q.status } : {};
    const [items, total] = await Promise.all([
      this.prisma.financeTransaction.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
        include: { user: { select: { name: true, phone: true } } },
      }),
      this.prisma.financeTransaction.count({ where }),
    ]);
    return { items, total, page: q.page, limit: q.limit };
  }

  async recordTransaction(dto: RecordTransactionDto) {
    if (dto.amountInr <= 0) throw new BadRequestException('Amount must be positive');
    return this.prisma.financeTransaction.create({
      data: {
        type: dto.type,
        amountInr: dto.amountInr,
        status: dto.status ?? 'completed',
        reference: dto.reference?.trim() || `FIN-${Date.now().toString().slice(-6)}`,
        note: dto.note?.trim() || null,
      },
    });
  }
}
