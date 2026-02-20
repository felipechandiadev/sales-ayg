import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { CompanyService } from '../application/company.service';
import { Company } from '../domain/company.entity';

@Controller('companies')
export class CompanyController {
  constructor(private readonly svc: CompanyService) {}

  @Post()
  create(@Body() data: Partial<Company>) {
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
  update(@Param('id') id: string, @Body() data: Partial<Company>) {
    return this.svc.update(id, data);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.svc.remove(id);
  }
}
