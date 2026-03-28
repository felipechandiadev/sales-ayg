import { Injectable } from '@nestjs/common';
import { PersonReadService } from './person-read.service';
import { PersonWriteService } from './person-write.service';

@Injectable()
export class PersonService {
  constructor(
    private readonly read: PersonReadService,
    private readonly write: PersonWriteService,
  ) {}

  // Write
  create(data: any) {
    return this.write.create(data);
  }

  update(id: string, data: any) {
    return this.write.update(id, data);
  }

  remove(id: string) {
    return this.write.remove(id);
  }

  // Read
  findAll() {
    return this.read.findAll();
  }

  findOne(id: string) {
    return this.read.findOne(id);
  }
}
