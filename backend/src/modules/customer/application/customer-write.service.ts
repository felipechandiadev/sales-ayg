import { adjustCustomerBalance } from '../../transaction/application/row-locks';
import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, EntityManager } from 'typeorm';
import { Customer } from '../domain/customer.entity';
import { Seller } from '../../seller/domain/seller.entity';
import { CreatePersonService } from '../../person/application/create-person.service';
import { PersonType } from '../../person/domain/person.entity';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';

@Injectable()
export class CustomerWriteService {
  constructor(
    @InjectRepository(Customer)
    private readonly repo: Repository<Customer>,
    @InjectRepository(Seller)
    private readonly sellerRepo: Repository<Seller>,
    private readonly createPersonService: CreatePersonService,
  ) {}

  async createCustomer(data: CreateCustomerDto) {
    let personType = data.personType;
    if (!personType) {
      if (data.businessName?.trim()) personType = PersonType.COMPANY;
      else if (data.firstName?.trim()) personType = PersonType.NATURAL;
      else throw new BadRequestException('Se debe enviar firstName (persona) o businessName (empresa)');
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
      assignedSeller = await this.sellerRepo.findOne({
        where: { id: data.assignedSellerId },
        relations: ['user', 'user.person'],
      });
      if (!assignedSeller) {
        throw new NotFoundException(`Seller with ID ${data.assignedSellerId} not found`);
      }
    }

    const customer = this.repo.create({
      id: person.id,
      person,
      creditLimit: data.creditLimit,
      currentBalance: 0,
      paymentTermsDays: data.paymentTermsDays || 0,
      assignedSeller: assignedSeller || undefined,
    });

    return this.repo.save(customer);
  }

  async update(id: string, data: UpdateCustomerDto) {
    const customer = await this.repo.findOne({ where: { id }, relations: ['person', 'assignedSeller'] });
    if (!customer) throw new BadRequestException('Customer not found');
    Object.assign(customer, data);
    return this.repo.save(customer);
  }

  remove(id: string) {
    return this.repo.delete(id);
  }

  async updateBalance(
    customerId: string,
    amount: number,
    entityManager?: EntityManager,
  ) {
    const manager = entityManager || this.repo.manager;

    const customer = await manager.findOne(Customer, { where: { id: customerId } });
    if (!customer) throw new NotFoundException('Customer not found');

    await adjustCustomerBalance(manager, customerId, amount);
    customer.currentBalance = Number(customer.currentBalance) + amount; // refleja el valor ya actualizado
    return customer;
  }
}
