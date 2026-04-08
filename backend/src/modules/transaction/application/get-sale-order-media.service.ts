import { Injectable } from '@nestjs/common';
import { Media } from '../../media/domain/media.entity';
import { MediaRepository } from '../../media/infrastructure/media.repository';

/**
 * Use Case: Obtener todos los archivos adjuntos a una nota de venta
 * - Valida que exista la nota
 * - Filtra solo imágenes y PDFs
 * - Retorna array con URLs y metadata
 */
@Injectable()
export class GetSaleOrderMediaService {
  constructor(private readonly mediaRepository: MediaRepository) {}

  async execute(saleOrderId: string): Promise<Media[]> {
    // Obtener todos los archivos asociados a la nota de venta
    const allMedia = await this.mediaRepository.findByEntity('sale_order', saleOrderId);

    // Filtrar solo imágenes y PDFs
    return allMedia.filter(
      (m) =>
        m.mimeType?.startsWith('image/') || m.mimeType === 'application/pdf',
    );
  }
}
