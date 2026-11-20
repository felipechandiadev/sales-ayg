import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { NotifyCommissionStatementService, CommissionStatementNotice } from '../notify-commission-statement.service';

const logger = new Logger('CommissionStatementListener');

@Injectable()
export class CommissionStatementListener {
  constructor(private readonly notifyService: NotifyCommissionStatementService) {}

  @OnEvent('commission-statement.approved')
  async handleApproved(payload: CommissionStatementNotice): Promise<void> {
    await this.run('approved', payload);
  }

  @OnEvent('commission-statement.paid')
  async handlePaid(payload: CommissionStatementNotice): Promise<void> {
    await this.run('paid', payload);
  }

  private async run(stage: 'approved' | 'paid', payload: CommissionStatementNotice): Promise<void> {
    try {
      await this.notifyService.execute(stage, payload);
    } catch (error) {
      logger.error(`Error handling commission-statement.${stage}:`, error);
    }
  }
}
