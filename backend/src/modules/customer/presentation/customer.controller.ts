import { Body, Controller, Delete, ForbiddenException, Get, NotFoundException, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { GetCustomerSummaryService } from '../application/get-customer-summary.service';
import { DataSource } from 'typeorm';
import { Customer } from '../domain/customer.entity';
import { Seller } from '../../seller/domain/seller.entity';
import { CurrentUser } from '@shared/decorators/current-user.decorator';
import { AuthContext } from '@modules/auth/domain/auth.interface';
import { CreateCustomerDto } from '../application/dto/create-customer.dto';
import { UpdateCustomerDto } from '../application/dto/update-customer.dto';
import { CreateCustomerService } from '../application/create-customer.service';
import { UpdateCustomerService } from '../application/update-customer.service';
import { DeleteCustomerService } from '../application/delete-customer.service';
import { ListCustomersService } from '../application/list-customers.service';
import { resolveCustomerPagination } from '../application/customer-list-pagination';
import { GetCustomerByIdService } from '../application/get-customer-by-id.service';
import { GetStatementService } from '../application/get-statement.service';
import { CheckCreditAvailabilityService } from '../application/check-credit-availability.service';
import { ListCustomersBySellerService } from '../application/list-customers-by-seller.service';
import { UpdateCustomerBalanceService } from '../application/update-customer-balance.service';
import { Roles } from '@shared/decorators/roles.decorator';
import { UserRole } from '@modules/user/domain/user.entity';

@Controller('customers')
export class CustomerController {
  constructor(
    private readonly dataSource: DataSource,
    private readonly createCustomerService: CreateCustomerService,
    private readonly updateCustomerService: UpdateCustomerService,
    private readonly deleteCustomerService: DeleteCustomerService,
    private readonly listCustomersService: ListCustomersService,
    private readonly getCustomerByIdService: GetCustomerByIdService,
    private readonly getStatementService: GetStatementService,
    private readonly getCustomerSummaryService: GetCustomerSummaryService,
    private readonly checkCreditAvailabilityService: CheckCreditAvailabilityService,
    private readonly listCustomersBySellerService: ListCustomersBySellerService,
    private readonly updateCustomerBalanceService: UpdateCustomerBalanceService,
  ) {}

  /** Seller profile id for a SELLER user; null for ADMIN (no restriction). */
  private async ownSellerId(user: AuthContext): Promise<string | null> {
    if (user.role === UserRole.ADMIN) return null;
    const seller = await this.dataSource.getRepository(Seller).findOne({
      where: { user: { id: user.userId } },
      relations: ['user'],
    });
    // A seller without a profile sees no customers.
    return seller?.id ?? '00000000-0000-0000-0000-000000000000';
  }

  /**
   * Credit terms are an admin decision: a seller must not raise a customer's credit limit,
   * lengthen the payment term or move the customer to another seller. Rejecting (instead of silently
   * ignoring) makes the attempt visible to the caller.
   */
  private assertNoCreditPrivilegedFields(
    data: { creditLimit?: unknown; paymentTermsDays?: unknown; assignedSellerId?: unknown },
    user: AuthContext,
    forbidden: Array<'creditLimit' | 'paymentTermsDays' | 'assignedSellerId'>,
  ): void {
    if (user.role === UserRole.ADMIN) return;
    const sent = forbidden.filter((field) => data[field] !== undefined);
    if (sent.length > 0) {
      throw new ForbiddenException(`Solo un administrador puede definir: ${sent.join(', ')}`);
    }
  }

  /** SELLER may only touch customers assigned to them; otherwise the customer does not exist for them. */
  private async assertCanAccess(customerId: string, user: AuthContext): Promise<void> {
    if (user.role === UserRole.ADMIN) return;
    const customer = await this.dataSource.getRepository(Customer).findOne({
      where: { id: customerId },
      relations: ['assignedSeller', 'assignedSeller.user'],
    });
    if (!customer || customer.assignedSeller?.user?.id !== user.userId) {
      throw new NotFoundException('Cliente no encontrado');
    }
  }

  @Post()
  async create(@Body() data: CreateCustomerDto, @CurrentUser() user: AuthContext) {
    // The seller app's form sends the payment term, so it stays allowed here; the credit limit does not.
    this.assertNoCreditPrivilegedFields(data, user, ['creditLimit']);
    if (user.role !== UserRole.ADMIN) {
      // A seller's new customers are always assigned to that seller.
      const sellerId = await this.ownSellerId(user);
      const hasProfile = await this.dataSource.getRepository(Seller).exist({ where: { id: sellerId ?? '' } });
      if (!hasProfile) throw new ForbiddenException('El usuario no tiene perfil de vendedor');
      data.assignedSellerId = sellerId ?? undefined;
    }
    return this.createCustomerService.execute(data);
  }

  @Get()
  async findAll(@Query() query: Record<string, any>, @CurrentUser() user: AuthContext) {
    const sellerId = await this.ownSellerId(user);
    // Sellers are always scoped to themselves; the client cannot choose another seller.
    const scoped = sellerId ? { ...query, sellerId } : query;
    if (resolveCustomerPagination(scoped).paginated) {
      return this.listCustomersService.executePaged(scoped);
    }
    return this.listCustomersService.execute(scoped);
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @CurrentUser() user: AuthContext) {
    await this.assertCanAccess(id, user);
    return this.getCustomerByIdService.execute(id);
  }

  @Get(':id/statement')
  async getStatement(@Param('id') id: string, @CurrentUser() user: AuthContext) {
    await this.assertCanAccess(id, user);
    return this.getStatementService.execute(id);
  }

  @Get(':id/summary')
  async getSummary(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthContext) {
    await this.assertCanAccess(id, user);
    return this.getCustomerSummaryService.execute(id);
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() data: UpdateCustomerDto, @CurrentUser() user: AuthContext) {
    await this.assertCanAccess(id, user);
    this.assertNoCreditPrivilegedFields(data, user, ['creditLimit', 'paymentTermsDays', 'assignedSellerId']);
    return this.updateCustomerService.execute(id, data);
  }

  @Roles(UserRole.ADMIN)

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.deleteCustomerService.execute(id);
  }
}
