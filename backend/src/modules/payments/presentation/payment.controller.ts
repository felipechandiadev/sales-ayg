import { Controller, Get, Post, Body } from '@nestjs/common';
import { Payment } from '../domain/payment.entity';
import { CreatePaymentService } from '../application/create-payment.service';
import { ListPaymentsService } from '../application/list-payments.service';
import { Roles } from '@shared/decorators/roles.decorator';
import { UserRole } from '@modules/user/domain/user.entity';

@Controller('payments')
@Roles(UserRole.ADMIN)
export class PaymentController {
  constructor(
    private readonly createPaymentService: CreatePaymentService,
    private readonly listPaymentsService: ListPaymentsService,
  ) {}

  @Get()
  async findAll(): Promise<Payment[]> {
    return this.listPaymentsService.execute();
  }

  @Post()
  async create(@Body() data: Partial<Payment>): Promise<Payment> {
    return this.createPaymentService.execute(data);
  }
}