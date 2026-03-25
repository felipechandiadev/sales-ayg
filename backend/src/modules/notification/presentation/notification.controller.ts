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
} from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '@shared/guards/jwt-auth.guard';
import { NotificationService } from '../application/notification.service';

interface AuthenticatedRequest extends Request {
  user?: { id: string };
}

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @Get()
  async listNotifications(
    @Req() req: AuthenticatedRequest,
    @Query('page') page = 1,
    @Query('limit') limit = 10,
  ) {
    return this.notificationService.listNotifications(req.user?.id || '', page, limit);
  }

  @Get('unread-count')
  async unreadCount(@Req() req: AuthenticatedRequest) {
    const count = await this.notificationService.unreadCount(req.user?.id || '');
    return { unreadCount: count };
  }

  @Get('unread')
  async getUnread(@Req() req: AuthenticatedRequest) {
    return this.notificationService.getUnread(req.user?.id || '');
  }

  @Get(':id')
  async getById(@Param('id') id: string) {
    return this.notificationService.getById(id);
  }

  @Post(':id/read')
  @HttpCode(200)
  async markAsRead(@Param('id') id: string) {
    return this.notificationService.markAsRead(id);
  }

  @Post('mark-all-read')
  @HttpCode(200)
  async markAllAsRead(@Req() req: AuthenticatedRequest) {
    await this.notificationService.markAllAsRead(req.user?.id || '');
    return { message: 'All notifications marked as read' };
  }

  @Delete(':id')
  @HttpCode(204)
  async delete(@Param('id') id: string) {
    await this.notificationService.delete(id);
  }
}
