import { Logger, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { User } from '../domain/user.entity';

const logger = new Logger('ListUsersService');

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
    const users = await this.userRepo.createQueryBuilder('u')
      .leftJoinAndSelect('u.person', 'person')
      .where('u.deletedAt IS NULL')
      .getMany();
    
    logger.log('[ListUsersService] Found users:', users.map(u => ({ id: u.id, userName: u.userName, deleted: u.deletedAt })));
    
    return users;
  }
}
