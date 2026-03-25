import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, EntityManager } from 'typeorm';
import { Customer } from '../domain/customer.entity';
import { PersonService } from '../../person/application/person.service';
import { PersonType } from '../../person/domain/person.entity';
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
    // Detectar el tipo de persona basado en los datos enviados
    // Si businessName está presente y firstName no, es una EMPRESA
    // Si firstName está presente, es una PERSONA NATURAL
    let personType = data.personType;
    
    if (!personType) {
      if (data.businessName?.trim()) {
        personType = PersonType.COMPANY;
      } else if (data.firstName?.trim()) {
        personType = PersonType.NATURAL;
      } else {
        throw new BadRequestException('Se debe enviar firstName (persona) o businessName (empresa)');
      }
    }

    // Validar que NATURAL tenga firstName y COMPANY tenga businessName
    if (personType === PersonType.NATURAL && !data.firstName?.trim()) {
      throw new BadRequestException('firstName es requerido para personas naturales');
    }
    
    if (personType === PersonType.COMPANY && !data.businessName?.trim()) {
      throw new BadRequestException('businessName es requerido para empresas');
    }

    // Crear o buscar Person (asegurarse de no pasar datos vacíos)
    const person = await this.personService.create({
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

  /**
   * Obtiene clientes con opcional filtrado y paginación.
   * @param params.search - texto libre que busca en nombre, apellido, razón social o DNI
   * @param params.limit - número máximo de registros a devolver
   * @param params.offset - desplazamiento para paginación
   * @param params.sellerId - filtrar por vendedor asignado
   */
  async findAll(params?: Record<string, any>) {
    const qb = this.repo.createQueryBuilder('customer')
      .leftJoinAndSelect('customer.person', 'person')
      .leftJoinAndSelect('customer.assignedSeller', 'assignedSeller');

    if (params) {
      if (params.search) {
        const s = `%${String(params.search).toLowerCase()}%`;
        qb.andWhere(
          '(LOWER(person.firstName) LIKE :s OR LOWER(person.lastName) LIKE :s OR LOWER(person.businessName) LIKE :s OR LOWER(person.documentNumber) LIKE :s)',
          { s },
        );
      }
      if (params.sellerId) {
        qb.andWhere('assignedSeller.id = :sellerId', {
          sellerId: String(params.sellerId),
        });
      }
      if (params.limit) {
        const l = Number(params.limit);
        if (!isNaN(l)) qb.limit(l);
      }
      if (params.offset) {
        const o = Number(params.offset);
        if (!isNaN(o)) qb.offset(o);
      }
    }

    return qb.getMany();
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
