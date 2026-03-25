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
import { Injectable, UseGuards, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { NotificationService } from '../application/notification.service';

@Injectable()
@WebSocketGateway({
  namespace: 'notifications',
  cors: {
    origin: ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:3002', 'http://localhost:3021'],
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

  handleConnection(@ConnectedSocket() client: Socket) {
    try {
      const token = client.handshake.auth.token;
      
      if (!token) {
        this.logger.warn(`[WebSocket] Connection attempt without token from ${client.id}`);
        client.disconnect();
        return;
      }

      const decoded = this.jwtService.verify(token);
      const userId = decoded.id;

      if (!this.userSockets.has(userId)) {
        this.userSockets.set(userId, []);
      }
      const userSockets = this.userSockets.get(userId);
      if (userSockets) {
        userSockets.push(client);
      }

      client.join(`user:${userId}`);
      this.logger.log(`[WebSocket] User ${userId} connected via ${client.id}`);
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

  async sendNotificationToUser(userId: string, notification: any) {
    const room = `user:${userId}`;
    this.server.to(room).emit('notification:new', {
      notification: {
        id: notification.id,
        type: notification.type,
        title: notification.title,
        message: notification.message,
        priority: notification.priority,
        createdAt: notification.createdAt,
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
      const decoded = this.jwtService.verify(token);
      const userId = decoded.id;

      const result = await this.notificationService.listNotifications(
        userId,
        data.page || 1,
        data.limit || 10,
      );

      client.emit('notifications:list-response', result);
    } catch (error) {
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
      const decoded = this.jwtService.verify(token);
      const userId = decoded.id;

      await this.notificationService.markAsRead(data.notificationId);
      await this.broadcastNotificationCount(userId);

      client.emit('notification:marked-read', {
        notificationId: data.notificationId,
      });
    } catch (error) {
      client.emit('error', { message: 'Failed to mark notification as read' });
    }
  }

  @SubscribeMessage('notifications:mark-all-read')
  async onMarkAllAsRead(@ConnectedSocket() client: Socket) {
    try {
      const token = client.handshake.auth.token;
      const decoded = this.jwtService.verify(token);
      const userId = decoded.id;

      await this.notificationService.markAllAsRead(userId);
      await this.broadcastNotificationCount(userId);

      client.emit('notifications:all-marked-read');
    } catch (error) {
      client.emit('error', { message: 'Failed to mark all as read' });
    }
  }
}
