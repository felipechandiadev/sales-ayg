import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transaction } from '../domain/transaction.entity';
import { Media } from '../../media/domain/media.entity';
import { MediaRepository } from '../../media/infrastructure/media.repository';
import { AttachMediaToSaleOrderDto } from './dto/attach-media-to-sale-order.dto';

/**
 * Use Case: Adjuntar archivo multimedia a una nota de venta existente
 * - Valida que exista la nota de venta
 * - Valida que exista el archivo
 * - Crea la asociación (actualiza Media.entityType + Media.entityId)
 * - Retorna lista de archivos adjuntos
 */
@Injectable()
export class AttachMediaToSaleOrderService {
  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepository: Repository<Transaction>,
    private readonly mediaRepository: MediaRepository,
  ) {}

  async execute(dto: AttachMediaToSaleOrderDto): Promise<Media[]> {
    // 1. Validar que la nota de venta existe
    const saleOrder = await this.transactionRepository.findOne({
      where: { id: dto.saleOrderId },
    });
    if (!saleOrder) {
      throw new NotFoundException('Sale order not found');
    }

    // 2. Validar que el archivo existe
    const media = await this.mediaRepository.findOne({
      where: { id: dto.mediaId },
    });
    if (!media) {
      throw new NotFoundException('Media file not found');
    }

    // 3. Actualizar asociación de media
    media.entityType = 'sale_order';
    media.entityId = dto.saleOrderId;
    if (dto.description) {
      media.metadata = {
        ...(media.metadata || {}),
        description: dto.description,
      };
    }
    await this.mediaRepository.save(media);

    // 4. Retornar todos los archivos de la nota
    return this.mediaRepository.findByEntity('sale_order', dto.saleOrderId);
  }
}
