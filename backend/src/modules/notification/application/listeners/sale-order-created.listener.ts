import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { NotifySaleOrderCreatedService } from '../notify-sale-order-created.service';

@Injectable()
export class SaleOrderCreatedListener {
  constructor(
    private readonly notifySaleOrderCreatedService: NotifySaleOrderCreatedService,
  ) {}

  @OnEvent('sale-order.created')
  async handleSaleOrderCreated(payload: {
    transactionId: string;
    customerId: string;
    customerName: string;
    amount: number;
    sellerName: string;
  }) {
    try {
      console.log('[SaleOrderCreatedListener] Handling sale-order.created event');
      await this.notifySaleOrderCreatedService.execute(
        payload.transactionId,
        payload.customerId,
        payload.customerName,
        payload.amount,
        payload.sellerName,
      );
    } catch (error) {
      console.error('[SaleOrderCreatedListener] Error handling sale-order.created:', error);
    }
  }
}
