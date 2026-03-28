import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../domain/user.entity';
import { GetUserByIdService } from './get-user-by-id.service';

/**
 * DeleteUserService
 *
 * Use case: Delete a user by ID.
 *
 * @implements execute
 */
@Injectable()
export class DeleteUserService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly getUserByIdService: GetUserByIdService,
  ) {}

  async execute(id: string): Promise<void> {
    await this.getUserByIdService.execute(id);
    await this.userRepo.delete(id);
  }
}
