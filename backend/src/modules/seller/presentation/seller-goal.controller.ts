import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Put, Query } from '@nestjs/common';
import { CurrentUser } from '@shared/decorators/current-user.decorator';
import { Roles } from '@shared/decorators/roles.decorator';
import { AuthContext } from '@modules/auth/domain/auth.interface';
import { UserRole } from '@modules/user/domain/user.entity';
import { SellerGoalService } from '../application/seller-goal.service';
import { currentPeriod } from '../application/goal-progress.service';
import { BulkGoalsDto, CopyGoalsDto, UpsertGoalDto } from '../application/dto/seller-goal.dto';

/** Metas mensuales de los vendedores. El administrador las define; el vendedor ve las suyas. */
@Controller('seller-goals')
@Roles(UserRole.ADMIN)
export class SellerGoalController {
  constructor(private readonly goals: SellerGoalService) {}

  /** GET /seller-goals?period=YYYY-MM — todos los vendedores con sus metas y avance (por defecto, el mes en curso). */
  @Get()
  list(@Query('period') period?: string) {
    return this.goals.listForPeriod(period ?? currentPeriod());
  }

  /** GET /seller-goals/me?period=YYYY-MM — metas y avance del vendedor autenticado. */
  @Roles(UserRole.ADMIN, UserRole.SELLER)
  @Get('me')
  mine(@CurrentUser() user: AuthContext, @Query('period') period?: string) {
    return this.goals.listForUser(user.userId, period ?? currentPeriod());
  }

  @Put()
  upsert(@Body() dto: UpsertGoalDto, @CurrentUser() user: AuthContext) {
    return this.goals.upsert(dto, user.userId);
  }

  @Put('bulk')
  bulk(@Body() dto: BulkGoalsDto, @CurrentUser() user: AuthContext) {
    return this.goals.bulk(dto, user.userId);
  }

  @Post('copy')
  copy(@Body() dto: CopyGoalsDto, @CurrentUser() user: AuthContext) {
    return this.goals.copy(dto, user.userId);
  }

  @Delete(':id')
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.goals.remove(id);
    return { success: true };
  }
}
