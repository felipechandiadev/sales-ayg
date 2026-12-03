import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder, FindOneOptions, FindManyOptions, FindOptionsWhere } from 'typeorm';
import { Seller } from '../domain/seller.entity';

@Injectable()
export class SellerRepository {
  constructor(
    @InjectRepository(Seller)
    private readonly repo: Repository<Seller>,
  ) {}

  create(seller: Partial<Seller>): Seller {
    return this.repo.create(seller);
  }

  async save(seller: Seller): Promise<Seller> {
    return this.repo.save(seller);
  }

  async findOne(options: FindOneOptions<Seller>): Promise<Seller | null> {
    return this.repo.findOne(options);
  }

  async find(options?: FindManyOptions<Seller>): Promise<Seller[]> {
    return this.repo.find(options || {});
  }

  async update(id: string, update: Partial<Seller>): Promise<void> {
    await this.repo.update(id, update);
  }

  async delete(id: string): Promise<void> {
    await this.repo.delete(id);
  }

  async findOneBy(options: FindOptionsWhere<Seller>): Promise<Seller | null> {
    return this.repo.findOneBy(options);
  }

  createQueryBuilder(alias?: string): SelectQueryBuilder<Seller> {
    return this.repo.createQueryBuilder(alias || 'seller');
  }
}