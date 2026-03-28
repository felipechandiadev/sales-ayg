import { Injectable } from '@nestjs/common';
import { UserReadService } from './user-read.service';
import { UserWriteService } from './user-write.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UserService {
  constructor(
    private readonly read: UserReadService,
    private readonly write: UserWriteService,
  ) {}

  create(data: CreateUserDto | Partial<any>) {
    return this.write.create(data as any);
  }

  findAll() {
    return this.read.findAll();
  }

  findOne(id: string) {
    return this.read.findOne(id);
  }

  update(id: string, data: UpdateUserDto | Partial<any>) {
    return this.write.update(id, data as any);
  }

  remove(id: string) {
    return this.write.remove(id);
  }
}
