import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { RedisService } from '../../../common/redis/redis.service';

interface JwtPayload {
  sub: string;
  phone: string;
  role: string;
}

const STATUS_CACHE_TTL_SECONDS = 30;

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {
    const secret = config.get<string>('jwt.accessSecret');
    if (!secret) throw new Error('JWT_ACCESS_SECRET is not configured');
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secret,
    });
  }

  /**
   * A still-valid (non-expired) access token is not enough: a suspended or
   * deleted account must be rejected immediately, not just once its token
   * expires. We check a short-TTL Redis cache first so this doesn't add a
   * DB round-trip to every authenticated request.
   */
  async validate(payload: JwtPayload) {
    const cacheKey = `user:status:${payload.sub}`;
    let status = await this.redis.get<string>(cacheKey);
    if (!status) {
      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        select: { status: true, deletedAt: true },
      });
      if (!user) throw new UnauthorizedException('Account no longer exists');
      status = user.deletedAt ? 'deleted' : user.status;
      await this.redis.set(cacheKey, status, STATUS_CACHE_TTL_SECONDS);
    }
    if (status !== 'active') {
      throw new UnauthorizedException('This account is suspended or has been deleted');
    }
    return { id: payload.sub, phone: payload.phone, role: payload.role };
  }
}
