import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { randomBytes, randomInt, randomUUID, createHash } from 'crypto';
import { setTimeout as delay } from 'node:timers/promises';
import type { Prisma, User } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { hashPasswordArgon2id, verifyPasswordHash } from '../../common/crypto/password-hash';
import { RedisService } from '../../common/redis/redis.service';
import { SmsService } from './sms/sms.service';
import { isRenflairPhone } from './sms/renflair.provider';
import { generateReferralCode } from '../referral/referral.util';
import { SessionClaims, SessionService } from './session.service';

const OTP_REQUEST_COOLDOWN_SECONDS = 30; // minimum gap between two OTP requests for the same phone
const OTP_REQUEST_WINDOW_SECONDS = 600; // 10 minutes
const OTP_REQUEST_MAX_PER_WINDOW = 8;
const RESERVE_OTP_SEND = `
  if redis.call('GET', KEYS[1]) then return 1 end
  local count = tonumber(redis.call('GET', KEYS[2]) or '0')
  if count >= tonumber(ARGV[1]) then return 2 end
  local sends = redis.call('INCR', KEYS[2])
  if sends == 1 then redis.call('PEXPIRE', KEYS[2], ARGV[2]) end
  redis.call('SET', KEYS[1], '1', 'PX', ARGV[3])
  return 0
`;

/** E.164-normalize so "+919999999999" and "919999999999" can't be treated as different
 *  phones to dodge per-phone rate limits — everything is keyed on this normalized form. */
