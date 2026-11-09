import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '@shared/guards/jwt-auth.guard';
import { Roles } from '@shared/decorators/roles.decorator';
import { UserRole } from '@modules/user/domain/user.entity';
import { SalespersonAnalyticsService } from '../application/reports/salesperson-analytics.service';

/** Reportes de analítica (solo admin). */
@Controller('analytics')
@UseGuards(JwtAuthGuard)
export class AnalyticsController {
    constructor(private readonly salespersonAnalytics: SalespersonAnalyticsService) {}

    /**
     * GET /analytics/salesperson?from=YYYY-MM-DD&to=YYYY-MM-DD[&sellerId=]
     * Ventas por vendedor del periodo, con comparación contra el periodo anterior.
     */
    @Get('salesperson')
    @Roles(UserRole.ADMIN)
    async salesperson(
        @Query('from') from: string,
        @Query('to') to: string,
        @Query('sellerId') sellerId?: string,
    ) {
        return this.salespersonAnalytics.execute(from, to, sellerId);
    }
}
