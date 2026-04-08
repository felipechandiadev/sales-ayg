# 4-Phase Implementation: Sale Order → Invoice Conversion

## Summary

**Complete end-to-end feature for converting Notas de Venta (SALE_ORDER) to Facturas (SALE) with atomic transactions, payment tracking, and seller notifications.**

---

## Phase 1: Backend Service & Endpoint ✅
**Commit**: `600f8ae`
**Files Created**:
- `dto/convert-sale-order-to-sale.dto.ts` - Input validation
- `application/convert-sale-order-to-sale.service.ts` - Business logic
**Files Modified**:
- `transaction.controller.ts` - Added endpoint
- `transaction.module.ts` - Registered service & Media entity
- `transaction.entity.ts` - Extended metadata type

**What It Does**:
- Validates SALE_ORDER exists and is not already converted
- Generates VTA-XXXXXX invoice number
- Atomic transaction that creates:
  - Updates Transaction to type=SALE
  - DebtCommitments per payment term
  - Ledger entries (AR debits, Sales/VAT credits)
  - Updates customer balance
  - Binds optional invoice media
- Returns converted transaction

**Key Dependency**: Luxon DateTimeUtil for timestamp handling (Santiago timezone)

---

## Phase 2: Frontend Dialog Component ✅
**Commit**: Latest (with Phase 3)
**Files Created**:
- `features/sales/components/ConvertSaleOrderToSaleDialog.tsx` - Payment form UI
- `features/sales/actions/convert-sale-order-to-sale.action.ts` - Server action
- `features/sales/hooks/useConvertSaleOrder.ts` - State management hook

**What It Does**:
- Dialog displays sale order info (customer, amount, document)
- Dynamic payment terms table:
  - Add/remove rows
  - Auto-split equally
  - Validate sum = total
- Optional PDF file upload
- Server action:
  - Uploads invoice PDF (if provided)
  - Calls backend endpoint
  - Returns invoiceNumber
- Hook manages loading/error states

**Form Validation**:
- Real-time sum check: `Math.abs(totalTerms - saleOrder.amount) < 0.01`
- Green checkmark when balanced
- Red error when mismatched
- Submit button disabled until valid

---

## Phase 3: Datagrid Integration ✅
**Commit**: Latest (with Phase 2)
**Files Modified**:
- `features/sales/components/SaleNotesTable.tsx` - Added button & dialog

**What It Does**:
- Added "Check" button (third icon in Actions column)
- Button opens ConvertSaleOrderToSaleDialog
- Button disabled for already-converted rows (status = SALE/CONFIRMED/PAID)
- Dialog closes on success
- Table refetches via React Query invalidation

**User Flow**:
1. See SALE_ORDER in PENDING status
2. Click "Check" button
3. Dialog opens with payment form
4. Configure payment terms + optional PDF
5. Click "Generar Factura"
6. Dialog closes, table updates automatically

---

## Phase 4: Event Listeners & Notifications ✅
**Commit**: `7c34c3a`
**Files Modified**:
- `transaction.controller.ts` - Added event emission

**What It Does**:
1. Controller emits `sale.confirmed` event with payload:
   ```typescript
   {
     userId: sellerId,           // Seller who created sale order
     saleId: converted.id,       // Transaction UUID
     documentNumber: invoiceNumber, // VTA-000001
     customerName: 'ACME Corp',  // From person.businessName or name
     amount: 11900,              // Total with VAT
     originalDocumentNumber: 'SO-000001'
   }
   ```

2. **SaleConfirmedListener** (already registered) receives event:
   - Creates Notification record in database
   - Sends real-time WebSocket message to seller
   - Broadcasts updated unread count

3. **Accounting**: Already handled in Phase 1 service (atomic transaction)

**Event Flow**:
```
Controller returns 200 with success
  ↓
Event emitted (outside transaction for reliability)
  ↓
SaleConfirmedListener triggers
  ↓
Create Notification record
  ↓
Send WebSocket to seller
  ↓
Seller sees notification in real-time
```

---

