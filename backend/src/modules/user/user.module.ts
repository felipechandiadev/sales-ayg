import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './domain/user.entity';
import { Person } from '../person/domain/person.entity';
import { UserService } from './application/user.service';
import { UserRepository } from './infrastructure/user.repository';
import { UserController } from './presentation/user.controller';
import { SellerModule } from '../seller/seller.module';

@Module({
  imports: [TypeOrmModule.forFeature([User, Person]), SellerModule],
  controllers: [UserController],
  providers: [UserService, UserRepository],
  exports: [UserService, UserRepository],
})
export class UserModule {}
