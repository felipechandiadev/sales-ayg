'use client';

import { useState } from 'react';
import { Badge } from '@felipechandiadev/ui';
import { IconButton } from '@felipechandiadev/ui';
import DeleteCategoryDialog from './DeleteCategoryDialog';
import UpdateCategoryDialog from './UpdateCategoryDialog';
import { Category } from '../types/category.types';

interface CategoryCardProps {
  category: Category;
  allCategories: Category[];
  dataTestId?: string;
}

export default function CategoryCard({ category, allCategories, dataTestId }: CategoryCardProps) {
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [openUpdateDialog, setOpenUpdateDialog] = useState(false);

  // Get parent category name if exists
  const parentCategory = category.parentId
    ? allCategories.find((c) => c.id === category.parentId)
    : null;

  return (
    <>
      <article
        className="border border-neutral-200 bg-white rounded-lg shadow-sm p-2 flex flex-col justify-between min-w-[260px]"
        data-test-id={dataTestId}
      >
        {/* Content */}
        <div>
          <div className="flex items-center justify-center gap-2 mb-2">
            <h3 className="text-lg font-semibold text-foreground">
              {category.name}
            </h3>
            {parentCategory && (
              <Badge variant="secondary" className="text-xs">
                {parentCategory.name}
              </Badge>
            )}
          </div>

          {category.description && (
            <p className="text-sm text-neutral-600 mb-2 text-center">
              {category.description}
            </p>
          )}
        </div>

        {/* Acción */}
        <div className="flex justify-end items-center gap-1 pt-2 border-t border-neutral-100">
          <IconButton
            icon="Pencil" ariaLabel="Editar categoría"
            variant="basicSecondary"
            size="sm"
            title="Editar categoría"
            onClick={() => setOpenUpdateDialog(true)}
            data-test-id={`${dataTestId}-edit`}
          />
          <IconButton
            icon="Trash2" ariaLabel="Eliminar categoría"
            variant="basicSecondary"
            size="sm"
            title="Eliminar categoría"
            onClick={() => setOpenDeleteDialog(true)}
            data-test-id={`${dataTestId}-delete`}
          />
        </div>
      </article>

      {/* Delete and Update Dialogs */}
      <DeleteCategoryDialog
        open={openDeleteDialog}
        onClose={() => setOpenDeleteDialog(false)}
        category={category}
      />
      <UpdateCategoryDialog
        open={openUpdateDialog}
        onClose={() => setOpenUpdateDialog(false)}
        category={category}
        allCategories={allCategories}
      />
    </>
  );
}
