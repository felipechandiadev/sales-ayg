import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../domain/user.entity';

@Injectable()
export class UserReadService {
  constructor(
    @InjectRepository(User)
    private readonly repo: Repository<User>,
  ) {}

  findAll() {
    return this.repo.find({ relations: ['person'] });
  }

  async findOne(id: string) {
    const r = await this.repo.findOne({ where: { id } as any, relations: ['person'] });
    if (!r) throw new NotFoundException('User not found');
    return r;
  }
}
