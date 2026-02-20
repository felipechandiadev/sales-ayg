import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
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
        // Verificar que la unidad existe
        const unit = await this.unitRepo.findOne({ where: { id: createDto.unitId } });
        if (!unit) {
            throw new NotFoundException('Unidad de medida no encontrada');
        }

        // Verificar que el SKU sea único
        const existingSku = await this.productRepo.findOne({
            where: { sku: createDto.sku },
        });
        if (existingSku) {
            throw new BadRequestException('El SKU ya existe');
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
        const product = this.productRepo.create({
            ...createDto,
            unit,
            imageUrl: imageData.url,
            imageKey: imageData.key,
        } as Partial<Product>);

        return await this.productRepo.save(product);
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

        return await this.productRepo.save(product);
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
