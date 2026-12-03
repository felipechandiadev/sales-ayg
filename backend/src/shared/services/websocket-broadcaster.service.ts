import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class WebSocketBroadcasterService {
  constructor(private readonly eventEmitter: EventEmitter2) {}

  broadcastNotification(userId: string, notification: unknown) {
    // This event is listened to by the WebSocket gateway
    // Gateway will broadcast via Socket.io to connected clients
    this.eventEmitter.emitAsync('ws:notification', {
      userId,
      notification,
    });
  }

  broadcastToRoom(room: string, event: string, data: unknown) {
    this.eventEmitter.emitAsync(`ws:${room}:${event}`, data);
  }

  broadcastSystemEvent(event: string, data: unknown) {
    this.eventEmitter.emitAsync(`system:${event}`, data);
  }
}
