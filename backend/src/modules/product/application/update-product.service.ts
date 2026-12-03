import type { UploadedImage } from '../domain/uploaded-image';
import { Logger, Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, QueryFailedError } from 'typeorm';
import { Product } from '../domain/product.entity';
import { UpdateProductDto } from './dto/update-product.dto';
import { Unit } from '../../unit/domain/unit.entity';
import { MediaService } from '../../media/application/media.service';

const logger = new Logger('UpdateProductService');

/**
 * UpdateProductService
 *
 * Use case: Update product details with optional image replacement.
 * Validates unit reference, handles image deletion and upload, manages category assignment.
 *
 * @implements execute
 */
@Injectable()
export class UpdateProductService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepo: Repository<Product>,
    @InjectRepository(Unit)
    private readonly unitRepo: Repository<Unit>,
    private readonly mediaService: MediaService,
  ) {}

  async execute(id: string, updateDto: UpdateProductDto, imageFile?: UploadedImage): Promise<Product> {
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
        product.category = { id: updateDto.categoryId } as Product['category'];
      } else {
        product.category = null as unknown as Product['category'];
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
}