## Full Request/Response Example

### Frontend → Backend

**Request**:
```bash
POST /transactions/sale-orders/550e8400-e29b-41d4-a716-446655440000/convert-to-sale
Authorization: Bearer eyJhbGc...

{
  "saleOrderId": "550e8400-e29b-41d4-a716-446655440000",
  "paymentTerms": [
    {
      "amount": 5950,
      "dueDate": "2026-03-27T00:00:00Z",
      "paymentMethod": "CASH",
      "metadata": null
    },
    {
      "amount": 5950,
      "dueDate": "2026-04-26T00:00:00Z",
      "paymentMethod": "CHECK",
      "metadata": {
        "checkNumber": "12345"
      }
    }
  ],
  "invoiceMediaId": "media-uuid-optional"
}
```

**Response**:
```json
{
  "success": true,
  "transactionId": "550e8400-e29b-41d4-a716-446655440000",
  "documentNumber": "SO-000001",
  "invoiceNumber": "VTA-000001",
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "type": "SALE",
    "status": "PENDING",
    "documentNumber": "SO-000001",
    "customerId": "cust-uuid",
    "amount": 11900,
    "metadata": {
      "invoiceNumber": "VTA-000001",
      "invoiceGeneratedAt": "2026-03-27T20:30:00.000Z",
      "uploadedAt": "2026-03-27T20:25:00.000Z"
    },
    "createdAt": "2026-03-27T20:25:00.000Z",
    "updatedAt": "2026-03-27T20:30:00.000Z"
  },
  "timestamp": "2026-03-27T20:30:00.000Z"
}
```

---

## Database State After Conversion

### Transactions Table
```
id          type       status    documentNumber  metadata
────────────────────────────────────────────────────────────
550e8400... SALE       PENDING   SO-000001      {invoiceNumber: "VTA-000001"}
```

### Debt Commitments Table
```
id     transaction_id    amount   payment_method   status     due_date
──────────────────────────────────────────────────────────────────────
...    550e8400...       5950     CASH             PENDING    2026-03-27
...    550e8400...       5950     CHECK            PENDING    2026-04-26
```

### Ledger Table
```
account_code           debit     credit    transaction_id  description
────────────────────────────────────────────────────────────────────────
SALES                  0         10000     550e8400...    Venta VTA-000001
VAT_PAYABLE            0         1900      550e8400...    IVA Venta VTA-000001
ACCOUNTS_RECEIVABLE    5950      0         550e8400...    Cta. Cte. VTA-000001 - Vence 2026-03-27
CHECKS_RECEIVABLE      5950      0         550e8400...    Cta. Cte. VTA-000001 - Vence 2026-04-26
```

### Notifications Table
```
id   user_id    type                    title              message
──────────────────────────────────────────────────────────────────────
...  seller-...  TRANSACTION_CONFIRMED  Venta Confirmada   Nota SO-000001 procesada a venta VTA-000001...
```

### Customers Table
```
id     current_balance
──────────────────────
cust.. +11900          (updated)
```

---

## Validation & Error Handling

### Happy Path Validations ✅
- [x] SALE_ORDER exists in database
- [x] SALE_ORDER status is PENDING or OPEN
- [x] Payment terms sum equals transaction amount (±$0.01)
- [x] Customer exists and can be updated
- [x] Invoice number can be generated uniquely
- [x] All atomic operations complete successfully

### Error Cases Handled ✅
- [x] `NotFoundException` - SALE_ORDER not found (404)
- [x] `BadRequestException` - Payment terms sum mismatch (400)
- [x] `ConflictException` - SALE_ORDER already converted (409)
- [x] `InternalServerError` - Any other error during transaction (500)

### Validation During Form Submission
- [x] At least 1 payment term
- [x] All terms have amount > 0
- [x] All terms have valid dueDate
- [x] All terms have paymentMethod selected
- [x] Sum of amounts within ±$0.01 of total

---

## Key Files Reference

