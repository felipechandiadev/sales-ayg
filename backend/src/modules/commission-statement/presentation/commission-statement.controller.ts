import { Audit } from '@modules/audit/application/audit.decorator';
import { BadRequestException, Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { CurrentUser } from '@shared/decorators/current-user.decorator';
import { Roles } from '@shared/decorators/roles.decorator';
import { AuthContext } from '@modules/auth/domain/auth.interface';
import { UserRole } from '@modules/user/domain/user.entity';
import { StatementStatus } from '../domain/commission-statement.entity';
import { CommissionStatementService, StatementView } from '../application/commission-statement.service';
import { CommissionStatementExportService } from '../application/commission-statement-export.service';
import { GenerateStatementsDto, PayPeriodDto, PayStatementDto, PeriodDto } from '../application/dto/commission-statement.dto';

/** Liquidaciones mensuales de comisión. El administrador las gestiona; el vendedor ve las suyas aprobadas. */
@Controller('commission-statements')
@Roles(UserRole.ADMIN)
export class CommissionStatementController {
  constructor(
    private readonly statements: CommissionStatementService,
    private readonly exporter: CommissionStatementExportService,
  ) {}

  /** GET /commission-statements?period=YYYY-MM&status=DRAFT|APPROVED|PAID */
  @Get()
  list(@Query('period') period?: string, @Query('status') status?: string) {
    if (status && !Object.values(StatementStatus).includes(status as StatementStatus)) {
      throw new BadRequestException('Estado inválido');
    }
    return this.statements.list({ period, status: status as StatementStatus | undefined });
  }

  /** POST /commission-statements/generate — de un vendedor (con sellerId) o de todos, para un mes cerrado. */
  @Audit({ action: 'commission_statement.generate', entityType: 'CommissionStatement', fields: ['period', 'sellerId'] })
  @Post('generate')
  async generate(@Body() dto: GenerateStatementsDto, @CurrentUser() user: AuthContext) {
    if (dto.sellerId) {
      const statement = await this.statements.generateForSeller(dto.sellerId, dto.period, user.userId);
      return { generated: 1, skipped: [], statements: [statement] };
    }
    return this.statements.generateForPeriod(dto.period, user.userId);
  }

  /** POST /commission-statements/approve-all — aprueba todos los borradores del mes. */
  @Audit({ action: 'commission_statement.approve_all', entityType: 'CommissionStatement', fields: ['period'] })
  @Post('approve-all')
  approveAll(@Body() dto: PeriodDto, @CurrentUser() user: AuthContext) {
    return this.statements.approveAll(dto.period, user.userId);
  }

  /** POST /commission-statements/pay-all — marca como pagadas todas las aprobadas del mes, con una referencia común. */
  @Audit({ action: 'commission_statement.pay_all', entityType: 'CommissionStatement', fields: ['period', 'reference'] })
  @Post('pay-all')
  payAll(@Body() dto: PayPeriodDto, @CurrentUser() user: AuthContext) {
    return this.statements.payAll(dto.period, user.userId, dto.reference);
  }

  /** Liquidaciones aprobadas o pagadas del vendedor autenticado. */
  @Roles(UserRole.ADMIN, UserRole.SELLER)
  @Get('me')
  mine(@CurrentUser() user: AuthContext) {
    return this.statements.listForUser(user.userId);
  }

  @Roles(UserRole.ADMIN, UserRole.SELLER)
  @Get('me/:id')
  mineOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthContext) {
    return this.statements.getForUser(user.userId, id);
  }

  @Roles(UserRole.ADMIN, UserRole.SELLER)
  @Get('me/:id/export')
  async exportMine(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('format') format: string | undefined,
    @CurrentUser() user: AuthContext,
    @Res() res: Response,
  ) {
    await this.send(res, await this.statements.getForUser(user.userId, id), format);
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.statements.get(id);
  }

  /** GET /commission-statements/:id/export?format=xlsx|pdf */
  @Get(':id/export')
  async exportOne(@Param('id', ParseUUIDPipe) id: string, @Query('format') format: string | undefined, @Res() res: Response) {
    await this.send(res, await this.statements.get(id), format);
  }

  @Audit({ action: 'commission_statement.approve', entityType: 'CommissionStatement' })
  @Post(':id/approve')
  approve(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthContext) {
    return this.statements.approve(id, user.userId);
  }

  @Audit({ action: 'commission_statement.pay', entityType: 'CommissionStatement', fields: ['reference'] })
  @Post(':id/pay')
  pay(@Param('id', ParseUUIDPipe) id: string, @Body() dto: PayStatementDto, @CurrentUser() user: AuthContext) {
    return this.statements.pay(id, user.userId, dto.reference);
  }

  @Audit({ action: 'commission_statement.delete', entityType: 'CommissionStatement' })
  @Delete(':id')
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.statements.remove(id);
    return { success: true };
  }

  private async send(res: Response, statement: Awaited<ReturnType<CommissionStatementService['get']>>, format = 'xlsx'): Promise<void> {
    const name = `liquidacion-${statement.documentNumber}`;
    if (format === 'pdf') {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${name}.pdf"`);
      this.exporter.toPdf(statement).pipe(res);
      return;
    }
    if (format !== 'xlsx') throw new BadRequestException('Formato inválido: usa xlsx o pdf');
    const buffer = await this.exporter.toExcel(statement);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${name}.xlsx"`);
    res.setHeader('Content-Length', buffer.length);
    res.send(buffer);
  }
}

export type { StatementView };
