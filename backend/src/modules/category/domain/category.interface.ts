import { Category } from './category.entity';

export interface ICategoryRepository {
  create(category: Partial<Category>): Promise<Category>;
  findAll(includeInactive?: boolean): Promise<Category[]>;
  findById(id: string): Promise<Category | null>;
  findByName(name: string): Promise<Category | null>;
  update(id: string, category: Partial<Category>): Promise<Category>;
  delete(id: string): Promise<void>;
  search(query: string, includeInactive?: boolean): Promise<Category[]>;
}
