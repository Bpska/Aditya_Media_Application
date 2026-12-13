import { BadRequestException, ConflictException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { randomBytes, randomInt, createHash } from 'crypto';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { RedisService } from '../../common/redis/redis.service';
import { SmsService } from './sms/sms.service';
import { generateReferralCode } from '../referral/referral.util';

const OTP_REQUEST_COOLDOWN_SECONDS = 60; // minimum gap between two OTP requests for the same phone
const OTP_REQUEST_WINDOW_SECONDS = 600; // 10 minutes
const OTP_REQUEST_MAX_PER_WINDOW = 3;

/** E.164-normalize so "+919999999999" and "919999999999" can't be treated as different
 *  phones to dodge per-phone rate limits — everything is keyed on this normalized form. */
function normalizePhone(raw: string): string {
  const digits = raw.replace(/[^\d]/g, '');
  return `+${digits}`;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger('AuthService');

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly sms: SmsService,
    private readonly redis: RedisService,
  ) {}

  async requestOtp(rawPhone: string) {
    const phone = normalizePhone(rawPhone);
    await this.enforceOtpRequestRateLimit(phone);

    const isDev = (this.config.get<string>('env') ?? 'development') !== 'production';
    const isMockSms = (this.config.get<string>('otp.smsProvider') ?? 'mock') === 'mock';

    const length = this.config.get<number>('otp.length') ?? 6;
    const ttl = this.config.get<number>('otp.ttlSeconds') ?? 300;
    const code = isMockSms
      ? (process.env.DEV_DEFAULT_OTP ?? '123456')
      : randomInt(0, 10 ** length)
          .toString()
          .padStart(length, '0');
    const codeHash = await bcrypt.hash(code, 10);

    await this.prisma.otpRequest.create({
      data: { phone, codeHash, expiresAt: new Date(Date.now() + ttl * 1000) },
    });

    await this.sms.sendOtp(phone, code);

    // Only ever echo the code in local dev, and only when SMS is the mock provider
    // (so a misconfigured "development" staging box with real SMS never leaks it).
    const devEcho = isDev && isMockSms ? { devCode: code } : {};
    return { sent: true, expiresInSeconds: ttl, otpLength: code.length, ...devEcho };
  }

  /** Per-phone cooldown + sliding-window cap, backed by Redis so it holds across instances. */
  private async enforceOtpRequestRateLimit(phone: string) {
    const cooldownKey = `otp:cooldown:${phone}`;
    if (await this.redis.get(cooldownKey)) {
      throw new BadRequestException('Please wait before requesting another code');
    }
    const windowKey = `otp:window:${phone}`;
    const count = ((await this.redis.get<number>(windowKey)) ?? 0) + 1;
    if (count > OTP_REQUEST_MAX_PER_WINDOW) {
      throw new BadRequestException('Too many OTP requests. Please try again later.');
    }
    await this.redis.set(windowKey, count, OTP_REQUEST_WINDOW_SECONDS);
    await this.redis.set(cooldownKey, true, OTP_REQUEST_COOLDOWN_SECONDS);
  }

  private async consumeOtp(phone: string, code: string) {
    const otp = await this.prisma.otpRequest.findFirst({
      where: { phone, consumed: false, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
    });
    if (!otp) throw new BadRequestException('OTP expired or not requested');
    if (otp.attempts >= 5) throw new BadRequestException('Too many attempts');

    // bcrypt.compare is constant-time by construction; no custom comparison needed.
    const ok = await bcrypt.compare(code, otp.codeHash);
    if (!ok) {
      const updated = await this.prisma.otpRequest.update({
        where: { id: otp.id },
        data: { attempts: { increment: 1 } },
      });
      // Burn the OTP once the 5th wrong attempt is made, not just block future checks.
      if (updated.attempts >= 5) {
        await this.prisma.otpRequest.update({ where: { id: otp.id }, data: { consumed: true } });
      }
      throw new BadRequestException('Invalid OTP');
    }

    const consumed = await this.prisma.otpRequest.updateMany({
      where: { id: otp.id, consumed: false, attempts: { lt: 5 }, expiresAt: { gt: new Date() } },
      data: { consumed: true },
    });
    if (!consumed.count) throw new BadRequestException('OTP expired or already used');
  }

  async verifyOtp(rawPhone: string, code: string, androidId?: string) {
    const phone = normalizePhone(rawPhone);
    await this.consumeOtp(phone, code);

    const user = await this.prisma.$transaction(async (tx) => {
      const account = await tx.user.upsert({
        where: { phone },
        update: {},
        create: { phone, referralCode: generateReferralCode() },
      });
      if (account.status !== 'active') throw new UnauthorizedException('Account is unavailable');
      await this.bindAndroidDevice(tx, account.id, androidId);
      return account;
    });

    return this.issueTokens(user.id, user.phone, user.role);
  }

  async linkAndroidDevice(userId: string, androidId: string) {
    await this.prisma.$transaction(async (tx) => {
      const account = await tx.user.findUnique({ where: { id: userId }, select: { status: true } });
      if (account?.status !== 'active') throw new UnauthorizedException('Account is unavailable');
      await this.bindAndroidDevice(tx, userId, androidId);
    });
    return { linked: true };
  }

  private async bindAndroidDevice(tx: Prisma.TransactionClient, userId: string, androidId?: string) {
    if (!androidId) return;
    const deviceHash = this.hash(androidId.toLowerCase().padStart(16, '0'));
    await tx.androidAccountDevice.createMany({
      data: { deviceHash, userId },
      skipDuplicates: true,
    });
    const binding = await tx.androidAccountDevice.findUniqueOrThrow({ where: { deviceHash } });
    if (binding.userId !== userId) {
      throw new ConflictException('This Android device is linked to another account. Sign in with that account.');
    }
  }

  async requestPhoneChange(userId: string, rawPhone: string) {
    const phone = normalizePhone(rawPhone);
    const existing = await this.prisma.user.findUnique({ where: { phone } });
    if (existing) {
      if (existing.id === userId) {
        throw new BadRequestException('This is already your mobile number');
      }
      throw new ConflictException('This mobile number is already linked to another account');
    }
    return this.requestOtp(rawPhone);
  }

  async verifyPhoneChange(userId: string, rawPhone: string, code: string) {
    const phone = normalizePhone(rawPhone);
    await this.consumeOtp(phone, code);
    try {
      await this.prisma.user.update({ where: { id: userId }, data: { phone } });
    } catch (e: unknown) {
      if (typeof e === 'object' && e !== null && 'code' in e && (e as { code?: string }).code === 'P2002') {
        throw new ConflictException('This mobile number is already linked to another account');
      }
      throw e;
    }
    return { phone };
  }

  async loginWithPassword(rawEmail: string, password: string, androidId?: string) {
    const email = rawEmail.trim().toLowerCase();
    const failKey = `login:fail:${email}`;
    const fails = (await this.redis.get<number>(failKey)) ?? 0;
    if (fails >= 5) {
      throw new UnauthorizedException('Too many failed login attempts. Try again in 10 minutes.');
    }

    const user = await this.prisma.user.findUnique({ where: { email } });
    const valid =
      user &&
      !user.deletedAt &&
      user.status === 'active' &&
      user.passwordHash &&
      (await bcrypt.compare(password, user.passwordHash));

    if (!valid) {
      await this.redis.set(failKey, fails + 1, 600);
      throw new UnauthorizedException('Invalid email or password');
    }

    await this.redis.del(failKey);
    if (androidId) {
      await this.prisma.$transaction((tx) => this.bindAndroidDevice(tx, user.id, androidId));
    }
    return this.issueTokens(user.id, user.phone, user.role);
  }

  async refresh(refreshToken: string) {
    const tokenHash = this.hash(refreshToken);
    const stored = await this.prisma.refreshToken.findUnique({ where: { tokenHash } });

    if (stored?.revoked) {
      // This exact refresh token was already used/rotated once before. Seeing it again
      // means either a race (two near-simultaneous refreshes, harmless) or a stolen,
      // replayed token (not harmless) — we can't tell which, so treat it as theft:
      // revoke the whole token family and force the user to re-authenticate.
      this.logger.warn(`Refresh token reuse detected for user ${stored.userId}; revoking all sessions`);
      await this.prisma.refreshToken.updateMany({
        where: { userId: stored.userId, revoked: false },
        data: { revoked: true },
      });
      throw new UnauthorizedException('This session was revoked for security reasons. Please sign in again.');
    }
    if (!stored || stored.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid refresh token');
    }
    try {
      await this.jwt.verifyAsync(refreshToken, {
        secret: this.config.get<string>('jwt.refreshSecret'),
      });
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
    await this.prisma.refreshToken.update({ where: { id: stored.id }, data: { revoked: true } });
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: stored.userId } });
    return this.issueTokens(user.id, user.phone, user.role);
  }

  async logout(userId: string) {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revoked: false },
      data: { revoked: true },
    });
    return { success: true };
  }

  private async issueTokens(userId: string, phone: string, role: string) {
    const payload = { sub: userId, phone, role };
    const accessToken = await this.jwt.signAsync(payload);
    const refreshToken = await this.jwt.signAsync(
      { ...payload, jti: randomBytes(8).toString('hex') },
      {
        secret: this.config.get<string>('jwt.refreshSecret'),
        expiresIn: (this.config.get<string>('jwt.refreshTtl') ??
          '30d') as JwtSignOptions['expiresIn'],
      },
    );

    const days = 30;
    await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash: this.hash(refreshToken),
        expiresAt: new Date(Date.now() + days * 86400 * 1000),
      },
    });

    return { accessToken, refreshToken, user: { id: userId, phone, role } };
  }

  private hash(value: string): string {
    return createHash('sha256').update(value).digest('hex');
  }
}
