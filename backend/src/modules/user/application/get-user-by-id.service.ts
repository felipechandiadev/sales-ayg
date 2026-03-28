import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../domain/user.entity';

/**
 * GetUserByIdService
 *
 * Use case: Retrieve a user by ID with person relation.
 * Throws NotFoundException if user not found.
 *
 * @implements execute
 */
@Injectable()
export class GetUserByIdService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  async execute(id: string): Promise<User> {
    const user = await this.userRepo.findOne({
      where: { id } as any,
      relations: ['person'],
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }
}
