import { Injectable, Logger, Inject, forwardRef } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { NotificationService } from '../notification.service';
import { NotificationType } from '../dto/create-notification.dto';
import { NotificationGateway } from '../../presentation/notification.gateway';
import { UserRepository } from '../../../user/infrastructure/user.repository';

interface SettlementEvent {
  settlementId: string;
  documentNumber: string;
  sellerUserId: string;
  amount: number;
  reason?: string;
}

const money = (value: number) => `$${Math.round(value).toLocaleString('es-CL')}`;

/**
 * Avisos de la rendición de caja:
 * - el vendedor envía una rendición → se avisa a todos los administradores;
 * - el administrador la confirma o la rechaza → se avisa al vendedor.
 * Un fallo al notificar nunca debe afectar a la rendición: ya está guardada.
 */
@Injectable()
export class CashSettlementListener {
  private readonly logger = new Logger('CashSettlementListener');

  constructor(
    private readonly notificationService: NotificationService,
    private readonly userRepository: UserRepository,
    @Inject(forwardRef(() => NotificationGateway))
    private readonly gateway: NotificationGateway,
  ) {}

  @OnEvent('cash_settlement.created')
  async onCreated(event: SettlementEvent): Promise<void> {
    try {
      const admins = await this.userRepository.findAllAdmins();
      for (const admin of admins) {
        await this.notify(admin.id, {
          type: NotificationType.CASH_SETTLEMENT_SUBMITTED,
          title: 'Nueva rendición por revisar',
          message: `${event.documentNumber}: un vendedor rinde ${money(event.amount)}.`,
          priority: 'HIGH',
          action: '/admin/accounting/cash-settlements',
          event,
        });
      }
    } catch (error) {
      this.logger.error('Error al avisar a los administradores', error instanceof Error ? error.stack : String(error));
    }
  }

  @OnEvent('cash_settlement.confirmed')
  async onConfirmed(event: SettlementEvent): Promise<void> {
    await this.notifySeller(event, {
      type: NotificationType.CASH_SETTLEMENT_CONFIRMED,
      title: 'Rendición confirmada',
      message: `${event.documentNumber}: se confirmó la recepción de ${money(event.amount)}.`,
      priority: 'NORMAL',
    });
  }

  @OnEvent('cash_settlement.rejected')
  async onRejected(event: SettlementEvent): Promise<void> {
    await this.notifySeller(event, {
      type: NotificationType.CASH_SETTLEMENT_REJECTED,
      title: 'Rendición rechazada',
      message: `${event.documentNumber} fue rechazada${event.reason ? `: ${event.reason}` : ''}. Revisa tu saldo y vuelve a rendir.`,
      priority: 'HIGH',
    });
  }

  private async notifySeller(
    event: SettlementEvent,
    data: { type: NotificationType; title: string; message: string; priority: 'HIGH' | 'NORMAL' },
  ): Promise<void> {
    try {
      await this.notify(event.sellerUserId, { ...data, action: '/rendicion', event });
    } catch (error) {
      this.logger.error('Error al avisar al vendedor', error instanceof Error ? error.stack : String(error));
    }
  }

  private async notify(
    userId: string,
    data: {
      type: NotificationType;
      title: string;
      message: string;
      priority: 'HIGH' | 'NORMAL';
      action: string;
      event: SettlementEvent;
    },
  ): Promise<void> {
    const notification = await this.notificationService.create({
      userId,
      type: data.type,
      title: data.title,
      message: data.message,
      priority: data.priority,
      action: data.action,
      channels: { web: true, mobile: true, email: false },
      metadata: {
        settlementId: data.event.settlementId,
        documentNumber: data.event.documentNumber,
        amount: data.event.amount,
        action: data.action,
      },
    });
    try {
      await this.gateway.sendNotificationToUser(userId, notification);
      await this.gateway.broadcastNotificationCount(userId);
    } catch (wsError) {
      // La notificación ya está guardada; el usuario la verá al abrir la app.
      this.logger.warn(`No se pudo enviar por WebSocket a ${userId}: ${wsError instanceof Error ? wsError.message : wsError}`);
    }
  }
}
