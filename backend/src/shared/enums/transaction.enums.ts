/**
 * Enums compartidos para el módulo de transacciones
 */

export enum TransactionType {
    SALE_ORDER = 'SALE_ORDER', // Nota de venta (borrador)
    SALE = 'SALE', // Venta confirmada
    CUSTOMER_PAYMENT = 'CUSTOMER_PAYMENT', // Pago de cliente
    CASH_SETTLEMENT = 'CASH_SETTLEMENT', // Liquidación de caja
    CREDIT_NOTE = 'CREDIT_NOTE', // Nota de crédito (devolución)
    VOID_ADJUSTMENT = 'VOID_ADJUSTMENT', // Anulación
}

export enum TransactionStatus {
    PENDING = 'PENDING',   // Pendiente de pago
    PAID = 'PAID',         // Liquidado totalmente
    VOIDED = 'VOIDED',     // Anulado
    OPEN = 'OPEN',         // Borrador o preventa activa
    CONFIRMED = 'CONFIRMED', // Confirmada
    ARCHIVED = 'ARCHIVED',   // Archivada
    PARTIALLY_PAID = 'PARTIALLY_PAID', // Pagado parcialmente (hay pagos pero quedan deudas)
    OVERDUE = 'OVERDUE', // Vencido (plazo pasado pero aún con deudas)
    CANCELLED = 'CANCELLED', // Cancelada
}

export enum PaymentMethod {
    CASH = 'CASH', // Efectivo
    TRANSFER = 'TRANSFER', // Transferencia
    CHECK = 'CHECK', // Cheque
    DEBIT = 'DEBIT', // Débito
    CREDIT = 'CREDIT', // Crédito
    INTERNAL_CREDIT = 'INTERNAL_CREDIT', // Crédito interno (fiado)
}

export enum DebtStatus {
    PENDING = 'PENDING', // Pendiente de pago
    PAID = 'PAID', // Pagado
    VOIDED = 'VOIDED', // Anulado
}
