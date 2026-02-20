import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { PersonService } from '../application/person.service';
import { CreatePersonDto } from '../application/dto/create-person.dto';
import { UpdatePersonDto } from '../application/dto/update-person.dto';

@Controller('persons')
export class PersonController {
  constructor(private readonly svc: PersonService) {}

  @Post()
  create(@Body() data: CreatePersonDto) {
    return this.svc.create(data);
  }

  @Get()
  findAll() {
    return this.svc.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.svc.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: UpdatePersonDto) {
    return this.svc.update(id, data);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.svc.remove(id);
  }
}
