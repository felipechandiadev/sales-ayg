import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../domain/user.entity';

/**
 * ListUsersService
 *
 * Use case: Retrieve all users with person relations.
 *
 * @implements execute
 */
@Injectable()
export class ListUsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  async execute(): Promise<User[]> {
    const users = await this.userRepo.find({ 
      relations: ['person'],
      where: { deletedAt: null } // Only active users (not soft deleted)
    });
    
    console.log('[ListUsersService] Found users:', users.map(u => ({ id: u.id, userName: u.userName, deleted: u.deletedAt })));
    
    return users;
  }
}
