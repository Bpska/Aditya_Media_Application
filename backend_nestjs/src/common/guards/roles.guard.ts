import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '@prisma/client';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';

/** Maps `/api/v1/admin/<segment>` routes to granular staff RBAC permission keys (#14). */
const ADMIN_SEGMENT_TO_PERMISSION: Record<string, string> = {
  stats: 'overview',
  articles: 'articles',
  categories: 'articles',
  polls: 'moderation',
  comments: 'moderation',
  'quiz-categories': 'quizzes',
  quizzes: 'quizzes',
  astrology: 'astrology',
  panchang: 'astrology',
  villages: 'villages',
  corrections: 'villages',
  events: 'events',
  greetings: 'greetings',
  shorts: 'shorts',
  troupes: 'shorts',
  opportunities: 'opportunities',
  users: 'users',
  staff: 'staff',
  insurance: 'insurance',
  finance: 'finance',
  legal: 'legal',
  rewards: 'rewards',
  redemptions: 'rewards',
  broadcast: 'notifications',
  'staff-notices': 'notifications',
  settings: 'settings',
};

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const required = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required || required.length === 0) return true;

    const req = context.switchToHttp().getRequest<{
      user?: { id: string; role: UserRole };
      originalUrl?: string;
      url?: string;
    }>();
    const { user } = req;
    if (!user || !required.includes(user.role)) {
      throw new ForbiddenException('Insufficient role');
    }

    // Superadmins bypass per-feature restrictions; custom staff permission matrix
    // is enforced server-side (#14) for editors and admins when configured.
    if (user.role !== 'superadmin') {
      const path = (req.originalUrl ?? req.url ?? '').split('?')[0];
      const adminMatch = path.match(/\/admin\/([a-z0-9-]+)/i);
      const segment = adminMatch?.[1]?.toLowerCase();
      if (segment && segment !== 'my-permissions') {
        const requiredArea = ADMIN_SEGMENT_TO_PERMISSION[segment];
        if (requiredArea) {
          const permMap = await this.loadStaffPermissions();
          const granted = permMap[user.id];
          // If admin configured an explicit permission list for this staff user, enforce it
          if (Array.isArray(granted)) {
            const allowedSet = new Set(granted);
            const settingsAlsoAllowedByWebsiteOrStreaks =
              requiredArea === 'settings' &&
              (allowedSet.has('website') || allowedSet.has('streaks') || allowedSet.has('health'));
            if (!allowedSet.has(requiredArea) && !settingsAlsoAllowedByWebsiteOrStreaks) {
              throw new ForbiddenException(`Missing "${requiredArea}" staff permission`);
            }
          }
        }
      }
    }

    return true;
  }

  private async loadStaffPermissions(): Promise<Record<string, string[]>> {
    return this.redis.getOrSet('rbac:staff-permissions', 60, async () => {
      const row = await this.prisma.read.appSetting.findUnique({
        where: { key: 'staff.permissions' },
        select: { value: true },
      });
      if (!row?.value || typeof row.value !== 'object' || Array.isArray(row.value)) {
        return {};
      }
      const out: Record<string, string[]> = {};
      for (const [uid, list] of Object.entries(row.value as Record<string, unknown>)) {
        if (Array.isArray(list)) {
          out[uid] = list.filter((x): x is string => typeof x === 'string');
        }
      }
      return out;
    });
  }
}
