import { Injectable } from '@nestjs/common';
import { PaymentRepository } from '../infrastructure/payment.repository';
import { Payment } from '../domain/payment.entity';

@Injectable()
export class ListPaymentsService {
  constructor(private readonly paymentRepository: PaymentRepository) {}

  async execute(): Promise<Payment[]> {
    return this.paymentRepository.find();
  }
}
