import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../domain/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private readonly repo: Repository<User>,
  ) {}

  create(data: CreateUserDto | Partial<User>) {
    const ent = this.repo.create(data as any);
    return this.repo.save(ent);
  }

  findAll() {
    return this.repo.find({ relations: ['person'] });
  }

  async findOne(id: string) {
    const r = await this.repo.findOne({ where: { id } as any, relations: ['person'] });
    if (!r) throw new NotFoundException('User not found');
    return r;
  }

  async update(id: string, data: UpdateUserDto | Partial<User>) {
    const existing = await this.findOne(id);
    Object.assign(existing, data);
    return this.repo.save(existing);
  }

  remove(id: string) {
    return this.repo.delete(id);
  }
}
