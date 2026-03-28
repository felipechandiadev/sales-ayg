import { Injectable } from '@nestjs/common';
import { CategoryReadService } from './category-read.service';
import { CategoryWriteService } from './category-write.service';

@Injectable()
export class CategoryService {
  constructor(
    private readonly read: CategoryReadService,
    private readonly write: CategoryWriteService,
  ) {}

  // Read
  findAll(includeInactive: boolean = false) {
    return this.read.findAll(includeInactive);
  }

  findById(id: string) {
    return this.read.findById(id);
  }

  search(query: string, includeInactive: boolean = false) {
    return this.read.search(query, includeInactive);
  }

  // Write
  create(createDto: any) {
    return this.write.create(createDto);
  }

  update(id: string, updateDto: any) {
    return this.write.update(id, updateDto);
  }

  remove(id: string) {
    return this.write.remove(id);
  }

  hardDelete(id: string) {
    return this.write.hardDelete(id);
  }
}
