import { Injectable, Logger, Inject, forwardRef } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { NotificationService } from '../notification.service';
import { NotificationType } from '../dto/create-notification.dto';
import { NotificationGateway } from '../../presentation/notification.gateway';

/**
 * Listener para evento de venta confirmada
 * Se dispara cuando una nota de venta se convierte exitosamente a venta confirmada
 * 
 * Notifica al vendedor que su nota de venta fue transformada a venta confirmada
 * y envía la notificación en tiempo real a través de WebSocket
 */
@Injectable()
export class SaleConfirmedListener {
  private readonly logger = new Logger('SaleConfirmedListener');

  constructor(
    private readonly notificationService: NotificationService,
    @Inject(forwardRef(() => NotificationGateway))
    private readonly notificationGateway: NotificationGateway,
  ) {}

  @OnEvent('sale.confirmed')
  async handleSaleConfirmed(payload: {
    userId: string;
    saleId: string;
    documentNumber: string;
    customerName: string;
    amount: number;
    originalDocumentNumber: string;
  }) {
    try {
      this.logger.log('[handleSaleConfirmed] Procesando evento de venta confirmada', {
        userId: payload.userId,
        saleId: payload.saleId,
        documentNumber: payload.documentNumber,
      });

      const message = `Tu nota de venta ${payload.originalDocumentNumber} ha sido convertida a venta confirmada ${payload.documentNumber} por $${payload.amount.toLocaleString('es-CL')} con cliente ${payload.customerName}`;
      
      // Crear notificación en la base de datos
      const notification = await this.notificationService.create({
        userId: payload.userId,
        type: NotificationType.TRANSACTION_CONFIRMED,
        title: '✅ Venta Confirmada',
        message,
        priority: 'HIGH',
        channels: {
          web: true,
          mobile: false,
          email: false,
        },
        metadata: {
          saleId: payload.saleId,
          documentNumber: payload.documentNumber,
          originalDocumentNumber: payload.originalDocumentNumber,
          customerName: payload.customerName,
          amount: payload.amount,
          action: `/sales/${payload.saleId}`,  // Link directo a la venta en web-admin
        },
      });

      this.logger.log('[handleSaleConfirmed] Notificación guardada en BD', {
        notificationId: notification.id,
        userId: payload.userId,
        title: notification.title,
      });

      // Enviar notificación en tiempo real a través de WebSocket
      try {
        await this.notificationGateway.sendNotificationToUser(payload.userId, notification);
        this.logger.log('[handleSaleConfirmed] Notificación enviada por WebSocket', {
          userId: payload.userId,
          notificationId: notification.id,
        });

        // Actualizar contador de no leídas
        await this.notificationGateway.broadcastNotificationCount(payload.userId);
        this.logger.log('[handleSaleConfirmed] Contador de no leídas actualizado', {
          userId: payload.userId,
        });
      } catch (wsError) {
        this.logger.warn('[handleSaleConfirmed] Fallo al enviar por WebSocket (pero notificación está guardada)', {
          error: wsError instanceof Error ? wsError.message : String(wsError),
          userId: payload.userId,
        });
        // No lanzar error aquí porque la notificación ya fue guardada en BD
      }

      this.logger.log('[handleSaleConfirmed] Evento completado exitosamente', {
        notificationId: notification.id,
        userId: payload.userId,
      });
    } catch (error) {
      this.logger.error('[handleSaleConfirmed] Error procesando evento', {
        error: error instanceof Error ? error.message : String(error),
        userId: payload.userId,
        saleId: payload.saleId,
        stack: error instanceof Error ? error.stack : undefined,
      });
    }
  }
}
