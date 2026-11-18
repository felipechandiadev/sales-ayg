import {
  Injectable,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, UserRole } from '../domain/user.entity';
import { Person } from '../../person/domain/person.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { CreateSellerService } from '../../seller/application/create-seller.service';
import { hashPassword } from '@shared/utils/password.util';

/**
 * CreateUserService
 *
 * Use case: Create a new user with associated person.
 * If role is SELLER, auto-creates seller record.
 *
 * @implements execute
 */
@Injectable()
export class CreateUserService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Person)
    private readonly personRepo: Repository<Person>,
    private readonly createSellerService: CreateSellerService,
  ) {}

  async execute(data: CreateUserDto | Partial<User>) {
    const dto = data as CreateUserDto;

    if (!dto.person) {
      throw new BadRequestException(
        'Se requiere información de persona para crear un usuario',
      );
    }

    if (dto.person.documentNumber) {
      const existing = await this.personRepo.findOne({
        where: { documentNumber: dto.person.documentNumber } as any,
      });
      if (existing) {
        throw new ConflictException(
          `La persona con documento ${dto.person.documentNumber} ya existe`,
        );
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

    const ent = this.userRepo.create({
      userName: dto.userName,
      pass: await hashPassword(dto.pass),
      mail: dto.mail,
      rol: dto.rol,
      person: personEntity,
    });

    const savedUser = await this.userRepo.save(ent);

    if (savedUser.rol === UserRole.SELLER) {
      await this.createSellerService.execute(savedUser);
    }

    // La respuesta no incluye la contraseña (ni su hash).
    const { pass: _omitted, ...safeUser } = savedUser;
    return safeUser as typeof savedUser;
  }
}
