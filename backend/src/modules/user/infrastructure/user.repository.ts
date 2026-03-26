import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../domain/user.entity';

@Injectable()
export class UserRepository {
  constructor(
    @InjectRepository(User)
    private readonly repo: Repository<User>,
  ) {}

  async findByEmail(mail: string): Promise<User | null> {
    return this.repo.findOne({ where: { mail } });
  }

  async findByUserName(userName: string): Promise<User | null> {
    return this.repo.findOne({ where: { userName } });
  }

  async findAllAdmins(): Promise<User[]> {
    return this.repo.find({ where: { rol: 'ADMIN' as any, deletedAt: null as any } });
  }

  async findAllSellers(): Promise<User[]> {
    return this.repo.find({ where: { rol: 'SELLER' as any, deletedAt: null as any } });
  }

  async findActive(): Promise<User[]> {
    return this.repo.find({ where: { deletedAt: null as any } });
  }

  create(user: Partial<User>): User {
    return this.repo.create(user);
  }

  async save(user: User): Promise<User> {
    return this.repo.save(user);
  }

  async findOne(options: any): Promise<User | null> {
    return this.repo.findOne(options);
  }

  async find(options: any): Promise<User[]> {
    return this.repo.find(options);
  }
}
