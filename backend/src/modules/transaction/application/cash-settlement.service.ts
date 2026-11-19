import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { CashSettlement, CashSettlementStatus } from '../domain/cash-settlement.entity';
import { Transaction } from '../domain/transaction.entity';
import { User } from '../../user/domain/user.entity';
import { TransactionType, PaymentMethod } from '@shared/enums/transaction.enums';
import { DocumentNumberService } from './document-number.service';
import { lockRowById } from './row-locks';
import { CreateCashSettlementDto } from './dto/cash-settlement.dto';

/** Medios que el vendedor recibe en mano y debe entregar. Las transferencias van directo al banco. */
export const HAND_HELD_METHODS = [PaymentMethod.CASH, PaymentMethod.CHECK];

export interface CashBalance {
  /** Efectivo y cheques cobrados (histórico, sin anulados). */
  collected: number;
  /** Rendiciones ya confirmadas por el administrador. */
  confirmed: number;
  /** Rendiciones enviadas que esperan revisión (se descuentan para no rendir dos veces). */
  pending: number;
  /** Lo que el vendedor todavía tiene en su poder y puede rendir. */
  available: number;
  /** Todo lo cobrado este mes, con cualquier medio de pago (para "Recaudado del mes"). */
  collectedThisMonth: number;
}

