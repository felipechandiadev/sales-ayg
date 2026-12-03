import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '@shared/guards/jwt-auth.guard';
import { Roles } from '@shared/decorators/roles.decorator';
import { UserRole } from '@modules/user/domain/user.entity';
import { AuditService } from '../application/audit.service';

/** Consulta de la auditoría: solo administradores. */
@Controller('audit')
@UseGuards(JwtAuthGuard)
export class AuditController {
  constructor(private readonly audit: AuditService) {}

  @Roles(UserRole.ADMIN)
  @Get()
  async list(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('actorId') actorId?: string,
    @Query('action') action?: string,
    @Query('entityType') entityType?: string,
    @Query('entityId') entityId?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    const result = await this.audit.list({
      page: parseInt(page ?? '', 10) || undefined,
      limit: parseInt(limit ?? '', 10) || undefined,
      actorId,
      action,
      entityType,
      entityId,
      from,
      to,
    });
    return { ...result, timestamp: new Date().toISOString() };
  }
}
