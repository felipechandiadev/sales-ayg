import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Customer } from '../domain/customer.entity';
import { Seller } from '../../seller/domain/seller.entity';
import { User } from '../../user/domain/user.entity';
import { UpdateCustomerDto } from './dto/update-customer.dto';

/**
 * UpdateCustomerService
 *
 * Use case: Update customer information.
 *
 * @implements execute
 */
@Injectable()
export class UpdateCustomerService {
  constructor(
    @InjectRepository(Customer)
    private readonly customerRepo: Repository<Customer>,
    @InjectRepository(Seller)
    private readonly sellerRepo: Repository<Seller>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  async execute(id: string, data: UpdateCustomerDto) {
    const customer = await this.customerRepo.findOne({
      where: { id },
      relations: ['person', 'assignedSeller'],
    });
    if (!customer) throw new BadRequestException('Customer not found');

    // Actualizar campos simples
    if (data.creditLimit !== undefined) {
      customer.creditLimit = data.creditLimit;
    }
    if (data.paymentTermsDays !== undefined) {
      customer.paymentTermsDays = data.paymentTermsDays;
    }

    // Actualizar assignedSeller si viene el ID
    if (data.assignedSellerId !== undefined) {
      if (!data.assignedSellerId) {
        // Si es vacío, remover el vendedor
        customer.assignedSeller = undefined;
      } else {
        // Try to find as Seller ID first
        let seller = await this.sellerRepo.findOne({
          where: { id: data.assignedSellerId },
          relations: ['user', 'user.person'],
        });

        // If not found as Seller ID, try as User ID and get the associated Seller
        if (!seller) {
          const user = await this.userRepo.findOne({
            where: { id: data.assignedSellerId },
          });

          if (user) {
            seller = await this.sellerRepo.findOne({
              where: { user: { id: user.id } },
              relations: ['user', 'user.person'],
            });
          }
        }

        if (!seller) {
          throw new NotFoundException(
            `Seller with ID ${data.assignedSellerId} or associated User not found`,
          );
        }
        customer.assignedSeller = seller;
      }
    }

    const updated = await this.customerRepo.save(customer);

    // Retornar con la relación completa
    return this.customerRepo.findOne({
      where: { id: updated.id },
      relations: ['person', 'assignedSeller', 'assignedSeller.user', 'assignedSeller.user.person'],
    });
  }
}
