import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../domain/user.entity';
import { Person } from '../../person/domain/person.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private readonly repo: Repository<User>,
    @InjectRepository(Person)
    private readonly personRepo: Repository<Person>,
  ) {}

  async create(data: CreateUserDto | Partial<User>) {
    let personEntity: Person | undefined;
    if ((data as CreateUserDto).person) {
      const info = (data as CreateUserDto).person!;
      personEntity = this.personRepo.create({
        firstName: info.firstName,
        lastName: info.lastName,
        documentType: info.documentType,
        documentNumber: info.documentNumber,
        phone: info.phone,
      });
      await this.personRepo.save(personEntity);
      (data as any).person = undefined;
      (data as any).personId = personEntity.id;
    }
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
    // handle person info if provided
    if ((data as UpdateUserDto).person) {
      const info = (data as UpdateUserDto).person!;
      if (existing.person) {
        Object.assign(existing.person, info);
        await this.personRepo.save(existing.person);
      } else {
        const newPerson = this.personRepo.create(info as any);
        await this.personRepo.save(newPerson);
        existing.person = newPerson;
      }
      delete (data as any).person;
    }
    Object.assign(existing, data);
    return this.repo.save(existing);
  }

  remove(id: string) {
    return this.repo.delete(id);
  }
}
