import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { CustomerService } from '../application/customer.service';
import { CreateCustomerDto } from '../application/dto/create-customer.dto';
import { UpdateCustomerDto } from '../application/dto/update-customer.dto';

@Controller('customers')
export class CustomerController {
  constructor(private readonly svc: CustomerService) {}

  @Post()
  create(@Body() data: CreateCustomerDto) {
    return this.svc.createCustomer(data);
  }

  @Get()
  findAll(@Query() query: Record<string, any>) {
    // forward query parameters (search, limit, offset, sellerId, etc.)
    return this.svc.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.svc.findOne(id);
  }

  @Get(':id/statement')
  getStatement(@Param('id') id: string) {
    return this.svc.getStatement(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: UpdateCustomerDto) {
    return this.svc.update(id, data);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.svc.remove(id);
  }
}
