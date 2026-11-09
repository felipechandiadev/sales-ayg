import { Logger, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from '../domain/product.entity';
import { MediaService } from '../../media/application/media.service';

const logger = new Logger('RemoveProductService');

/**
 * RemoveProductService
 *
 * Use case: Soft delete a product and remove associated images.
 * Maintains data integrity by soft deleting product record.
 *
 * @implements execute
 */
@Injectable()
export class RemoveProductService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepo: Repository<Product>,
    private readonly mediaService: MediaService,
  ) {}

  async execute(id: string): Promise<void> {
    const product = await this.productRepo.findOne({ where: { id } });
    if (!product) {
      throw new NotFoundException('Producto no encontrado');
    }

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
}