@Injectable()
export class CashSettlementService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly documentNumbers: DocumentNumberService,
    private readonly events: EventEmitter2,
  ) {}

  /** Saldo de efectivo en poder de un vendedor. Acepta el manager para leerlo dentro de una transacción. */
  async getBalance(userId: string, manager: EntityManager = this.dataSource.manager): Promise<CashBalance> {
    const collectedRow = await manager
      .getRepository(Transaction)
      .createQueryBuilder('t')
      .select('COALESCE(SUM(t.amount), 0)', 'total')
      .where('t.type = :type', { type: TransactionType.CUSTOMER_PAYMENT })
      .andWhere('t."isVoided" = false')
      .andWhere('t."userId" = :userId', { userId })
      .andWhere('t."paymentMethod" IN (:...methods)', { methods: HAND_HELD_METHODS })
      .getRawOne<{ total: string }>();

    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    const monthRow = await manager
      .getRepository(Transaction)
      .createQueryBuilder('t')
      .select('COALESCE(SUM(t.amount), 0)', 'total')
      .where('t.type = :type', { type: TransactionType.CUSTOMER_PAYMENT })
      .andWhere('t."isVoided" = false')
      .andWhere('t."userId" = :userId', { userId })
      .andWhere('t."createdAt" >= :monthStart', { monthStart })
      .getRawOne<{ total: string }>();

    const settledRows = await manager
      .getRepository(CashSettlement)
      .createQueryBuilder('s')
      .select('s.status', 'status')
      .addSelect('COALESCE(SUM(s.amount), 0)', 'total')
      .where('s."sellerUserId" = :userId', { userId })
      .andWhere('s.status IN (:...statuses)', {
        statuses: [CashSettlementStatus.PENDING, CashSettlementStatus.CONFIRMED],
      })
      .groupBy('s.status')
      .getRawMany<{ status: CashSettlementStatus; total: string }>();

    const sumFor = (status: CashSettlementStatus) =>
      Number(settledRows.find((r) => r.status === status)?.total ?? 0);

    const collected = Number(collectedRow?.total ?? 0);
    const confirmed = sumFor(CashSettlementStatus.CONFIRMED);
    const pending = sumFor(CashSettlementStatus.PENDING);
    return {
      collected,
      confirmed,
      pending,
      available: Math.max(collected - confirmed - pending, 0),
      collectedThisMonth: Number(monthRow?.total ?? 0),
    };
  }

  async create(userId: string, dto: CreateCashSettlementDto): Promise<CashSettlement> {
    const saved = await this.dataSource.transaction(async (manager) => {
      // Serializa las rendiciones del mismo vendedor: dos envíos simultáneos no pueden rendir el mismo dinero.
      await lockRowById(manager, User, userId);

      const balance = await this.getBalance(userId, manager);
      if (balance.available <= 0) {
        throw new BadRequestException('No tienes efectivo ni cheques pendientes de rendir');
      }
      if (dto.amount > balance.available) {
        throw new BadRequestException(
          `No puedes rendir más de lo que tienes en poder (${balance.available}). Revisa el monto.`,
        );
      }
      const difference = balance.available - dto.amount;
      if (difference > 0 && !dto.notes?.trim()) {
        throw new BadRequestException('Si rindes menos de lo que tienes en poder, explica la diferencia en las notas');
      }

      const repo = manager.getRepository(CashSettlement);
      const documentNumber = await this.documentNumbers.next('LIQ', manager, CashSettlement);
      return repo.save(
        repo.create({
          documentNumber,
          sellerUserId: userId,
          amount: dto.amount,
          expectedAmount: balance.available,
          difference,
          status: CashSettlementStatus.PENDING,
          notes: dto.notes?.trim() || null,
          mediaIds: dto.mediaIds ?? null,
        }),
      );
    });

    this.events.emit('cash_settlement.created', {
      settlementId: saved.id,
      documentNumber: saved.documentNumber,
      sellerUserId: userId,
      amount: saved.amount,
    });
    return saved;
  }

  listForSeller(userId: string): Promise<CashSettlement[]> {
    return this.dataSource.getRepository(CashSettlement).find({
      where: { sellerUserId: userId },
      order: { createdAt: 'DESC' },
      take: 100,
    });
  }

  listAll(status?: CashSettlementStatus): Promise<CashSettlement[]> {
    return this.dataSource.getRepository(CashSettlement).find({
      where: status ? { status } : {},
      relations: ['seller', 'seller.person'],
      order: { createdAt: 'DESC' },
      take: 500,
    });
  }

  /** Efectivo en poder de cada vendedor (para el administrador). */
  async balancesBySeller() {
    const sellers = await this.dataSource.getRepository(User).find({ relations: ['person'] });
    const rows = await Promise.all(
      sellers.map(async (u) => ({ user: u, balance: await this.getBalance(u.id) })),
    );
    return rows
      .filter((r) => r.balance.collected > 0 || r.balance.pending > 0)
      .map((r) => ({
        userId: r.user.id,
        vendor: r.user.person
          ? `${r.user.person.firstName} ${r.user.person.lastName ?? ''}`.trim()
          : r.user.userName,
        ...r.balance,
      }));
  }

  async confirm(id: string, adminUserId: string): Promise<CashSettlement> {
    return this.review(id, adminUserId, CashSettlementStatus.CONFIRMED);
  }

  async reject(id: string, adminUserId: string, reason: string): Promise<CashSettlement> {
    if (!reason?.trim()) throw new BadRequestException('Indica el motivo del rechazo');
    return this.review(id, adminUserId, CashSettlementStatus.REJECTED, reason.trim());
  }

  private async review(
    id: string,
    adminUserId: string,
    status: CashSettlementStatus.CONFIRMED | CashSettlementStatus.REJECTED,
    reason?: string,
  ): Promise<CashSettlement> {
    const saved = await this.dataSource.transaction(async (manager) => {
      await lockRowById(manager, CashSettlement, id);
      const repo = manager.getRepository(CashSettlement);
      const settlement = await repo.findOne({ where: { id } });
      if (!settlement) throw new NotFoundException('Rendición no encontrada');
      if (settlement.status !== CashSettlementStatus.PENDING) {
        throw new ConflictException('Esta rendición ya fue revisada');
      }
      if (settlement.sellerUserId === adminUserId) {
        throw new ForbiddenException('No puedes revisar tu propia rendición');
      }
      settlement.status = status;
      settlement.reviewedByUserId = adminUserId;
      settlement.reviewedAt = new Date();
      settlement.rejectionReason = reason ?? null;
      return repo.save(settlement);
    });

    this.events.emit(`cash_settlement.${status.toLowerCase()}`, {
      settlementId: saved.id,
      documentNumber: saved.documentNumber,
      sellerUserId: saved.sellerUserId,
      amount: saved.amount,
      reason: saved.rejectionReason ?? undefined,
    });
    return saved;
  }
}
