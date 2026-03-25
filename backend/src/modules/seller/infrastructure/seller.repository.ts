import { Injectable } from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { Seller } from '../domain/seller.entity';

@Injectable()
export class SellerRepository extends Repository<Seller> {
  constructor(private readonly dataSource: DataSource) {
    super(Seller, dataSource.createEntityManager());
  }
}