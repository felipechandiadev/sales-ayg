import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, UserRole } from '../domain/user.entity';
import { Person } from '../../person/domain/person.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { SellerService } from '../../seller/application/seller.service';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private readonly repo: Repository<User>,
    @InjectRepository(Person)
    private readonly personRepo: Repository<Person>,
    private readonly sellerService: SellerService,
  ) {}

  async create(data: CreateUserDto | Partial<User>) {
    // always create a new person when creating a user
    const dto = data as CreateUserDto;

    if (!dto.person) {
      // this should never happen in normal operation, but fail early
      throw new BadRequestException('Se requiere información de persona para crear un usuario');
    }

    // check DNI uniqueness
    if (dto.person.documentNumber) {
      const existing = await this.personRepo.findOne({
        where: { documentNumber: dto.person.documentNumber } as any,
      });
      if (existing) {
        // alert about duplicate document number
        // use ConflictException from Nest
        throw new ConflictException(
          `La persona con documento ${dto.person.documentNumber} ya existe`,
        );
      }
    }

    // create and save person record
    const personEntity = this.personRepo.create({
      firstName: dto.person.firstName,
      lastName: dto.person.lastName,
      documentType: dto.person.documentType,
      documentNumber: dto.person.documentNumber,
      phone: dto.person.phone,
    });
    await this.personRepo.save(personEntity);

    // prepare user payload - attach the person relation explicitly so TypeORM
    // sets the foreign key correctly. using personId alone can be ignored since
    // the User entity doesn't declare that property.
    const ent = this.repo.create({
      userName: dto.userName,
      pass: dto.pass,
      mail: dto.mail,
      rol: dto.rol,
      person: personEntity, // associate relation directly
    });

    const savedUser = await this.repo.save(ent);

    if (savedUser.rol === UserRole.SELLER) {
      await this.sellerService.createSeller(savedUser);
    }

    return savedUser;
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
        // cast info to Person so TypeORM returns a Person rather than Person[]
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