### Backend
| File | Purpose | Status |
|------|---------|--------|
| `dto/convert-sale-order-to-sale.dto.ts` | Input validation | ✅ |
| `application/convert-sale-order-to-sale.service.ts` | Business logic | ✅ |
| `presentation/transaction.controller.ts` | HTTP endpoint + event emission | ✅ |
| `transaction.module.ts` | Module registration | ✅ |
| `domain/transaction.entity.ts` | Metadata extension | ✅ |

### Frontend
| File | Purpose | Status |
|------|---------|--------|
| `components/ConvertSaleOrderToSaleDialog.tsx` | Payment form UI | ✅ |
| `actions/convert-sale-order-to-sale.action.ts` | Server action orchestration | ✅ |
| `hooks/useConvertSaleOrder.ts` | State management | ✅ |
| `components/SaleNotesTable.tsx` | Button + dialog integration | ✅ |

### Pre-existing (Used)
| File | Purpose | Status |
|------|---------|--------|
| Notification module | Listens to sale.confirmed event | ✅ Pre-built |
| SaleConfirmedListener | Creates notifications | ✅ Pre-built |
| NotificationGateway | WebSocket broadcasting | ✅ Pre-built |
| Ledger entity | Accounting entries | ✅ Pre-built |

---

## Testing Command Reference

### Build Backend
```bash
cd /Users/felipe/dev/sales-ayg/backend && npm run build
```

### Run Backend
```bash
cd /Users/felipe/dev/sales-ayg/backend && npm run dev
```

### Run Admin Frontend
```bash
cd /Users/felipe/dev/sales-ayg/web-admin && npm run dev
```

### Check Database State (after conversion)
```sql
-- Transaction converted
SELECT id, type, status, metadata->>'invoiceNumber' 
FROM transactions 
WHERE document_number = 'SO-000001';

-- Debt commitments created
SELECT amount, payment_method, due_date 
FROM debt_commitments 
WHERE transaction_id = 'uuid-from-above';

-- Ledger entries created
SELECT account_code, debit, credit 
FROM ledger 
WHERE transaction_id = 'uuid-from-above';

-- Customer balance updated
SELECT current_balance FROM customers WHERE id = 'cust-uuid';

-- Notification created
SELECT type, title, created_at 
FROM notifications 
WHERE user_id = 'seller-uuid' 
ORDER BY created_at DESC LIMIT 1;
```

---

## Summary by Role

### Sales Rep (web-seller)
1. Creates SALE_ORDER via mobile/web
2. Awaits manager to convert to invoice

### Sales Manager (web-admin)
1. Views SALE_ORDER in table
2. Clicks "Check" button
3. Opens dialog
4. Configures payment terms
5. (Optionally) Attaches invoice PDF
6. Clicks "Generar Factura"
7. Sees table update in real-time

### System (Backend)
1. Validates inputs
2. Generates invoice number
3. Creates accounting entries
4. Updates customer balance
5. Emits notification event
6. Returns success

### Seller (Notification)
1. Receives real-time WebSocket notification
2. Sees: "Nota SO-000001 procesada a venta VTA-000001"
3. Can click to navigate to sales details

---

## Architecture Principles Applied

✅ **Atomic Transactions**: All-or-nothing database updates
✅ **Event-Driven**: Listeners trigger on business events
✅ **Single Responsibility**: Each service does one thing
✅ **Separation of Concerns**: Controller doesn't contain business logic
✅ **Error Handling**: Specific exceptions with meaningful messages
✅ **Timezone Safety**: Luxon handles Santiago timezone correctly
✅ **Real-time Updates**: WebSocket for instant notifications
✅ **Clean Code**: Documented with clear variable names

---

## Performance Notes

- **Atomic Transaction**: Single database transaction for ACID compliance
- **No N+1 queries**: Relations loaded eagerly with `.relations(['customer'])`
- **Event Emission**: Outside transaction to prevent async issues
- **Ledger Writes**: Batch insert all entries together
- **Cache Invalidation**: React Query automatic on table refetch

---

**Implementation Complete** ✅
**Ready for Testing** 🧪
**Ready for Deployment** 🚀
