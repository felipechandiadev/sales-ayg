import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Customer } from '../domain/customer.entity';
import { CreatePersonService } from '../../person/application/create-person.service';
import { PersonType } from '../../person/domain/person.entity';
import { GetUserByIdService } from '../../user/application/get-user-by-id.service';
import { CreateCustomerDto } from './dto/create-customer.dto';

/**
 * CreateCustomerService
 *
 * Use case: Create a new customer with associated person.
 * Validates person type, creates person record, auto-assigns seller if provided.
 *
 * @implements execute
 */
@Injectable()
export class CreateCustomerService {
  constructor(
    @InjectRepository(Customer)
    private readonly customerRepo: Repository<Customer>,
    private readonly createPersonService: CreatePersonService,
    private readonly getUserByIdService: GetUserByIdService,
  ) {}

  async execute(data: CreateCustomerDto) {
    let personType = data.personType;
    if (!personType) {
      if (data.businessName?.trim()) personType = PersonType.COMPANY;
      else if (data.firstName?.trim()) personType = PersonType.NATURAL;
      else
        throw new BadRequestException(
          'Se debe enviar firstName (persona) o businessName (empresa)',
        );
    }

    if (personType === PersonType.NATURAL && !data.firstName?.trim()) {
      throw new BadRequestException('firstName es requerido para personas naturales');
    }
    if (personType === PersonType.COMPANY && !data.businessName?.trim()) {
      throw new BadRequestException('businessName es requerido para empresas');
    }

    const person = await this.createPersonService.execute({
      type: personType,
      firstName: personType === PersonType.NATURAL ? data.firstName : undefined,
      lastName: personType === PersonType.NATURAL ? data.lastName : undefined,
      businessName: personType === PersonType.COMPANY ? data.businessName : undefined,
      documentType: data.documentType,
      documentNumber: data.documentNumber,
      email: data.email,
      phone: data.phone,
      address: data.address,
      region: data.region,
      commune: data.commune,
    } as any);

    let assignedSeller = null;
    if (data.assignedSellerId) {
      assignedSeller = await this.getUserByIdService.execute(data.assignedSellerId);
    }

    const customer = this.customerRepo.create({
      id: person.id,
      person,
      creditLimit: data.creditLimit,
      currentBalance: 0,
      paymentTermsDays: data.paymentTermsDays || 0,
      assignedSeller: assignedSeller || undefined,
    });

    return this.customerRepo.save(customer);
  }
}
