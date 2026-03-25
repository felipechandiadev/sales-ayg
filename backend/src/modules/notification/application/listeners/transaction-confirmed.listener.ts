import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { NotificationService } from '../notification.service';

@Injectable()
export class TransactionConfirmedListener {
  constructor(private readonly notificationService: NotificationService) {}

  @OnEvent('transaction.confirmed')
  async handleTransactionConfirmed(payload: {
    userId: string;
    transactionId: string;
    amount: number;
  }) {
    try {
      await this.notificationService.notifyTransactionConfirmed(
        payload.userId,
        payload.transactionId,
        payload.amount,
      );
    } catch (error) {
      console.error('Error sending transaction confirmation notification:', error);
    }
  }

  @OnEvent('payment.approved')
  async handlePaymentApproved(payload: {
    userId: string;
    paymentId: string;
    amount: number;
  }) {
    try {
      await this.notificationService.notifyPaymentApproved(
        payload.userId,
        payload.paymentId,
        payload.amount,
      );
    } catch (error) {
      console.error('Error sending payment approval notification:', error);
    }
  }

  @OnEvent('order.shipped')
  async handleOrderShipped(payload: {
    userId: string;
    orderId: string;
    trackingNumber: string;
  }) {
    try {
      await this.notificationService.notifyOrderShipped(
        payload.userId,
        payload.orderId,
        payload.trackingNumber,
      );
    } catch (error) {
      console.error('Error sending order shipped notification:', error);
    }
  }
}
