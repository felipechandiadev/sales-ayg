import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Query,
  UseGuards,
  Req,
  HttpCode,
  Logger,
} from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '@shared/guards/jwt-auth.guard';
import { ListNotificationsService } from '../application/list-notifications.service';
import { GetUnreadCountService } from '../application/get-unread-count.service';
import { ListUnreadNotificationsService } from '../application/list-unread-notifications.service';
import { GetNotificationByIdService } from '../application/get-notification-by-id.service';
import { MarkNotificationReadService } from '../application/mark-notification-read.service';
import { MarkAllNotificationsReadService } from '../application/mark-all-notifications-read.service';
import { DeleteNotificationService } from '../application/delete-notification.service';

interface AuthenticatedRequest extends Request {
  user?: { userId: string };
}

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationController {
  private readonly logger = new Logger('NotificationController');

  constructor(
    private readonly listNotificationsService: ListNotificationsService,
    private readonly getUnreadCountService: GetUnreadCountService,
    private readonly listUnreadNotificationsService: ListUnreadNotificationsService,
    private readonly getNotificationByIdService: GetNotificationByIdService,
    private readonly markNotificationReadService: MarkNotificationReadService,
    private readonly markAllNotificationsReadService: MarkAllNotificationsReadService,
    private readonly deleteNotificationService: DeleteNotificationService,
  ) {}

  @Get()
  async listNotifications(
    @Req() req: AuthenticatedRequest,
    @Query('page') page = 1,
    @Query('limit') limit = 10,
  ) {
    return this.listNotificationsService.execute(req.user?.userId || '', page, limit);
  }

  @Get('unread-count')
  async unreadCount(@Req() req: AuthenticatedRequest) {
    const count = await this.getUnreadCountService.execute(req.user?.userId || '');
    return { unreadCount: count };
  }

  @Get('unread')
  async getUnread(@Req() req: AuthenticatedRequest) {
    return this.listUnreadNotificationsService.execute(req.user?.userId || '');
  }

  @Get(':id')
  async getById(@Param('id') id: string) {
    return this.getNotificationByIdService.execute(id);
  }

  @Post(':id/read')
  @HttpCode(200)
  async markAsRead(@Param('id') id: string) {
    this.logger.log(`[markAsRead] Marking notification ${id} as read`);
    try {
      const result = await this.markNotificationReadService.execute(id);
      this.logger.log(`[markAsRead] Successfully marked notification ${id} as read`);
      return result;
    } catch (error) {
      this.logger.error(`[markAsRead] Error marking notification ${id} as read:`, error);
      throw error;
    }
  }

  @Post('mark-all-read')
  @HttpCode(200)
  async markAllAsRead(@Req() req: AuthenticatedRequest) {
    await this.markAllNotificationsReadService.execute(req.user?.userId || '');
    return { message: 'All notifications marked as read' };
  }

  @Delete(':id')
  @HttpCode(204)
  async delete(@Param('id') id: string) {
    await this.deleteNotificationService.execute(id);
  }
}
