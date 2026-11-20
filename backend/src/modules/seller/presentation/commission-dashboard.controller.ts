import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { Roles } from '@shared/decorators/roles.decorator';
import { UserRole } from '@modules/user/domain/user.entity';
import { CommissionDashboardService } from '../application/commission-dashboard.service';
import { currentPeriod } from '../application/goal-progress.service';
import { SimulateCommissionDto } from '../application/dto/commission-dashboard.dto';

/** Tablero de evaluación de vendedores y simulador de comisiones. Solo administrador. */
@Controller('commission-dashboard')
@Roles(UserRole.ADMIN)
export class CommissionDashboardController {
  constructor(private readonly dashboard: CommissionDashboardService) {}

  /** GET /commission-dashboard?period=YYYY-MM — avance, proyección, ranking, costo de comisiones y alertas. */
  @Get()
  overview(@Query('period') period?: string) {
    return this.dashboard.overview(period ?? currentPeriod());
  }

  /** POST /commission-dashboard/simulate — comisión del mes con un tipo, porcentaje o plan hipotético. No guarda nada. */
  @Post('simulate')
  simulate(@Body() dto: SimulateCommissionDto) {
    return this.dashboard.simulate(dto);
  }
}
