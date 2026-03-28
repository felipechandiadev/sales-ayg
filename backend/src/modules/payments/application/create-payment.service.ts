import { Injectable } from '@nestjs/common';
import { PaymentRepository } from '../infrastructure/payment.repository';
import { Payment } from '../domain/payment.entity';

@Injectable()
export class CreatePaymentService {
  constructor(private readonly paymentRepository: PaymentRepository) {}

  async execute(data: Partial<Payment>): Promise<Payment> {
    const payment = this.paymentRepository.create(data);
    return this.paymentRepository.save(payment);
  }
}
