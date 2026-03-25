import { Controller, Get, Post, Body } from '@nestjs/common';
import { PaymentService } from '../application/payment.service';
import { Payment } from '../domain/payment.entity';

@Controller('payments')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Get()
  async findAll(): Promise<Payment[]> {
    return this.paymentService.findAll();
  }

  @Post()
  async create(@Body() data: Partial<Payment>): Promise<Payment> {
    return this.paymentService.createPayment(data);
  }
}