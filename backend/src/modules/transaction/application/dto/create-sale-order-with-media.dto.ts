import { IsUUID, IsOptional, IsArray } from 'class-validator';
import { CreateSaleOrderDto } from './create-sale-order.dto';

/**
 * DTO extendido para crear nota de venta CON archivos multimedia adjuntos
 * Extiende CreateSaleOrderDto para reutilizar validaciones de nota de venta
 */
export class CreateSaleOrderWithMediaDto extends CreateSaleOrderDto {
  /**
   * Array de UUIDs de archivos ya subidos
   * Ej: ["uuid-1", "uuid-2"]
   */
  @IsUUID('4', { each: true })
  @IsArray()
  @IsOptional()
  mediaIds?: string[];
}
