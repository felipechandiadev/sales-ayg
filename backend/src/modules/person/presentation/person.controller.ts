import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { CreatePersonDto } from '../application/dto/create-person.dto';
import { UpdatePersonDto } from '../application/dto/update-person.dto';
import { CreatePersonService } from '../application/create-person.service';
import { UpdatePersonService } from '../application/update-person.service';
import { DeletePersonService } from '../application/delete-person.service';
import { ListPersonsService } from '../application/list-persons.service';
import { GetPersonByIdService } from '../application/get-person-by-id.service';
import { Roles } from '@shared/decorators/roles.decorator';
import { UserRole } from '@modules/user/domain/user.entity';

@Controller('persons')
@Roles(UserRole.ADMIN)
export class PersonController {
  constructor(
    private readonly createPersonService: CreatePersonService,
    private readonly updatePersonService: UpdatePersonService,
    private readonly deletePersonService: DeletePersonService,
    private readonly listPersonsService: ListPersonsService,
    private readonly getPersonByIdService: GetPersonByIdService,
  ) {}

  @Post()
  create(@Body() data: CreatePersonDto) {
    return this.createPersonService.execute(data);
  }

  @Get()
  findAll() {
    return this.listPersonsService.execute();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.getPersonByIdService.execute(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: UpdatePersonDto) {
    return this.updatePersonService.execute(id, data);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.deletePersonService.execute(id);
  }
}
