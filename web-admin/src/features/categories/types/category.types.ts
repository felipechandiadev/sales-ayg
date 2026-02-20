export interface Category {
  id: string;
  name: string;
  description?: string;
  isActive: boolean;
  parentId?: string;
  resultCenterId?: string;
  parent?: Category;
  children?: Category[];
  createdAt?: string;
  updatedAt?: string;
  imagePath?: string; // Added property
}

export interface CreateCategoryDTO {
  name: string;
  description?: string;
  isActive?: boolean;
  parentId?: string;
  resultCenterId?: string;
}

export interface UpdateCategoryDTO {
  id: string;
  name?: string;
  description?: string;
  isActive?: boolean;
  parentId?: string;
  resultCenterId?: string;
}
