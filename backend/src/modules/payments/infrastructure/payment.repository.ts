import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository , FindOneOptions, FindManyOptions } from 'typeorm';
import { Payment } from '../domain/payment.entity';

@Injectable()
export class PaymentRepository {
  constructor(
    @InjectRepository(Payment)
    private readonly repo: Repository<Payment>,
  ) {}

  create(payment: Partial<Payment>): Payment {
    return this.repo.create(payment);
  }

  async save(payment: Payment): Promise<Payment> {
    return this.repo.save(payment);
  }

  async findOne(options: FindOneOptions<Payment>): Promise<Payment | null> {
    return this.repo.findOne(options);
  }

  async find(options?: FindManyOptions<Payment>): Promise<Payment[]> {
    return this.repo.find(options || {});
  }

  async update(id: string, update: Partial<Payment>): Promise<void> {
    await this.repo.update(id, update);
  }

  async delete(id: string): Promise<void> {
    await this.repo.delete(id);
  }
}