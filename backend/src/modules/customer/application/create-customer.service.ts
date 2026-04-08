import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Customer } from '../domain/customer.entity';
import { CreatePersonService } from '../../person/application/create-person.service';
import { PersonType } from '../../person/domain/person.entity';
import { GetUserByIdService } from '../../user/application/get-user-by-id.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { Seller } from '../../seller/domain/seller.entity';
import { User } from '../../user/domain/user.entity';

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
    @InjectRepository(Seller)
    private readonly sellerRepo: Repository<Seller>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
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
      // Try to find as Seller ID first
      assignedSeller = await this.sellerRepo.findOne({
        where: { id: data.assignedSellerId },
        relations: ['user'],
      });

      // If not found as Seller ID, try as User ID and get the associated Seller
      if (!assignedSeller) {
        const user = await this.userRepo.findOne({
          where: { id: data.assignedSellerId },
        });

        if (user) {
          assignedSeller = await this.sellerRepo.findOne({
            where: { user: { id: user.id } },
            relations: ['user'],
          });
        }
      }

      if (!assignedSeller) {
        throw new NotFoundException(
          `Seller with ID ${data.assignedSellerId} or associated User not found`,
        );
      }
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
