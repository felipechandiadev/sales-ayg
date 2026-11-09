import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { CreateCustomerDto } from '../application/dto/create-customer.dto';
import { UpdateCustomerDto } from '../application/dto/update-customer.dto';
import { CreateCustomerService } from '../application/create-customer.service';
import { UpdateCustomerService } from '../application/update-customer.service';
import { DeleteCustomerService } from '../application/delete-customer.service';
import { ListCustomersService } from '../application/list-customers.service';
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
    private readonly createCustomerService: CreateCustomerService,
    private readonly updateCustomerService: UpdateCustomerService,
    private readonly deleteCustomerService: DeleteCustomerService,
    private readonly listCustomersService: ListCustomersService,
    private readonly getCustomerByIdService: GetCustomerByIdService,
    private readonly getStatementService: GetStatementService,
    private readonly checkCreditAvailabilityService: CheckCreditAvailabilityService,
    private readonly listCustomersBySellerService: ListCustomersBySellerService,
    private readonly updateCustomerBalanceService: UpdateCustomerBalanceService,
  ) {}

  @Post()
  create(@Body() data: CreateCustomerDto) {
    return this.createCustomerService.execute(data);
  }

  @Get()
  findAll(@Query() query: Record<string, any>) {
    // forward query parameters (search, limit, offset, sellerId, etc.)
    return this.listCustomersService.execute(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.getCustomerByIdService.execute(id);
  }

  @Get(':id/statement')
  getStatement(@Param('id') id: string) {
    return this.getStatementService.execute(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: UpdateCustomerDto) {
    return this.updateCustomerService.execute(id, data);
  }

  @Roles(UserRole.ADMIN)

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.deleteCustomerService.execute(id);
  }
}
