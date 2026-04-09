import { Injectable } from '@nestjs/common';
import { Media } from '../../media/domain/media.entity';
import { MediaRepository } from '../../media/infrastructure/media.repository';

/**
 * Use Case: Obtener todos los archivos adjuntos a una nota de venta o venta confirmada
 * - Busca media con entityType 'sale_order' (notas de venta)
 * - También busca media con entityType 'sale' (ventas confirmadas - convertidas)
 * - Filtra solo imágenes y PDFs
 * - Retorna array con URLs y metadata
 */
@Injectable()
export class GetSaleOrderMediaService {
  constructor(private readonly mediaRepository: MediaRepository) {}

  async execute(transactionId: string): Promise<Media[]> {
    // Obtener archivos asociados como 'sale_order' (notas de venta)
    const saleOrderMedia = await this.mediaRepository.findByEntity('sale_order', transactionId);
    
    // Obtener archivos asociados como 'sale' (ventas convertidas/confirmadas)
    const saleMedia = await this.mediaRepository.findByEntity('sale', transactionId);
    
    // Combinar ambos conjuntos
    const allMedia = [...saleOrderMedia, ...saleMedia];
    
    // Filtrar solo imágenes y PDFs
    return allMedia.filter(
      (m) =>
        m.mimeType?.startsWith('image/') || m.mimeType === 'application/pdf',
    );
  }
}

