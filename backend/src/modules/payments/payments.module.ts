import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Payment } from './domain/payment.entity';
import { PaymentRepository } from './infrastructure/payment.repository';
import { PaymentController } from './presentation/payment.controller';
import { CreatePaymentService } from './application/create-payment.service';
import { ListPaymentsService } from './application/list-payments.service';

@Module({
  imports: [TypeOrmModule.forFeature([Payment])],
  controllers: [PaymentController],
  providers: [
    PaymentRepository,
    CreatePaymentService,
    ListPaymentsService,
  ],
  exports: [
    CreatePaymentService,
    ListPaymentsService,
    PaymentRepository,
  ],
})
export class PaymentsModule {}
