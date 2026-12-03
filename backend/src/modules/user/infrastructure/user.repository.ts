import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull, FindOneOptions, FindManyOptions } from 'typeorm';
import { User, UserRole } from '../domain/user.entity';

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
    return this.repo.find({ where: { rol: UserRole.ADMIN, deletedAt: IsNull() } });
  }

  async findAllSellers(): Promise<User[]> {
    return this.repo.find({ where: { rol: UserRole.SELLER, deletedAt: IsNull() } });
  }

  async findActive(): Promise<User[]> {
    return this.repo.find({ where: { deletedAt: IsNull() } });
  }

  create(user: Partial<User>): User {
    return this.repo.create(user);
  }

  async save(user: User): Promise<User> {
    return this.repo.save(user);
  }

  async findOne(options: FindOneOptions<User>): Promise<User | null> {
    return this.repo.findOne(options);
  }

  async find(options: FindManyOptions<User>): Promise<User[]> {
    return this.repo.find(options);
  }
}
