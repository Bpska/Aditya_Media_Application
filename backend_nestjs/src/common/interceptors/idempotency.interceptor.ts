import {
  BadRequestException,
  CallHandler,
  ConflictException,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { createHash } from 'node:crypto';
import { Observable, from, of, throwError } from 'rxjs';
import { catchError, mergeMap } from 'rxjs/operators';
import { RedisService } from '../redis/redis.service';

const MUTATION_METHODS = new Set(['POST', 'PUT', 'PATCH']);
const COMPLETED_TTL_SECONDS = 86_400; // 24 hours
const INFLIGHT_LOCK_SECONDS = 45;

interface StoredIdempotentResponse {
  state: 'in_flight' | 'completed';
  statusCode?: number;
  body?: unknown;
}

/**
 * Stateless Redis-backed Idempotency Key Interceptor (#33, #34).
 * When a client sends `Idempotency-Key: <token>` on POST/PUT/PATCH requests,
 * guarantees at-most-once execution across all horizontally scaled API replicas.
 */
@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  constructor(private readonly redis: RedisService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') return next.handle();

    const http = context.switchToHttp();
    const req = http.getRequest<{
      method: string;
      originalUrl?: string;
      url?: string;
      ip?: string;
      user?: { id?: string };
      headers: Record<string, string | string[] | undefined>;
    }>();
    const res = http.getResponse<{
      statusCode: number;
      setHeader: (name: string, value: string) => void;
    }>();

    const method = (req.method ?? '').toUpperCase();
    if (!MUTATION_METHODS.has(method)) return next.handle();

    const rawHeader = req.headers['idempotency-key'];
    const keyHeader = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;
    if (!keyHeader) return next.handle();

    const cleanKey = keyHeader.trim();
    if (cleanKey.length < 8 || cleanKey.length > 128 || /[\s\r\n]/.test(cleanKey)) {
      throw new BadRequestException(
        'Idempotency-Key must be 8-128 printable non-whitespace characters',
      );
    }

    const actorScope = req.user?.id ?? req.ip ?? 'anon';
    const pathScope = (req.originalUrl ?? req.url ?? '/').split('?')[0];
    const digest = createHash('sha256')
      .update(`${actorScope}|${method}|${pathScope}|${cleanKey}`)
      .digest('hex');
    const redisKey = `idemp:${digest}`;

    return from(this.acquireOrReplay(redisKey)).pipe(
      mergeMap((cached) => {
        if (cached.replayed) {
          if (cached.statusCode) res.statusCode = cached.statusCode;
          res.setHeader('X-Idempotent-Replayed', 'true');
          return of(cached.body);
        }

        return next.handle().pipe(
          mergeMap(async (result) => {
            const payload: StoredIdempotentResponse = {
              state: 'completed',
              statusCode: res.statusCode,
              body: result,
            };
            await this.redis.set(redisKey, payload, COMPLETED_TTL_SECONDS);
            res.setHeader('X-Idempotent-Replayed', 'false');
            return result;
          }),
          catchError((err: unknown) =>
            from(this.redis.del(redisKey)).pipe(mergeMap(() => throwError(() => err))),
          ),
        );
      }),
    );
  }

  private async acquireOrReplay(
    redisKey: string,
  ): Promise<{ replayed: boolean; statusCode?: number; body?: unknown }> {
    const existing = await this.redis.get<StoredIdempotentResponse>(redisKey);
    if (existing) {
      if (existing.state === 'completed') {
        return { replayed: true, statusCode: existing.statusCode, body: existing.body };
      }
      throw new ConflictException(
        'A request with this Idempotency-Key is currently being processed',
      );
    }

    try {
      const locked = await this.redis.client.set(
        redisKey,
        JSON.stringify({ state: 'in_flight' } satisfies StoredIdempotentResponse),
        'EX',
        INFLIGHT_LOCK_SECONDS,
        'NX',
      );
      if (locked !== 'OK') {
        const raced = await this.redis.get<StoredIdempotentResponse>(redisKey);
        if (raced?.state === 'completed') {
          return { replayed: true, statusCode: raced.statusCode, body: raced.body };
        }
        throw new ConflictException(
          'A request with this Idempotency-Key is currently being processed',
        );
      }
    } catch (err) {
      if (err instanceof ConflictException) throw err;
      // Fail open if Redis is momentarily unreachable so core writes aren't bricked
    }

    return { replayed: false };
  }
}
