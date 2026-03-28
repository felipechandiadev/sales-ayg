import { Injectable } from '@nestjs/common';
import { GetCustomerByIdService } from './get-customer-by-id.service';

@Injectable()
export class GetStatementService {
  constructor(private readonly getCustomerByIdService: GetCustomerByIdService) {}

  async execute(customerId: string) {
    const customer = await this.getCustomerByIdService.execute(customerId);
    const availableCredit = Number(customer.creditLimit) - Number(customer.currentBalance);

    return {
      personData: customer.person,
      creditLimit: customer.creditLimit,
      currentBalance: customer.currentBalance,
      availableCredit,
      paymentTermsDays: customer.paymentTermsDays,
      assignedSeller: customer.assignedSeller,
    };
  }
}
