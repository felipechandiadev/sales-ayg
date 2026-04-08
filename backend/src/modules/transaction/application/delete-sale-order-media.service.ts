import { Injectable, NotFoundException } from '@nestjs/common';
import { MediaRepository } from '../../media/infrastructure/media.repository';

/**
 * Use Case: Desasociar (soft delete) archivo de una nota de venta
 * - Valida que el archivo existe
 * - Realiza soft delete
 */
@Injectable()
export class DeleteSaleOrderMediaService {
  constructor(private readonly mediaRepository: MediaRepository) {}

  async execute(mediaId: string): Promise<void> {
    const media = await this.mediaRepository.findOne({
      where: { id: mediaId },
    });
    if (!media) {
      throw new NotFoundException('Media not found');
    }

    // Soft delete
    await this.mediaRepository.softDelete(mediaId);
  }
}
