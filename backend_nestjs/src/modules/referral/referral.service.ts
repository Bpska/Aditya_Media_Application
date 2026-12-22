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
    const [count, earned, awards] = await Promise.all([
      this.prisma.user.count({ where: { referredById: userId } }),
      this.prisma.pointsLedger.aggregate({
        where: { userId, reason: 'referral_bonus' },
        _sum: { delta: true },
      }),
      this.awards(),
    ]);
    const base =
      this.config.get<string>('REFERRAL_LINK_BASE') ??
      'https://play.google.com/store/apps/details?id=com.logisaar.adityamedia.aditya_media';
    const shareLink = base.includes('play.google.com/') ? base : `${base}/${user.referralCode}`;
    return {
      code: user.referralCode,
      shareLink,
      shareText: `Join me on Aditya Media - Odia news, Jatra, rasi phala and more! Use my code ${user.referralCode} to get ${awards.welcome} bonus points. ${shareLink}`,
      totalReferrals: count,
      pointsEarned: earned._sum.delta ?? 0,
      rewardPerReferral: awards.inviter,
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
    const awards = await this.awards();
    await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM users WHERE id IN (${userId}::uuid, ${referrer.id}::uuid) ORDER BY id FOR UPDATE`;
      const inviter = await tx.user.findUniqueOrThrow({ where: { id: referrer.id } });
      if (inviter.status !== 'active' || inviter.referredById === userId) {
        throw new BadRequestException('Invalid referral code');
      }
      const claim = await tx.user.updateMany({
        where: { id: userId, status: 'active', referredById: null },
        data: { referredById: referrer.id, points: { increment: awards.welcome } },
      });
      if (!claim.count) throw new BadRequestException('A referral code is already applied');
      await tx.user.update({
        where: { id: inviter.id },
        data: { points: { increment: awards.inviter } },
      });
      await tx.pointsLedger.createMany({
        data: [
          { userId, delta: awards.welcome, reason: 'referral_welcome' },
          { userId: inviter.id, delta: awards.inviter, reason: 'referral_bonus' },
        ],
      });
    });
    return { applied: true, earned: awards.welcome };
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

  private async awards() {
    const rows = await this.prisma.appSetting.findMany({
      where: { key: { in: ['points.referrer', 'points.newUser'] } },
    });
    const pointValue = (key: string, fallback: number) => {
      const value = rows.find((row) => row.key === key)?.value;
      return typeof value === 'number' &&
        Number.isSafeInteger(value) &&
        value >= 0 &&
        value <= 10000
        ? value
        : fallback;
    };
    return {
      inviter: pointValue('points.referrer', REFERRAL_REWARD_REFERRER),
      welcome: pointValue('points.newUser', REFERRAL_REWARD_NEW_USER),
    };
  }

  private canApply(referredById: string | null, createdAt: Date): boolean {
    if (referredById) return false;
    return Date.now() - createdAt.getTime() < REFERRAL_APPLY_WINDOW_DAYS * 86400000;
  }

  private async assignCode(userId: string) {
    for (let i = 0; i < 5; i++) {
      try {
        await this.prisma.user.updateMany({
          where: { id: userId, referralCode: null },
          data: { referralCode: generateReferralCode() },
        });
        return this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
      } catch (error) {
        if (!(
          typeof error === 'object' &&
          error !== null &&
          'code' in error &&
          error.code === 'P2002'
        )) {
          throw error;
        }
      }
    }
    throw new BadRequestException('Could not generate a referral code, please retry');
  }
}
