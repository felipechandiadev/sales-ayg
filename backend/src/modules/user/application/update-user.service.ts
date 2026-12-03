import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../domain/user.entity';
import { Person } from '../../person/domain/person.entity';
import { UpdateUserDto } from './dto/update-user.dto';
import { hashPassword } from '@shared/utils/password.util';

/**
 * UpdateUserService
 *
 * Use case: Update existing user and person information.
 *
 * @implements execute
 */
@Injectable()
export class UpdateUserService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Person)
    private readonly personRepo: Repository<Person>,
  ) {}

  async execute(id: string, data: UpdateUserDto | Partial<User>) {
    const existing = await this.userRepo.findOne({
      where: { id },
      relations: ['person'],
    });
    if (!existing) {
      throw new NotFoundException('User not found');
    }

    if ((data as UpdateUserDto).person) {
      const info = (data as UpdateUserDto).person!;
      if (existing.person) {
        Object.assign(existing.person, info);
        await this.personRepo.save(existing.person);
      } else {
        const newPerson = this.personRepo.create(info as Person);
        await this.personRepo.save(newPerson);
        existing.person = newPerson;
      }
      delete (data as { person?: unknown }).person;
    }

    const newPassword = (data as { pass?: string }).pass;
    Object.assign(existing, data, newPassword ? { pass: await hashPassword(newPassword) } : {});
    return this.userRepo.save(existing);
  }
}
