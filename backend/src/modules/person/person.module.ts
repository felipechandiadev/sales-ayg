import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Person } from './domain/person.entity';
import { PersonRepository } from './infrastructure/person.repository';
import { PersonController } from './presentation/person.controller';
import { CreatePersonService } from './application/create-person.service';
import { UpdatePersonService } from './application/update-person.service';
import { DeletePersonService } from './application/delete-person.service';
import { ListPersonsService } from './application/list-persons.service';
import { GetPersonByIdService } from './application/get-person-by-id.service';

@Module({
  imports: [TypeOrmModule.forFeature([Person])],
  controllers: [PersonController],
  providers: [
    PersonRepository,
    CreatePersonService,
    UpdatePersonService,
    DeletePersonService,
    ListPersonsService,
    GetPersonByIdService,
  ],
  exports: [
    CreatePersonService,
    UpdatePersonService,
    DeletePersonService,
    ListPersonsService,
    GetPersonByIdService,
  ],
})
export class PersonModule {}
