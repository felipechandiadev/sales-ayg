import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, EntityManager } from 'typeorm';
import { Customer } from '../domain/customer.entity';
import { PersonService } from '../../person/application/person.service';
import { UserService } from '../../user/application/user.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';

@Injectable()
export class CustomerService {
  constructor(
    @InjectRepository(Customer)
    private readonly repo: Repository<Customer>,
    private readonly personService: PersonService,
    private readonly userService: UserService,
  ) {}

  async createCustomer(data: CreateCustomerDto) {
    // Crear o buscar Person
    const person = await this.personService.create({
      type: data.personType,
      firstName: data.firstName,
      lastName: data.lastName,
      businessName: data.businessName,
      documentType: data.documentType,
      documentNumber: data.documentNumber,
      email: data.email,
      phone: data.phone,
      address: data.address,
      region: data.region,
      commune: data.commune,
    } as any);

    // Obtener seller si se proporciona
    let assignedSeller = null;
    if (data.assignedSellerId) {
      assignedSeller = await this.userService.findOne(data.assignedSellerId);
    }

    // Crear Customer con el mismo ID que Person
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

  findAll() {
    return this.repo.find({ relations: ['person', 'assignedSeller'] });
  }

  async findOne(id: string) {
    const customer = await this.repo.findOne({
      where: { id },
      relations: ['person', 'assignedSeller'],
    });
    if (!customer) throw new NotFoundException('Customer not found');
    return customer;
  }

  async update(id: string, data: UpdateCustomerDto) {
    const customer = await this.findOne(id);
    Object.assign(customer, data);
    return this.repo.save(customer);
  }

  remove(id: string) {
    return this.repo.delete(id);
  }

  /**
   * Actualiza el saldo actual del cliente.
   * Se usa desde el Motor de Transacciones.
   * @param customerId - ID del cliente
   * @param amount - Cantidad a sumar (ventas) o restar (pagos)
   * @param entityManager - EntityManager para transacciones atómicas
   */
  async updateBalance(
    customerId: string,
    amount: number,
    entityManager?: EntityManager,
  ) {
    const manager = entityManager || this.repo.manager;

    const customer = await manager.findOne(Customer, {
      where: { id: customerId },
    });
    if (!customer) throw new NotFoundException('Customer not found');

    customer.currentBalance = Number(customer.currentBalance) + amount;
    return manager.save(customer);
  }

  /**
   * Verifica si el cliente tiene crédito disponible.
   * @param customerId - ID del cliente
   * @param requestedAmount - Monto de la venta solicitada
   * @returns true si hay crédito disponible
   */
  async checkCreditAvailability(
    customerId: string,
    requestedAmount: number,
  ): Promise<boolean> {
    const customer = await this.findOne(customerId);
    const projectedBalance =
      Number(customer.currentBalance) + requestedAmount;
    return projectedBalance <= Number(customer.creditLimit);
  }

  /**
   * Obtiene resumen de cuenta del cliente
   */
  async getStatement(customerId: string) {
    const customer = await this.findOne(customerId);
    const availableCredit =
      Number(customer.creditLimit) - Number(customer.currentBalance);

    return {
      personData: customer.person,
      creditLimit: customer.creditLimit,
      currentBalance: customer.currentBalance,
      availableCredit,
      paymentTermsDays: customer.paymentTermsDays,
      assignedSeller: customer.assignedSeller,
    };
  }

  /**
   * Obtiene todos los clientes asignados a un vendedor
   */
  async findAllBySeller(sellerId: string) {
    return this.repo.find({
      where: { assignedSeller: { id: sellerId } },
      relations: ['person', 'assignedSeller'],
    });
  }
}
