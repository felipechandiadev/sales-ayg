import { Audit } from '@modules/audit/application/audit.decorator';
import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { CreateUserService } from '../application/create-user.service';
import { UpdateUserService } from '../application/update-user.service';
import { ListUsersService } from '../application/list-users.service';
import { GetUserByIdService } from '../application/get-user-by-id.service';
import { DeleteUserService } from '../application/delete-user.service';
import { CreateUserDto } from '../application/dto/create-user.dto';
import { UpdateUserDto } from '../application/dto/update-user.dto';
import { Roles } from '@shared/decorators/roles.decorator';
import { UserRole } from '@modules/user/domain/user.entity';

@Controller('users')
@Roles(UserRole.ADMIN)
export class UserController {
  constructor(
    private readonly createUserService: CreateUserService,
    private readonly updateUserService: UpdateUserService,
    private readonly listUsersService: ListUsersService,
    private readonly getUserByIdService: GetUserByIdService,
    private readonly deleteUserService: DeleteUserService,
  ) {}

  @Audit({ action: 'user.create', entityType: 'User', fields: ['userName', 'mail', 'rol'] })
  @Post()
  create(@Body() data: CreateUserDto) {
    return this.createUserService.execute(data);
  }

  @Get()
  findAll() {
    return this.listUsersService.execute();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.getUserByIdService.execute(id);
  }

  @Audit({ action: 'user.update', entityType: 'User', fields: ['userName', 'mail', 'rol'] })
  @Patch(':id')
  update(@Param('id') id: string, @Body() data: UpdateUserDto) {
    return this.updateUserService.execute(id, data);
  }

  @Audit({ action: 'user.delete', entityType: 'User' })
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.deleteUserService.execute(id);
  }
}
