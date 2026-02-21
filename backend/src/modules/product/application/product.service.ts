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
                active: true,
            } as Partial<Product>);

            return await this.productRepo.save(product);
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
            relations: ['unit'],
        });
    }

    async findOne(id: string): Promise<Product> {
        const product = await this.productRepo.findOne({
            where: { id },
            relations: ['unit'],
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
        const product = await this.findOne(id);

        // Verificar que la unidad exista si se proporciona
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

        // Actualizar campos
        Object.assign(product, updateDto);

        try {
            return await this.productRepo.save(product);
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
