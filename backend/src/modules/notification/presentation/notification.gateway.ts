import type { Notification } from '../domain/notification.entity';
import {
  WebSocketGateway,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketServer,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Injectable, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { NotificationService } from '../application/notification.service';

const DEV_ORIGINS = [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:3002',
  'http://localhost:3020',
  'http://localhost:3021',
  'http://localhost:3022',
];

/** Same rule as main.ts: CORS_ORIGINS if set; otherwise local frontends in development, none in production. */
function isOriginAllowed(origin: string | undefined): boolean {
  if (!origin) return true; // non-browser clients
  const configured = (process.env.CORS_ORIGINS ?? '').split(',').map((o) => o.trim()).filter(Boolean);
  const allowed = configured.length > 0 ? configured : process.env.NODE_ENV === 'production' ? [] : DEV_ORIGINS;
  return allowed.includes(origin);
}

@Injectable()
@WebSocketGateway({
  namespace: 'notifications',
  cors: {
    // Misma lista que la API HTTP (CORS_ORIGINS). Se evalúa en cada conexión para que el .env ya esté cargado.
    origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
      callback(null, isOriginAllowed(origin));
    },
    credentials: true,
  },
  transports: ['websocket', 'polling'],
})
export class NotificationGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger('NotificationGateway');
  private userSockets: Map<string, Socket[]> = new Map();

  constructor(
    private readonly jwtService: JwtService,
    private readonly notificationService: NotificationService,
  ) {}

  async handleConnection(@ConnectedSocket() client: Socket) {
    try {
      const token = client.handshake.auth.token;
      
      if (!token) {
        this.logger.warn(`[WebSocket] Connection attempt without token from ${client.id}`);
        client.disconnect();
        return;
      }

      const decoded = this.jwtService.verify(token) as { id?: string; sub: string; role?: string };
      const userId = decoded.id || decoded.sub;

      if (!userId) {
        this.logger.warn(`[WebSocket] Connection auth failed: missing user id in token for ${client.id}`);
        client.disconnect();
        return;
      }

      if (!this.userSockets.has(userId)) {
        this.userSockets.set(userId, []);
      }
      const userSockets = this.userSockets.get(userId);
      if (userSockets) {
        userSockets.push(client);
      }

      client.join(`user:${userId}`);
      this.logger.log(`[WebSocket] User ${userId} connected via ${client.id}`);

      await this.broadcastNotificationCount(userId);
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      this.logger.error(`[WebSocket] Connection auth failed: ${errorMsg}`);
      client.disconnect();
    }
  }

  handleDisconnect(@ConnectedSocket() client: Socket) {
    for (const [userId, sockets] of this.userSockets.entries()) {
      const index = sockets.indexOf(client);
      if (index !== -1) {
        sockets.splice(index, 1);
        this.logger.log(`[WebSocket] User ${userId} disconnected`);
        if (sockets.length === 0) {
          this.userSockets.delete(userId);
        }
        break;
      }
    }
  }

  async sendNotificationToUser(userId: string, notification: Notification) {
    const room = `user:${userId}`;
    this.server.to(room).emit('notification:new', {
      notification: {
        id: notification.id,
        type: notification.type,
        title: notification.title,
        message: notification.message,
        action: notification.action,
        priority: notification.priority,
        isRead: notification.isRead ?? false,
        readAt: notification.readAt ?? null,
        channels: notification.channels ?? { web: true, mobile: false, email: false },
        createdAt: notification.createdAt,
        updatedAt: notification.updatedAt,
        metadata: notification.metadata ?? {},
      },
    });
  }

  async broadcastNotificationCount(userId: string) {
    const count = await this.notificationService.unreadCount(userId);
    const room = `user:${userId}`;
    this.server.to(room).emit('notifications:unread-count', { unreadCount: count });
  }

  @SubscribeMessage('notifications:list')
  async onGetNotifications(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { page?: number; limit?: number },
  ) {
    try {
      const token = client.handshake.auth.token;
      const decoded = this.jwtService.verify(token) as { id?: string; sub: string; role?: string };
      const userId = decoded.id || decoded.sub;

      const result = await this.notificationService.listNotifications(
        userId,
        data.page || 1,
        data.limit || 10,
      );

      client.emit('notifications:list-response', result);
    } catch {
      client.emit('error', { message: 'Failed to fetch notifications' });
    }
  }

  @SubscribeMessage('notifications:mark-read')
  async onMarkAsRead(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { notificationId: string },
  ) {
    try {
      const token = client.handshake.auth.token;
      const decoded = this.jwtService.verify(token) as { id?: string; sub: string; role?: string };
      const userId = decoded.id || decoded.sub;

      await this.notificationService.markAsRead(data.notificationId);
      await this.broadcastNotificationCount(userId);

      client.emit('notification:marked-read', {
        notificationId: data.notificationId,
      });
    } catch {
      client.emit('error', { message: 'Failed to mark notification as read' });
    }
  }

  @SubscribeMessage('notifications:mark-all-read')
  async onMarkAllAsRead(@ConnectedSocket() client: Socket) {
    try {
      const token = client.handshake.auth.token;
      const decoded = this.jwtService.verify(token) as { id?: string; sub: string; role?: string };
      const userId = decoded.id || decoded.sub;

      await this.notificationService.markAllAsRead(userId);
      await this.broadcastNotificationCount(userId);

      client.emit('notifications:all-marked-read');
    } catch {
      client.emit('error', { message: 'Failed to mark all as read' });
    }
  }
}
