import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './domain/user.entity';
import { Person } from '../person/domain/person.entity';
import { CreateUserService } from './application/create-user.service';
import { UpdateUserService } from './application/update-user.service';
import { ListUsersService } from './application/list-users.service';
import { GetUserByIdService } from './application/get-user-by-id.service';
import { DeleteUserService } from './application/delete-user.service';
import { UserController } from './presentation/user.controller';
import { UserRepository } from './infrastructure/user.repository';
import { SellerModule } from '../seller/seller.module';

/**
 * UserModule
 *
 * Feature module for user management.
 * Implements Feature-Based DDD with individual services per use case.
 *
 * Services:
 * - CreateUserService
 * - UpdateUserService
 * - ListUsersService
 * - GetUserByIdService
 * - DeleteUserService
 */
@Module({
  imports: [TypeOrmModule.forFeature([User, Person]), SellerModule],
  controllers: [UserController],
  providers: [
    UserRepository,
    CreateUserService,
    UpdateUserService,
    ListUsersService,
    GetUserByIdService,
    DeleteUserService,
  ],
  exports: [
    UserRepository,
    CreateUserService,
    UpdateUserService,
    ListUsersService,
    GetUserByIdService,
    DeleteUserService,
  ],
})
export class UserModule {}
