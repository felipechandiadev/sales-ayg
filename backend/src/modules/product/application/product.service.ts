import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, QueryFailedError } from 'typeorm';
import { Product } from '../domain/product.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { StorageService } from '../../../shared/infrastructure/storage/storage.service';
import { Unit } from '../../unit/domain/unit.entity';

@Injectable()
export class ProductService {
    constructor(
        @InjectRepository(Product)
        private readonly productRepo: Repository<Product>,
        @InjectRepository(Unit)
        private readonly unitRepo: Repository<Unit>,
        private readonly storageService: StorageService,
    ) {}

    async create(
        createDto: CreateProductDto,
        imageFile?: any,
    ): Promise<Product> {
        // Verificar que el nombre sea único
        const existingName = await this.productRepo.findOne({
            where: { name: createDto.name },
        });
        if (existingName) {
            throw new ConflictException(`Ya existe un producto con el nombre "${createDto.name}"`);
        }

        // Verificar que la unidad exista
        const unit = await this.unitRepo.findOne({
            where: { id: createDto.unitId },
        });
        if (!unit) {
            throw new NotFoundException(`La unidad de medida no existe`);
        }

        let imageData: { url: string | null; key: string | null } = {
            url: null,
            key: null,
        };

        // Subir imagen a Cloudflare R2 si existe
        if (imageFile) {
            try {
                imageData = await this.storageService.uploadFile(
                    imageFile,
                    'products',
                );
            } catch (error) {
                throw new BadRequestException(
                    'Error al subir la imagen: ' + (error as Error).message,
                );
            }
        }

        // Crear y guardar producto
        try {
            const product = this.productRepo.create({
                name: createDto.name,
                description: createDto.description,
                price: createDto.price,
                unitId: createDto.unitId,
                categoryId: createDto.categoryId,
                imageUrl: imageData.url || null,
                imageKey: imageData.key || null,
                barcode: (createDto as any).barcode ?? null,
                active: true,
            } as Partial<Product>);

            const saved = await this.productRepo.save(product);
            // reload to include relations (unit + category)
            return this.findOne(saved.id);
        } catch (error) {
            if (error instanceof QueryFailedError) {
                if (error.driverError?.code === 'ER_DUP_ENTRY' || error.message.includes('Duplicate entry')) {
                    throw new ConflictException(`Ya existe un producto con el nombre "${createDto.name}"`);
                }
            }
            throw error;
        }
    }

    async findAll(): Promise<Product[]> {
        return this.productRepo.find({
            relations: ['unit', 'category'],
        });
    }

    async findByBarcode(barcode: string): Promise<Product | null> {
        return this.productRepo.findOne({
            where: { barcode, active: true },
            relations: ['unit', 'category'],
        });
    }

    async findOne(id: string): Promise<Product> {
        const product = await this.productRepo.findOne({
            where: { id },
            relations: ['unit', 'category'],
        });
        if (!product) {
            throw new NotFoundException('Producto no encontrado');
        }
        return product;
    }

    async update(
        id: string,
        updateDto: UpdateProductDto,
        imageFile?: any,
    ): Promise<Product> {
        // allow barcode update as well (updateDto may contain it)
        if ('barcode' in updateDto && updateDto.barcode !== undefined) {
            // nothing special to do here, repository.save will handle field
        }
        const product = await this.findOne(id);

        // Verificar que la unidad exista si se proporciona (null/undefined
        // means no change; we don't allow clearing the unit since every
        // product must have a unit)
        if (updateDto.unitId) {
            const unit = await this.unitRepo.findOne({
                where: { id: updateDto.unitId },
            });
            if (!unit) {
                throw new NotFoundException(`La unidad de medida no existe`);
            }
        }

        // Si hay una nueva imagen, eliminar la anterior y subir la nueva
        if (imageFile) {
            if (product.imageKey) {
                try {
                    await this.storageService.deleteFile(product.imageKey);
                } catch (error) {
                    console.error('Error al eliminar imagen anterior:', error);
                }
            }

            try {
                const imageData = await this.storageService.uploadFile(
                    imageFile,
                    'products',
                );
                product.imageUrl = imageData.url;
                product.imageKey = imageData.key;
            } catch (error) {
                throw new BadRequestException(
                    'Error al subir la imagen: ' + (error as Error).message,
                );
            }
        }

        // normalize empty-string markers from the client into real nulls so
        // that clearing a category or description works via the "allowClear"
        // selects.  when using multipart/form-data we receive '' for these
        // fields, which would otherwise fail UUID validation or simply be
        // ignored by Object.assign.  converting early avoids further
        // confusion.
        if ('categoryId' in updateDto && updateDto.categoryId === '') {
            updateDto.categoryId = null;
        }
        if ('description' in updateDto && updateDto.description === '') {
            updateDto.description = null;
        }

        // if the caller provided a new categoryId (including null) we must
        // update the relation object as well.  Otherwise `product.category`
        // remains the old entity and TypeORM will ignore the changed fk when
        // saving.  set a minimal stub object so the relationship is replaced.
        if ('categoryId' in updateDto) {
            if (updateDto.categoryId) {
                product.category = { id: updateDto.categoryId } as any;
            } else {
                product.category = null as any;
            }
        }

        // Actualizar campos
        Object.assign(product, updateDto);

        try {
            const saved = await this.productRepo.save(product);
            // reload to ensure relations are current
            return this.findOne(saved.id);
        } catch (error) {
            if (error instanceof QueryFailedError) {
                if (error.driverError?.code === 'ER_DUP_ENTRY' || error.message.includes('Duplicate entry')) {
                    if (updateDto.name) {
                        throw new ConflictException(`Ya existe un producto con el nombre "${updateDto.name}"`);
                    }
                    throw new ConflictException('El valor ya existe en la base de datos');
                }
            }
            throw error;
        }
    }

    async remove(id: string): Promise<void> {
        const product = await this.findOne(id);

        // Eliminar imagen de Cloudflare R2 si existe
        if (product.imageKey) {
            try {
                await this.storageService.deleteFile(product.imageKey);
            } catch (error) {
                console.error('Error al eliminar imagen:', error);
            }
        }

        // Soft delete
        await this.productRepo.softDelete(id);
    }

    async deleteHard(id: string): Promise<void> {
        const product = await this.findOne(id);

        // Eliminar imagen de Cloudflare R2 si existe
        if (product.imageKey) {
            try {
                await this.storageService.deleteFile(product.imageKey);
            } catch (error) {
                console.error('Error al eliminar imagen:', error);
            }
        }

        // Hard delete
        await this.productRepo.remove(product);
    }
}
