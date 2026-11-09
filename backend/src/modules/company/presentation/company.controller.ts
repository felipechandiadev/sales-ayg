import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { Company } from '../domain/company.entity';
import { CreateCompanyService } from '../application/create-company.service';
import { UpdateCompanyService } from '../application/update-company.service';
import { DeleteCompanyService } from '../application/delete-company.service';
import { ListCompaniesService } from '../application/list-companies.service';
import { GetCompanyByIdService } from '../application/get-company-by-id.service';
import { Roles } from '@shared/decorators/roles.decorator';
import { UserRole } from '@modules/user/domain/user.entity';

@Controller('companies')
@Roles(UserRole.ADMIN)
export class CompanyController {
  constructor(
    private readonly createCompanyService: CreateCompanyService,
    private readonly updateCompanyService: UpdateCompanyService,
    private readonly deleteCompanyService: DeleteCompanyService,
    private readonly listCompaniesService: ListCompaniesService,
    private readonly getCompanyByIdService: GetCompanyByIdService,
  ) {}

  @Post()
  create(@Body() data: Partial<Company>) {
    return this.createCompanyService.execute(data);
  }

  @Get()
  findAll() {
    return this.listCompaniesService.execute();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.getCompanyByIdService.execute(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<Company>) {
    return this.updateCompanyService.execute(id, data);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.deleteCompanyService.execute(id);
  }
}
