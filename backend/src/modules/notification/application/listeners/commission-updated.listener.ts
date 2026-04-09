import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { NotifyCommissionUpdatedService, CommissionUpdatePayload } from '../notify-commission-updated.service';

@Injectable()
export class CommissionUpdatedListener {
  constructor(
    private readonly notifyCommissionUpdatedService: NotifyCommissionUpdatedService,
  ) {}

  @OnEvent('seller.commission-updated')
  async handleCommissionUpdated(payload: CommissionUpdatePayload): Promise<void> {
    try {
      console.log('[CommissionUpdatedListener] Handling seller.commission-updated event');
      await this.notifyCommissionUpdatedService.execute(payload);
    } catch (error) {
      console.error('[CommissionUpdatedListener] Error handling seller.commission-updated:', error);
    }
  }
}
