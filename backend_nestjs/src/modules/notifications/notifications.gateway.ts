import { Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { SessionClaims, SessionService } from '../auth/session.service';

/**
 * Real-time notifications. The namespace CORS allowlist mirrors main.ts's HTTP CORS
 * (CORS_ORIGINS) — it must never be '*' alongside cookie/credentialed clients.
 * Connection identity comes ONLY from a verified access-token JWT, never from a
 * client-supplied `userId` (that was spoofable: any socket could join any user's room).
 */
const wsCorsOrigins = (process.env.CORS_ORIGINS ?? '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);
if (wsCorsOrigins.length === 0 && (process.env.NODE_ENV ?? 'development') !== 'production') {
  wsCorsOrigins.push('http://localhost:3100');
}

@WebSocketGateway({
  namespace: '/realtime',
  cors: {
    origin: wsCorsOrigins,
    credentials: true,
  },
})
export class NotificationsGateway
  implements OnGatewayConnection, OnGatewayDisconnect, OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger('NotificationsGateway');
  private readonly clients = new Map<string, { client: Socket; claims: SessionClaims }>();
  private unsubscribe?: () => void;
  private timer?: ReturnType<typeof setTimeout>;
  private running = false;

  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly sessions: SessionService,
  ) {}

  onModuleInit() {
    this.unsubscribe = this.sessions.onRevoked((userId) => {
      for (const { client, claims } of this.clients.values()) {
        if (claims.sub === userId) client.disconnect(true);
      }
    });
    this.running = true;
    this.scheduleRevalidation();
  }

  onModuleDestroy() {
    this.running = false;
    clearTimeout(this.timer);
    this.unsubscribe?.();
  }

  private scheduleRevalidation() {
    this.timer = setTimeout(async () => {
      const connected = [...this.clients.values()];
      try {
        if (connected.length > 0) {
          const ids = [...new Set(connected.map(({ claims }) => claims.sessionId))];
          const live = await this.sessions.activeSocketSessions(ids);
          const roles = new Map(live.map(({ id, user }) => [id, user.role]));
          for (const { client, claims } of connected) {
            if (roles.get(claims.sessionId) !== claims.role) client.disconnect(true);
          }
        }
      } catch {
        this.logger.warn('Could not verify realtime sessions');
        for (const { client } of connected) client.disconnect(true);
      } finally {
        if (this.running) this.scheduleRevalidation();
      }
    }, 5000);
    this.timer.unref();
  }

  async handleConnection(client: Socket) {
    const token =
      (client.handshake.auth?.token as string | undefined) ??
      client.handshake.headers.authorization?.replace(/^Bearer\s+/i, '');

    if (!token) {
      this.logger.warn(`Socket ${client.id} connected with no token; disconnecting`);
      client.disconnect(true);
      return;
    }
    try {
      const claims = await this.jwt.verifyAsync<SessionClaims>(token, {
        secret: this.config.get<string>('jwt.accessSecret'),
        algorithms: ['HS256'],
      });
      if (claims.kind !== 'access' || !claims.sessionId || !Number.isFinite(claims.exp)) {
        client.disconnect(true);
        return;
      }
      if (!client.connected) return;
      this.clients.set(client.id, { client, claims });
      const session = await this.sessions.validate(claims, 'access');
      if (!client.connected) return;
      const expiresAt = Math.min(claims.exp * 1000, session.expiresAt.getTime());
      const remaining = expiresAt - Date.now();
      if (remaining <= 0) {
        client.disconnect(true);
        return;
      }
      const expiry = setTimeout(() => client.disconnect(true), Math.min(remaining, 2_147_483_647));
      expiry.unref();
      client.once('disconnect', () => clearTimeout(expiry));
      await client.join([`user:${claims.sub}`, 'authenticated']);
    } catch {
      this.logger.warn(`Socket ${client.id} presented an invalid/expired token; disconnecting`);
      client.disconnect(true);
    }
  }

  handleDisconnect(client: Socket) {
    this.clients.delete(client.id);
  }

  emitToUser(userId: string | null, payload: unknown) {
    if (userId) this.server.to(`user:${userId}`).emit('notification', payload);
    else this.broadcast(payload);
  }

  broadcast(payload: unknown) {
    this.server.to('authenticated').emit('notification', payload);
  }
}
