import { randomUUID } from 'node:crypto';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CACHE_KEYS } from '../../common/cache/cache.keys';
import { PrismaService } from '../../common/prisma/prisma.service';
import { RedisService } from '../../common/redis/redis.service';
import { InsurancePlanDto } from './dto/insurance-plan.dto';
import { SubmitKycDto } from './dto/submit-kyc.dto';

@Injectable()
export class InsuranceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  plans(publicOnly: boolean) {
    const query = () =>
      this.prisma.insurancePlan.findMany({
        where: publicOnly ? { isPublished: true } : {},
        orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
        select: {
          id: true,
          nameEnglish: true,
          nameOdia: true,
          yearlyPremium: true,
          coverAmount: true,
          description: true,
          isPopular: true,
          isPublished: true,
          sortOrder: true,
        },
      });
    return publicOnly ? this.redis.getOrSet(CACHE_KEYS.insurancePlansPublic, 300, query) : query();
  }

  async updatePlan(id: string, actorId: string, data: InsurancePlanDto) {
    const plan = await this.prisma.$transaction(async (tx) => {
      const result = await tx.insurancePlan.updateMany({ where: { id }, data });
      if (!result.count) throw new NotFoundException('Plan not found');
      const updated = await tx.insurancePlan.findUniqueOrThrow({ where: { id } });
      await tx.auditLog.create({
        data: { actorId, action: 'insurance.plan.update', entity: 'insurance_plan', entityId: id },
      });
      return updated;
    });
    await this.redis.del(CACHE_KEYS.insurancePlansPublic);
    return plan;
  }

  async submitKyc(userId: string, dto: SubmitKycDto) {
    if (!dto.dpdpConsent) throw new BadRequestException('DPDP consent is required');
    const digits = dto.aadhaarNumber.replace(/[ -]/g, '');
    if (!/^\d{4,12}$/.test(digits)) throw new BadRequestException('Enter valid identity digits');
    if (!dto.fullName.trim() || !dto.nomineeName.trim() || !dto.nomineeRelation.trim()) {
      throw new BadRequestException('Applicant and nominee details are required');
    }
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM insurance_plans WHERE id = ${dto.planId} FOR SHARE`;
      const plan = await tx.insurancePlan.findFirst({
        where: { id: dto.planId, isPublished: true },
      });
      if (!plan) throw new NotFoundException('This insurance plan is no longer available');
      const prefix = plan.id[0].toUpperCase();
      return tx.insurancePolicy.create({
        data: {
          userId,
          planId: plan.id,
          planName: plan.nameEnglish,
          yearlyPremium: plan.yearlyPremium,
          coverAmount: plan.coverAmount,
          policyNumber: 'JKB-' + prefix + '-' + randomUUID().replaceAll('-', '').toUpperCase(),
          fullName: dto.fullName.trim(),
          aadhaarLast4: digits.slice(-4),
          team: dto.team?.trim() || null,
          artistRole: dto.artistRole?.trim() || null,
          nomineeName: dto.nomineeName.trim(),
          nomineeRelation: dto.nomineeRelation.trim(),
          dpdpConsent: dto.dpdpConsent,
          status: 'pending',
          validUntil: '31 March ' + (new Date().getFullYear() + 1),
        },
      });
    });
  }

  async myPolicies(userId: string) {
    const items = await this.prisma.insurancePolicy.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
    return { latest: items[0] ?? null, items };
  }
}
