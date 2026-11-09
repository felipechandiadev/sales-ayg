import { Injectable, ConflictException, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, UserRole } from '../domain/user.entity';
import { Person } from '../../person/domain/person.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { CreateSellerService } from '../../seller/application/create-seller.service';
import { hashPassword } from '@shared/utils/password.util';

@Injectable()
export class UserWriteService {
  constructor(
    @InjectRepository(User)
    private readonly repo: Repository<User>,
    @InjectRepository(Person)
    private readonly personRepo: Repository<Person>,
    private readonly createSellerService: CreateSellerService,
  ) {}

  async create(data: CreateUserDto | Partial<User>) {
    const dto = data as CreateUserDto;

    if (!dto.person) {
      throw new BadRequestException('Se requiere información de persona para crear un usuario');
    }

    if (dto.person.documentNumber) {
      const existing = await this.personRepo.findOne({ where: { documentNumber: dto.person.documentNumber } as any });
      if (existing) {
        throw new ConflictException(`La persona con documento ${dto.person.documentNumber} ya existe`);
      }
    }

    const personEntity = this.personRepo.create({
      firstName: dto.person.firstName,
      lastName: dto.person.lastName,
      documentType: dto.person.documentType,
      documentNumber: dto.person.documentNumber,
      phone: dto.person.phone,
    });
    await this.personRepo.save(personEntity);

    const ent = this.repo.create({
      userName: dto.userName,
      pass: await hashPassword(dto.pass),
      mail: dto.mail,
      rol: dto.rol,
      person: personEntity,
    });

    const savedUser = await this.repo.save(ent);

    if (savedUser.rol === UserRole.SELLER) {
      await this.createSellerService.execute(savedUser);
    }

    return savedUser;
  }

  async update(id: string, data: UpdateUserDto | Partial<User>) {
    const existing = await this.repo.findOne({ where: { id } as any, relations: ['person'] });
    if (!existing) throw new NotFoundException('User not found');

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
      delete (data as any).person;
    }

    Object.assign(existing, data);
    return this.repo.save(existing);
  }

  remove(id: string) {
    return this.repo.delete(id);
  }
}
