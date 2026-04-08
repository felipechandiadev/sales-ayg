import { IsUUID, IsOptional, IsString } from 'class-validator';

/**
 * DTO para adjuntar archivo multimedia a una nota de venta existente
 */
export class AttachMediaToSaleOrderDto {
  /**
   * UUID del archivo ya subido (desde /media/upload)
   */
  @IsUUID()
  mediaId!: string;

  /**
   * UUID de la nota de venta
   */
  @IsUUID()
  saleOrderId!: string;

  /**
   * Descripción opcional del archivo
   * Ej: "Foto del cliente", "Documento de autorización"
   */
  @IsString()
  @IsOptional()
  description?: string;
}
