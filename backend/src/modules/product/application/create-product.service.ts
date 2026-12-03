import type { UploadedImage } from '../domain/uploaded-image';
import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, QueryFailedError } from 'typeorm';
import { Product } from '../domain/product.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { Unit } from '../../unit/domain/unit.entity';
import { MediaService } from '../../media/application/media.service';
import { BadRequestException } from '@nestjs/common';

/**
 * CreateProductService
 *
 * Use case: Create a new product with optional image upload.
 * Validates unique product name, verifies unit exists, handles image upload.
 *
 * @implements execute
 */
@Injectable()
export class CreateProductService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepo: Repository<Product>,
    @InjectRepository(Unit)
    private readonly unitRepo: Repository<Unit>,
    private readonly mediaService: MediaService,
  ) {}

  async execute(createDto: CreateProductDto, imageFile?: UploadedImage): Promise<Product> {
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
}
