import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

interface JwtPayload {
  sub: string;
  phone: string;
  role: string;
}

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
export class NotificationsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger('NotificationsGateway');

  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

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
      const payload = await this.jwt.verifyAsync<JwtPayload>(token, {
        secret: this.config.get<string>('jwt.accessSecret'),
      });
      client.data.userId = payload.sub;
      client.join(`user:${payload.sub}`);
    } catch {
      this.logger.warn(`Socket ${client.id} presented an invalid/expired token; disconnecting`);
      client.disconnect(true);
    }
  }

  handleDisconnect(client: Socket) {
    const userId = client.data?.userId as string | undefined;
    if (userId) client.leave(`user:${userId}`);
  }

  emitToUser(userId: string | null, payload: unknown) {
    if (userId) this.server.to(`user:${userId}`).emit('notification', payload);
    else this.broadcast(payload);
  }

  broadcast(payload: unknown) {
    this.server.emit('notification', payload);
  }
}
