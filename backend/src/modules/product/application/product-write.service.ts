import { Logger, Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, QueryFailedError } from 'typeorm';
import { Product } from '../domain/product.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { MediaService } from '../../media/application/media.service';
import { Unit } from '../../unit/domain/unit.entity';

const logger = new Logger('ProductWriteService');

@Injectable()
export class ProductWriteService {
    constructor(
        @InjectRepository(Product)
        private readonly productRepo: Repository<Product>,
        @InjectRepository(Unit)
        private readonly unitRepo: Repository<Unit>,
        private readonly mediaService: MediaService,
    ) {}

    private async loadProductOrFail(id: string): Promise<Product> {
        const product = await this.productRepo.findOne({ where: { id } });
        if (!product) {
            throw new NotFoundException('Producto no encontrado');
        }
        return product;
    }

    async create(createDto: CreateProductDto, imageFile?: { buffer: Buffer; originalname: string; mimetype: string; size: number; filename?: string }): Promise<Product> {
        const existingName = await this.productRepo.findOne({ where: { name: createDto.name } });
        if (existingName) {
            throw new ConflictException(`Ya existe un producto con el nombre "${createDto.name}"`);
        }

        const unit = await this.unitRepo.findOne({ where: { id: createDto.unitId } });
        if (!unit) {
            throw new NotFoundException('La unidad de medida no existe');
        }

        let product: Product;
        try {
            product = this.productRepo.create({
                name: createDto.name,
                description: createDto.description,
                price: createDto.price,
                unitId: createDto.unitId,
                categoryId: createDto.categoryId,
                barcode: (createDto as any).barcode ?? null,
                active: true,
            } as Partial<Product>);

            product = await this.productRepo.save(product);
        } catch (error) {
            if (error instanceof QueryFailedError) {
                if (error.driverError?.code === 'ER_DUP_ENTRY' || error.message.includes('Duplicate entry')) {
                    throw new ConflictException(`Ya existe un producto con el nombre "${createDto.name}"`);
                }
            }
            throw error;
        }

        if (imageFile) {
            try {
                await this.mediaService.uploadFile(imageFile, {
                    entityType: 'product',
                    entityId: product.id,
                });
            } catch (error) {
                throw new BadRequestException('Error al subir la imagen: ' + (error as Error).message);
            }
        }

        const created = await this.productRepo.findOne({ where: { id: product.id }, relations: ['unit', 'category'] });
        if (!created) throw new NotFoundException('Producto no encontrado después de crear');
        return created;
    }

    async update(id: string, updateDto: UpdateProductDto, imageFile?: { buffer: Buffer; originalname: string; mimetype: string; size: number; filename?: string }): Promise<Product> {
        const product = await this.productRepo.findOne({ where: { id }, relations: ['unit', 'category'] });
        if (!product) {
            throw new NotFoundException('Producto no encontrado');
        }

        if (updateDto.unitId) {
            const unit = await this.unitRepo.findOne({ where: { id: updateDto.unitId } });
            if (!unit) {
                throw new NotFoundException('La unidad de medida no existe');
            }
        }

        if (imageFile) {
            try {
                const previousImages = await this.mediaService.findByEntity('product', product.id);
                for (const image of previousImages) {
                    await this.mediaService.delete(image.id);
                }
            } catch (error) {
                logger.error('Error al eliminar imágenes anteriores:', error);
            }

            try {
                await this.mediaService.uploadFile(imageFile, {
                    entityType: 'product',
                    entityId: product.id,
                });
            } catch (error) {
                throw new BadRequestException('Error al subir la imagen: ' + (error as Error).message);
            }
        }

        if ('categoryId' in updateDto && updateDto.categoryId === '') {
            updateDto.categoryId = null;
        }
        if ('description' in updateDto && updateDto.description === '') {
            updateDto.description = null;
        }

        if ('categoryId' in updateDto) {
            if (updateDto.categoryId) {
                product.category = { id: updateDto.categoryId } as any;
            } else {
                product.category = null as any;
            }
        }

        Object.assign(product, updateDto);

        try {
            const saved = await this.productRepo.save(product);
            const reloaded = await this.productRepo.findOne({ where: { id: saved.id }, relations: ['unit', 'category'] });
            if (!reloaded) throw new NotFoundException('Producto no encontrado después de actualizar');
            return reloaded;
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
        const product = await this.loadProductOrFail(id);

        try {
            const images = await this.mediaService.findByEntity('product', product.id);
            for (const image of images) {
                await this.mediaService.delete(image.id);
            }
        } catch (error) {
            logger.error('Error al eliminar imágenes del producto:', error);
        }

        await this.productRepo.softDelete(id);
    }

    async deleteHard(id: string): Promise<void> {
        const product = await this.loadProductOrFail(id);

        try {
            const images = await this.mediaService.findByEntity('product', product.id);
            for (const image of images) {
                await this.mediaService.delete(image.id);
            }
        } catch (error) {
            logger.error('Error al eliminar imágenes del producto:', error);
        }

        await this.productRepo.remove(product);
    }
}
