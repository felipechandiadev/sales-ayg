import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { NotifyGoalMilestoneService, GoalMilestoneNotice } from '../notify-goal-milestone.service';

const logger = new Logger('GoalMilestoneListener');

@Injectable()
export class GoalMilestoneListener {
  constructor(private readonly notifyGoalMilestoneService: NotifyGoalMilestoneService) {}

  @OnEvent('seller.goal-milestone')
  async handleGoalMilestone(payload: GoalMilestoneNotice): Promise<void> {
    try {
      await this.notifyGoalMilestoneService.execute(payload);
    } catch (error) {
      logger.error('Error handling seller.goal-milestone:', error);
    }
  }
}
