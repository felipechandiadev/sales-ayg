import { Audit } from '@modules/audit/application/audit.decorator';
import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Put } from '@nestjs/common';
import { Roles } from '@shared/decorators/roles.decorator';
import { UserRole } from '@modules/user/domain/user.entity';
import { CommissionPlanService } from '../application/commission-plan.service';
import { PreviewPlanDto, SavePlanDto } from '../application/dto/commission-plan.dto';

/** Planes de comisión escalonados. Solo el administrador los define. */
@Controller('commission-plans')
@Roles(UserRole.ADMIN)
export class CommissionPlanController {
  constructor(private readonly plans: CommissionPlanService) {}

  @Get()
  list() {
    return this.plans.list();
  }

  @Audit({ action: 'commission_plan.create', entityType: 'CommissionPlan', fields: ['name'] })
  @Post()
  create(@Body() dto: SavePlanDto) {
    return this.plans.create(dto);
  }

  /** POST /commission-plans/preview — simula un plan sin guardarlo. */
  @Post('preview')
  preview(@Body() dto: PreviewPlanDto) {
    return this.plans.preview(dto);
  }

  @Audit({ action: 'commission_plan.update', entityType: 'CommissionPlan', fields: ['name'] })
  @Put(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: SavePlanDto) {
    return this.plans.update(id, dto);
  }

  @Audit({ action: 'commission_plan.delete', entityType: 'CommissionPlan' })
  @Delete(':id')
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.plans.remove(id);
    return { success: true };
  }
}
