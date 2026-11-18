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

  /** Devuelve solo el hash guardado de la contraseña (para verificarla), nunca el usuario completo. */
  async getPasswordHash(id: string): Promise<string> {
    const row = await this.userRepo
      .createQueryBuilder('u')
      .select('u.pass', 'pass')
      .where('u.id = :id', { id })
      .getRawOne<{ pass: string }>();
    if (!row) {
      throw new NotFoundException('User not found');
    }
    return row.pass;
  }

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
