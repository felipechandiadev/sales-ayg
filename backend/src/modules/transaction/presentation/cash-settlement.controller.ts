import { Audit } from '@modules/audit/application/audit.decorator';
import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { CurrentUser } from '@shared/decorators/current-user.decorator';
import { Roles } from '@shared/decorators/roles.decorator';
import { UserRole } from '@modules/user/domain/user.entity';
import { AuthContext } from '@modules/auth/domain/auth.interface';
import { CashSettlementService } from '../application/cash-settlement.service';
import { CashSettlementStatus } from '../domain/cash-settlement.entity';
import { CreateCashSettlementDto, RejectCashSettlementDto } from '../application/dto/cash-settlement.dto';

/**
 * Rendición de caja del vendedor.
 * - El vendedor ve su saldo, rinde y consulta su historial.
 * - El administrador revisa (confirma o rechaza) y ve el saldo de todos.
 * Las rutas fijas (`my-balance`, `mine`, `balances`) van antes que `:id`.
 */
@Controller('cash-settlements')
export class CashSettlementController {
  constructor(private readonly service: CashSettlementService) {}

  @Get('my-balance')
  async myBalance(@CurrentUser() user: AuthContext) {
    return { data: await this.service.getBalance(user.userId), timestamp: new Date().toISOString() };
  }

  @Get('mine')
  async mine(@CurrentUser() user: AuthContext) {
    return { data: await this.service.listForSeller(user.userId), timestamp: new Date().toISOString() };
  }

  @Audit({ action: 'cash_settlement.create', entityType: 'CashSettlement', fields: ['amount'] })
  @Post()
  @Roles(UserRole.SELLER)
  async create(@Body() dto: CreateCashSettlementDto, @CurrentUser() user: AuthContext) {
    return { data: await this.service.create(user.userId, dto) };
  }

  @Get('balances')
  @Roles(UserRole.ADMIN)
  async balances() {
    return { data: await this.service.balancesBySeller(), timestamp: new Date().toISOString() };
  }

  @Get()
  @Roles(UserRole.ADMIN)
  async list(@Query('status') status?: string) {
    const valid = Object.values(CashSettlementStatus).includes(status as CashSettlementStatus)
      ? (status as CashSettlementStatus)
      : undefined;
    return { data: await this.service.listAll(valid), timestamp: new Date().toISOString() };
  }

  @Audit({ action: 'cash_settlement.confirm', entityType: 'CashSettlement' })
  @Post(':id/confirm')
  @Roles(UserRole.ADMIN)
  async confirm(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthContext) {
    return { data: await this.service.confirm(id, user.userId) };
  }

  @Audit({ action: 'cash_settlement.reject', entityType: 'CashSettlement', fields: ['reason'] })
  @Post(':id/reject')
  @Roles(UserRole.ADMIN)
  async reject(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RejectCashSettlementDto,
    @CurrentUser() user: AuthContext,
  ) {
    return { data: await this.service.reject(id, user.userId, dto.reason) };
  }
}