function normalizePhone(raw: string): string {
  const digits = raw.replace(/[^\d]/g, '');
  return `+${digits}`;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly sms: SmsService,
    private readonly redis: RedisService,
    private readonly sessions: SessionService,
  ) {}

  async requestOtp(rawPhone: string, channel: 'whatsapp' | 'sms' = 'whatsapp') {
    const phone = normalizePhone(rawPhone);
    const isDev = (this.config.get<string>('env') ?? 'development') !== 'production';
    const usesRenflair = this.sms.usesRenflair(channel);
    const isMock =
      !usesRenflair && (this.config.get<string>('otp.smsProvider') ?? 'mock') === 'mock';
    if (isMock && !isDev)
      throw new ServiceUnavailableException('OTP delivery is unavailable for this channel');
    if (usesRenflair && !isRenflairPhone(phone)) {
      throw new BadRequestException('WhatsApp verification requires an Indian (+91) mobile number');
    }
    if (!isMock) {
      await this.enforceOtpRequestRateLimit(phone);
    }

    const length = this.config.get<number>('otp.length') ?? 6;
    const ttl = this.config.get<number>('otp.ttlSeconds') ?? 300;
    const code = randomInt(usesRenflair ? 10 ** (length - 1) : 0, 10 ** length)
      .toString()
      .padStart(length, '0');
    const codeHash = await bcrypt.hash(code, 10);

    const challenge = await this.prisma.otpRequest.create({
      data: { phone, codeHash, consumed: true, expiresAt: new Date(Date.now() + ttl * 1000) },
      select: { id: true },
    });

    await this.sms.sendOtp(phone, code, channel);
    await this.prisma.otpRequest.update({
      where: { id: challenge.id },
      data: { consumed: false, expiresAt: new Date(Date.now() + ttl * 1000) },
    });

    return { sent: true, channel, expiresInSeconds: ttl, otpLength: code.length };
  }

  private async enforceOtpRequestRateLimit(phone: string) {
    if (this.redis.client.status !== 'ready') {
      throw new ServiceUnavailableException('OTP sending is temporarily unavailable');
    }
    const timeout = new AbortController();
    let result: unknown;
    try {
      result = await Promise.race([
        this.redis.client.eval(
          RESERVE_OTP_SEND,
          2,
          `otp:cooldown:${phone}`,
          `otp:window:${phone}`,
          OTP_REQUEST_MAX_PER_WINDOW,
          OTP_REQUEST_WINDOW_SECONDS * 1000,
          OTP_REQUEST_COOLDOWN_SECONDS * 1000,
        ),
        delay(2000, null, { signal: timeout.signal }),
      ]);
    } catch {
      throw new ServiceUnavailableException('OTP sending is temporarily unavailable');
    } finally {
      timeout.abort();
    }
    if (result === 1) throw new BadRequestException('Please wait before requesting another code');
    if (result === 2)
      throw new BadRequestException('Too many OTP requests. Please try again later.');
    if (result !== 0)
      throw new ServiceUnavailableException('OTP sending is temporarily unavailable');
  }

  private async validateOtp(where: Prisma.OtpRequestWhereInput, code: string) {
    const otp = await this.prisma.otpRequest.findFirst({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    if (!otp || otp.consumed || otp.expiresAt <= new Date()) {
      throw new BadRequestException('OTP expired or not requested');
    }
    if (otp.attempts >= 5) throw new BadRequestException('Too many attempts');

    // bcrypt.compare is constant-time by construction; no custom comparison needed.
    const ok = await bcrypt.compare(code, otp.codeHash);
    if (!ok) {
      await this.prisma.otpRequest.updateMany({
        where: { id: otp.id, consumed: false, attempts: { lt: 5 }, expiresAt: { gt: new Date() } },
        data: { attempts: { increment: 1 } },
      });
      throw new BadRequestException('Invalid OTP');
    }
    return otp;
  }

  private async markOtpConsumed(tx: Prisma.TransactionClient, otpId: string) {
    const consumed = await tx.otpRequest.updateMany({
      where: { id: otpId, consumed: false, attempts: { lt: 5 }, expiresAt: { gt: new Date() } },
      data: { consumed: true },
    });
    if (!consumed.count) throw new BadRequestException('OTP expired or already used');
  }

  private async consumeOtp(where: Prisma.OtpRequestWhereInput, code: string) {
    const otp = await this.validateOtp(where, code);
    await this.markOtpConsumed(this.prisma, otp.id);
    return otp;
  }

  async verifyOtp(
    rawPhone: string,
    code: string,
    androidId?: string,
    profile?: { name?: string; email?: string; gender?: string; password?: string },
  ) {
    const phone = normalizePhone(rawPhone);
    const otp = await this.validateOtp({ phone, staffUserId: null }, code);

    const cleanName = profile?.name?.trim() || undefined;
    const cleanEmail = profile?.email?.trim().toLowerCase() || undefined;
    const cleanGender = profile?.gender?.trim().toLowerCase() || undefined;
    const passwordHash =
      profile?.password && profile.password.length >= 6
        ? await hashPasswordArgon2id(profile.password)
        : undefined;

    return this.prisma.$transaction(async (tx) => {
      if (cleanEmail) {
        const emailOwner = await tx.user.findUnique({
          where: { email: cleanEmail },
          select: { id: true, phone: true },
        });
        if (emailOwner && emailOwner.phone !== phone) {
          throw new ConflictException(
            'This Gmail address is already registered with another account.',
          );
        }
      }

      await this.markOtpConsumed(tx, otp.id);

      const updateData: Prisma.UserUpdateInput = {};
      if (cleanName) updateData.name = cleanName;
      if (cleanEmail) updateData.email = cleanEmail;
      if (cleanGender) updateData.gender = cleanGender;
      if (passwordHash) updateData.passwordHash = passwordHash;

      const account = await tx.user.upsert({
        where: { phone },
        update: updateData,
        create: {
          phone,
          name: cleanName,
          email: cleanEmail,
          gender: cleanGender,
          passwordHash,
          referralCode: generateReferralCode(),
        },
      });
      if (account.status !== 'active' || account.deletedAt)
        throw new UnauthorizedException('Account is unavailable');
      if (account.role !== 'user')
        throw new UnauthorizedException(
          'Staff must sign in with their password and verification code',
        );
      await this.bindAndroidDevice(tx, account.id, androidId);
      return this.startSession(tx, account, new Date());
    });
  }

  async linkAndroidDevice(userId: string, androidId: string) {
    await this.prisma.$transaction(async (tx) => {
      const account = await tx.user.findUnique({ where: { id: userId }, select: { status: true } });
      if (account?.status !== 'active') throw new UnauthorizedException('Account is unavailable');
      await this.bindAndroidDevice(tx, userId, androidId);
    });
    return { linked: true };
  }

  private async bindAndroidDevice(
    tx: Prisma.TransactionClient,
    userId: string,
    androidId?: string,
  ) {
    if (!androidId) return;
    const deviceHash = this.hash(androidId.toLowerCase().padStart(16, '0'));
    await tx.androidAccountDevice.createMany({
      data: { deviceHash, userId },
      skipDuplicates: true,
    });
    const binding = await tx.androidAccountDevice.findUniqueOrThrow({ where: { deviceHash } });
    if (binding.userId !== userId) {
      throw new ConflictException(
        'This Android device is linked to another account. Sign in with that account.',
      );
    }
  }

  async requestPhoneChange(_userId: string, _rawPhone: string) {
    throw new ForbiddenException(
      'Only one account is allowed per phone number. Please contact Customer Support for any account update requests.',
    );
  }

  async verifyPhoneChange(_userId: string, _rawPhone: string, _code: string) {
    throw new ForbiddenException(
      'Only one account is allowed per phone number. Please contact Customer Support for any account update requests.',
    );
  }

  async loginWithPassword(
    rawEmail: string,
    password: string,
    androidId?: string,
    staffOnly = false,
  ) {
    const email = rawEmail.trim().toLowerCase();
    const failKey = `login:fail:${email}`;
    const fails = (await this.redis.get<number>(failKey)) ?? 0;
    if (fails >= 5) {
      throw new UnauthorizedException('Too many failed login attempts. Try again in 10 minutes.');
    }

    const user = await this.prisma.user.findUnique({ where: { email } });
    const pwCheck =
      user && !user.deletedAt && user.status === 'active'
        ? await verifyPasswordHash(password, user.passwordHash)
        : { valid: false, needsUpgrade: false };

    if (!user || !pwCheck.valid) {
      await this.redis.set(failKey, fails + 1, 600);
      throw new UnauthorizedException('Invalid email or password');
    }

    await this.redis.del(failKey);
    if (staffOnly && user.role === 'user') {
      throw new ForbiddenException('This account has no admin access');
    }

    const upgradedHash = pwCheck.needsUpgrade ? await hashPasswordArgon2id(password) : null;

    return this.prisma.$transaction(async (tx) => {
      await this.sessions.lockUser(tx, user.id);
      const account = await tx.user.findUnique({ where: { id: user.id } });
      if (
        !account ||
        account.passwordHash !== user.passwordHash ||
        account.email !== email ||
        account.deletedAt ||
        account.status !== 'active' ||
        (staffOnly && account.role === 'user')
      ) {
        throw new UnauthorizedException('Account is unavailable');
      }
      if (upgradedHash) {
        await tx.user.update({
          where: { id: account.id },
          data: { passwordHash: upgradedHash },
        });
      }
      await this.bindAndroidDevice(tx, account.id, androidId);
      return this.startSession(tx, account, account.role !== 'user' ? new Date() : undefined);
    });
  }

  async verifyStaffOtp(challengeId: string, code: string, androidId?: string) {
    const challenge = await this.consumeOtp({ id: challengeId, staffUserId: { not: null } }, code);
    const userId = challenge.staffUserId!;
    return this.prisma.$transaction(async (tx) => {
      await this.sessions.lockUser(tx, userId);
      const [account, latest] = await Promise.all([
        tx.user.findUnique({ where: { id: userId } }),
        tx.otpRequest.findUnique({ where: { id: challengeId } }),
      ]);
      if (
        !account ||
        !latest ||
        latest.expiresAt <= new Date() ||
        account.status !== 'active' ||
        account.deletedAt ||
        account.role === 'user' ||
        challenge.phone !== normalizePhone(account.phone)
      ) {
        throw new UnauthorizedException('Staff sign-in expired. Start again');
      }
      await tx.otpRequest.delete({ where: { id: challengeId } });
      await this.bindAndroidDevice(tx, account.id, androidId);
      return this.startSession(tx, account, new Date());
    });
  }

  private async verifyRefresh(token: string) {
    try {
      const claims = await this.jwt.verifyAsync<SessionClaims>(token, {
        secret: this.config.get<string>('jwt.refreshSecret'),
        algorithms: ['HS256'],
      });
      if (claims.kind !== 'refresh' || !claims.sessionId || !claims.sub)
        throw new UnauthorizedException();
      return claims;
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  private activeRefresh(token: string, claims: SessionClaims) {
    return {
      tokenHash: this.hash(token),
      userId: claims.sub,
      sessionId: claims.sessionId,
      revoked: false,
      expiresAt: { gt: new Date() },
    };
  }

  async refresh(refreshToken: string) {
    const claims = await this.verifyRefresh(refreshToken);
    let replayDetected = false;
    const rotated = await this.prisma.$transaction(async (tx) => {
      await this.sessions.lockUser(tx, claims.sub);
      const session = await this.sessions.validate(claims, 'refresh', tx);
      const retired = await tx.refreshToken.updateMany({
        where: this.activeRefresh(refreshToken, claims),
        data: { revoked: true },
      });
      if (retired.count !== 1) {
        // Reuse detection (#16): if an already-rotated/revoked refresh token is replayed,
        // revoke the entire user session family immediately to neutralize token theft.
        const previouslyUsed = await tx.refreshToken.findFirst({
          where: {
            tokenHash: this.hash(refreshToken),
            userId: claims.sub,
            revoked: true,
          },
          select: { id: true },
        });
        if (previouslyUsed) {
          await this.sessions.revokeAll(tx, claims.sub);
          replayDetected = true;
          return null;
        }
        throw new UnauthorizedException('Invalid refresh token');
      }
      return this.issueTokens(tx, session.user, session.id, session.expiresAt);
    });
    if (replayDetected || !rotated) {
      this.sessions.notifyRevoked(claims.sub);
      throw new UnauthorizedException('Refresh token reuse detected. Please sign in again.');
    }
    return rotated;
  }

  /**
   * Issues a cryptographically random one-time password reset token (#18).
   * Stored only as a SHA-256 hash in Redis with a strict 15-minute TTL.
   */
  async requestPasswordReset(email: string) {
    const normalized = email.trim().toLowerCase();
    const user = await this.prisma.user.findFirst({
      where: { email: normalized, status: 'active', deletedAt: null },
      select: { id: true },
    });
    // Return uniform response to prevent account enumeration
    if (!user) {
      await delay(120);
      return { sent: true };
    }
    const rawToken = randomBytes(32).toString('hex');
    const tokenHash = this.hash(rawToken);
    await this.redis.client.set(`auth:pwreset:${tokenHash}`, user.id, 'EX', 900);
    return { sent: true, expiresInSeconds: 900 };
  }

  /**
   * Atomically consumes a one-time password reset link token (#18) via Lua GET+DEL
   * so the link works strictly ONCE even under concurrent replay attempts, then
   * updates the password hash and revokes all prior sessions.
   */
  async confirmPasswordReset(rawToken: string, newPassword: string) {
    const tokenHash = this.hash(rawToken.trim());
    const key = `auth:pwreset:${tokenHash}`;
    const userId = (await this.redis.client.eval(
      "local v = redis.call('GET', KEYS[1]); if v then redis.call('DEL', KEYS[1]) end; return v",
      1,
      key,
    )) as string | null;
    if (!userId) {
      throw new BadRequestException(
        'This reset link is invalid, expired, or has already been used',
      );
    }
    const passwordHash = await hashPasswordArgon2id(newPassword);
    await this.prisma.$transaction(async (tx) => {
      await this.sessions.lockUser(tx, userId);
      await tx.user.update({
        where: { id: userId },
        data: { passwordHash },
      });
      await this.sessions.revokeAll(tx, userId);
    });
    this.sessions.notifyRevoked(userId);
    return { reset: true };
  }

  async logout(userId: string, sessionId: string) {
    await this.prisma.$transaction(async (tx) => {
      await this.sessions.lockUser(tx, userId);
      const activeSession = await tx.authSession.findFirst({
        where: { id: sessionId, userId, revokedAt: null, expiresAt: { gt: new Date() } },
      });
      if (!activeSession) throw new UnauthorizedException('Session is unavailable');
      await this.sessions.revokeAll(tx, userId);
    });
    this.sessions.notifyRevoked(userId);
    return { success: true };
  }

  async logoutWithRefresh(refreshToken: string) {
    const claims = await this.verifyRefresh(refreshToken);
    await this.prisma.$transaction(async (tx) => {
      await this.sessions.lockUser(tx, claims.sub);
      await this.sessions.validate(claims, 'refresh', tx);
      if (
        !(await tx.refreshToken.findFirst({
          where: this.activeRefresh(refreshToken, claims),
          select: { id: true },
        }))
      ) {
        throw new UnauthorizedException('Invalid refresh token');
      }
      await this.sessions.revokeAll(tx, claims.sub);
    });
    this.sessions.notifyRevoked(claims.sub);
    return { success: true };
  }

  private async startSession(tx: Prisma.TransactionClient, user: User, otpVerifiedAt?: Date) {
    const sessionId = randomUUID();
    const ttl =
      user.role === 'user'
        ? ((this.config.get<string>('jwt.refreshTtl') ?? '30d') as JwtSignOptions['expiresIn'])
        : '8h';
    const refreshToken = await this.jwt.signAsync(
      {
        sub: user.id,
        role: user.role,
        sessionId,
        kind: 'refresh',
        jti: randomUUID(),
      },
      { secret: this.config.get<string>('jwt.refreshSecret'), expiresIn: ttl },
    );
    const expiresAt = new Date(this.jwt.decode<SessionClaims>(refreshToken).exp * 1000);
    await tx.authSession.create({
      data: { id: sessionId, userId: user.id, expiresAt, otpVerifiedAt },
    });
    return this.issueTokens(tx, user, sessionId, expiresAt, refreshToken);
  }

  private async issueTokens(
    tx: Prisma.TransactionClient,
    user: Pick<User, 'id' | 'phone' | 'role'>,
    sessionId: string,
    expiresAt: Date,
    initialRefresh?: string,
  ) {
    const payload = { sub: user.id, role: user.role, sessionId };
    const accessToken = await this.jwt.signAsync(
      { ...payload, kind: 'access' },
      {
        expiresIn: (this.config.get<string>('jwt.accessTtl') ??
          '900s') as JwtSignOptions['expiresIn'],
      },
    );
    const refreshToken =
      initialRefresh ??
      (await this.jwt.signAsync(
        {
          ...payload,
          kind: 'refresh',
          jti: randomUUID(),
          exp: Math.floor(expiresAt.getTime() / 1000),
        },
        { secret: this.config.get<string>('jwt.refreshSecret') },
      ));
    await tx.refreshToken.create({
      data: { userId: user.id, sessionId, tokenHash: this.hash(refreshToken), expiresAt },
    });
    return {
      accessToken,
      refreshToken,
      sessionExpiresAt: expiresAt,
      user: { id: user.id, phone: user.phone, role: user.role },
    };
  }

  private hash(value: string): string {
    return createHash('sha256').update(value).digest('hex');
  }
}
