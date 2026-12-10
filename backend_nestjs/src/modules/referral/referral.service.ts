import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../common/prisma/prisma.service';
import {
  generateReferralCode,
  REFERRAL_APPLY_WINDOW_DAYS,
  REFERRAL_REWARD_NEW_USER,
  REFERRAL_REWARD_REFERRER,
} from './referral.util';

@Injectable()
export class ReferralService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  /** Returns the user's code (creating one for older accounts), share link and stats. */
  async me(userId: string) {
    let user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (!user.referralCode) {
      user = await this.assignCode(userId);
    }
    const [count, earned] = await Promise.all([
      this.prisma.user.count({ where: { referredById: userId } }),
      this.prisma.pointsLedger.aggregate({
        where: { userId, reason: 'referral_bonus' },
        _sum: { delta: true },
      }),
    ]);
    const base = this.config.get<string>('REFERRAL_LINK_BASE') ?? 'https://adityamedia.app/r';
    return {
      code: user.referralCode,
      shareLink: `${base}/${user.referralCode}`,
      shareText: `Join me on Aditya Media - Odia news, Jatra, rasi phala and more! Use my code ${user.referralCode} to get ${REFERRAL_REWARD_NEW_USER} bonus points. ${base}/${user.referralCode}`,
      totalReferrals: count,
      pointsEarned: earned._sum.delta ?? 0,
      rewardPerReferral: REFERRAL_REWARD_REFERRER,
      canApplyCode: this.canApply(user.referredById, user.createdAt),
    };
  }

  /** A new user enters a friend's code. Both get points, once. */
  async apply(userId: string, rawCode: string) {
    const code = rawCode.trim().toUpperCase();
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (user.referredById) throw new BadRequestException('A referral code is already applied');
    if (!this.canApply(null, user.createdAt)) {
      throw new BadRequestException(
        `Referral codes can only be applied within ${REFERRAL_APPLY_WINDOW_DAYS} days of signup`,
      );
    }
    const referrer = await this.prisma.user.findUnique({ where: { referralCode: code } });
    if (!referrer || referrer.status !== 'active')
      throw new BadRequestException('Invalid referral code');
    if (referrer.id === userId) throw new BadRequestException('You cannot use your own code');
    // Also block the reverse direction: if `referrer` was themselves referred by `userId`,
    // applying here would create a two-node circular referral loop.
    if (referrer.referredById === userId) throw new BadRequestException('Invalid referral code');

    // Atomic claim: only succeeds if referredById is still null at commit time, so two
    // concurrent "apply" calls for the same user can't both go through (TOCTOU guard).
    const claim = await this.prisma.user.updateMany({
      where: { id: userId, referredById: null },
      data: { referredById: referrer.id, points: { increment: REFERRAL_REWARD_NEW_USER } },
    });
    if (claim.count === 0) throw new BadRequestException('A referral code is already applied');

    await this.prisma.$transaction([
      this.prisma.pointsLedger.create({
        data: { userId, delta: REFERRAL_REWARD_NEW_USER, reason: 'referral_welcome' },
      }),
      this.prisma.user.update({
        where: { id: referrer.id },
        data: { points: { increment: REFERRAL_REWARD_REFERRER } },
      }),
      this.prisma.pointsLedger.create({
        data: { userId: referrer.id, delta: REFERRAL_REWARD_REFERRER, reason: 'referral_bonus' },
      }),
    ]);
    return { applied: true, earned: REFERRAL_REWARD_NEW_USER };
  }

  /** Admin: top referrers. */
  leaderboard(limit = 20) {
    return this.prisma.user.findMany({
      where: { referrals: { some: {} } },
      select: { id: true, name: true, phone: true, _count: { select: { referrals: true } } },
      orderBy: { referrals: { _count: 'desc' } },
      take: limit,
    });
  }

  private canApply(referredById: string | null, createdAt: Date): boolean {
    if (referredById) return false;
    return Date.now() - createdAt.getTime() < REFERRAL_APPLY_WINDOW_DAYS * 86400000;
  }

  private async assignCode(userId: string) {
    for (let i = 0; i < 5; i++) {
      try {
        return await this.prisma.user.update({
          where: { id: userId },
          data: { referralCode: generateReferralCode() },
        });
      } catch {
        /* unique collision - retry */
      }
    }
    throw new BadRequestException('Could not generate a referral code, please retry');
  }
}
