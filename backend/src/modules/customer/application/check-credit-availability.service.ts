import { Injectable } from '@nestjs/common';
import { GetCustomerByIdService } from './get-customer-by-id.service';

@Injectable()
export class CheckCreditAvailabilityService {
  constructor(private readonly getCustomerByIdService: GetCustomerByIdService) {}

  async execute(customerId: string, requestedAmount: number): Promise<boolean> {
    const customer = await this.getCustomerByIdService.execute(customerId);
    const projectedBalance = Number(customer.currentBalance) + requestedAmount;
    return projectedBalance <= Number(customer.creditLimit);
  }
}
