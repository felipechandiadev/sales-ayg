export class TransactionConfirmedEvent {
  constructor(
    public readonly userId: string,
    public readonly transactionId: string,
    public readonly amount: number,
    public readonly date: Date = new Date(),
  ) {}
}

export class PaymentProcessedEvent {
  constructor(
    public readonly userId: string,
    public readonly paymentId: string,
    public readonly amount: number,
    public readonly method: string,
    public readonly date: Date = new Date(),
  ) {}
}

export class OrderShippedEvent {
  constructor(
    public readonly userId: string,
    public readonly orderId: string,
    public readonly trackingNumber: string,
    public readonly date: Date = new Date(),
  ) {}
}

export class CustomerBlockedEvent {
  constructor(
    public readonly userId: string,
    public readonly customerId: string,
    public readonly reason: string,
    public readonly date: Date = new Date(),
  ) {}
}

export class InvoiceGeneratedEvent {
  constructor(
    public readonly userId: string,
    public readonly invoiceId: string,
    public readonly amount: number,
    public readonly customerId: string,
    public readonly date: Date = new Date(),
  ) {}
}
