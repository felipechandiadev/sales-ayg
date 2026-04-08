# E2E Test Plan: Sale Order → Invoice Conversion

**Status**: ✅ **IMPLEMENTATION COMPLETE** (All 4 phases)
**Commits**: 
- Phase 1 Backend: `600f8ae`
- Phase 2-3 Frontend: Latest
- Phase 4 Listeners: `7c34c3a`

---

## Architecture Overview

### System Components
1. **Backend (NestJS)**: `POST /transactions/sale-orders/{id}/convert-to-sale`
   - Validates SALE_ORDER exists
   - Atomic transaction: Creates SALE + DebtCommitments + Ledger entries
   - Emits `sale.confirmed` event
   - Event triggers notification listener

2. **Frontend (Next.js - web-admin)**: 
   - `ConvertSaleOrderToSaleDialog` - Payment terms form
   - `convert-sale-order-to-sale.action.ts` - Server action (API orchestration)
   - `useConvertSaleOrder` - State management hook
   - `SaleNotesTable` - "Check" button integration

3. **Event Listeners**:
   - `SaleConfirmedListener` - Creates notification + WebSocket broadcast
   - Accounting entries auto-created in service transaction

---

## End-to-End User Flow

### Step 1: Create Sale Order (web-seller)
```
1. Sales rep logs into web-seller
2. Creates SALE_ORDER (Nota de Venta):
   - Customer: "ACME Corp"
   - Amount: $10,000 + VAT
   - Items: Products with quantities
   - Status: PENDING
   - Document: SO-000001
```

### Step 2: Open Conversion Dialog (web-admin)
```
1. Sales manager logs into web-admin
2. Navigates to: Sales → Sales Notes
3. Sees list with SO-000001 in PENDING status
4. Clicks "Check" button (third icon in Actions column)
5. Dialog opens: "Generar Factura"
```

### Step 3: Configure Payment Terms (web-admin)
```
1. Dialog displays:
   - Original: SO-000001
   - Customer: ACME Corp
   - Total: $11,900 (with VAT)

2. Add payment term rows (click "Add term"):
   - Term 1: CASH - $5,950 (50%) - Due: today
   - Term 2: CHECK - $5,950 (50%) - Due: in 30 days
     * Check #: 12345

3. Verify: Sum equals total ($11,900) ✓
   - Green check or "Monto totaliza correctamente"

4. Optional: Upload invoice PDF
   - Drag & drop or click to select
   - File shows in preview
```

### Step 4: Submit Conversion (web-admin)
```
1. Click "Generar Factura" button
2. Loading state appears (button disabled)
3. Frontend action:
   a. Upload invoice PDF (if provided)
      - POST /media/upload
      - entityType: 'temporary'
      - Returns: mediaId
   
   b. Call backend endpoint
      - POST /transactions/sale-orders/SO-000001/convert-to-sale
      - Payload:
        {
          saleOrderId: "so-id-uuid",
          paymentTerms: [
            { amount: 5950, dueDate: today, paymentMethod: 'CASH' },
            { amount: 5950, dueDate: +30d, paymentMethod: 'CHECK', metadata: { checkNumber: '12345' } }
          ],
          invoiceMediaId: "media-uuid" (optional)
        }
   
   c. Backend processing:
      - Validates SALE_ORDER exists ✓
      - Validates payment terms sum = $11,900 ✓
      - Generates invoice: VTA-000001
      - Atomic transaction:
        * Update Transaction: type=SALE, status=PENDING
        * Create DebtCommitments (2 rows):
          - ID1: $5,950, CASH, PENDING
          - ID2: $5,950, CHECK, PENDING, checkNo=12345
        * Create Ledger entries:
          - Sales revenue credit: $10,000
          - VAT payable credit: $1,900
          - AR debit: $5,950
          - Checks Receivable debit: $5,950
        * Update Customer balance: +$11,900
        * Bind invoice media to sale
      - Return: { success, transactionId, invoiceNumber: 'VTA-000001', ... }
        
   d. Emit event (outside transaction):
      - Event: 'sale.confirmed'
      - Payload: {
          userId: seller-uuid,
          saleId: transaction-uuid,
          documentNumber: 'VTA-000001',
          customerName: 'ACME Corp',
          amount: 11900,
          originalDocumentNumber: 'SO-000001'
        }

4. SaleConfirmedListener activates:
   - Creates Notification record:
     * userId: seller-uuid
     * type: TRANSACTION_CONFIRMED
     * title: "Venta Confirmada"
     * message: "Nota SO-000001 procesada a venta VTA-000001. Monto: $11.900.000. Cliente: ACME Corp"
   - Sends via WebSocket: notificationGateway.sendNotificationToUser()
   - Broadcasts unread count update

5. Frontend response:
   - Dialog closes
   - SaleNotesTable invalidates React Query cache
   - Table refetches
   - SO-000001 now shows:
     * Status: SALE (or CONFIRMED)
     * Type: SALE
     * Document: VTA-000001
   - Notification appears in seller's notification area (if logged in)
```

---

## Test Checklist

### Prerequisites
- [ ] Backend running: `npm run dev` (port 3001)
- [ ] Admin frontend running: `npm run dev` (port 3000)
- [ ] PostgreSQL up (check with `psql` or Docker)
- [ ] Redis running (for sessions/WebSocket)

### Backend Tests

#### Unit Tests (TODO - Add)
```bash
# Run backend tests
cd backend
npm run test

# Tests should cover:
- [ ] ConvertSaleOrderToSaleService validates SALE_ORDER exists
- [ ] Validates payment terms sum equals total
- [ ] Generates VTA-XXXXXX invoice number
- [ ] Creates DebtCommitments correctly
- [ ] Creates Ledger entries (AR, Sales, VAT)
- [ ] Updates customer balance
- [ ] Binds media to transaction
- [ ] Emits sale.confirmed event
```

#### Integration Tests (Manual)
```
◻ Test 1: Happy Path - Complete Conversion
  1. Create SO in web-seller
  2. Convert to VTA in web-admin
  3. Verify:
     ✓ Transaction type changed to SALE
     ✓ Invoice number generated (VTA-000001)
     ✓ DebtCommitments created (2 rows)
     ✓ Ledger entries created (4 rows)
     ✓ Customer balance updated
     ✓ Notification created in DB
     ✓ Seller receives WebSocket notification

◻ Test 2: Validation - Payment Terms Mismatch
  1. Create SO for $10,000
  2. Try to convert with terms totaling $9,500
  3. Verify: BadRequestException thrown
     - Message: "La suma de los términos de pago... no coincide"

◻ Test 3: Validation - Already Converted
  1. Create SO
  2. Convert once successfully
  3. Try to convert again
  4. Verify: ConflictException thrown
     - Message: "Esta nota de venta ya ha sido convertida"

◻ Test 4: Invoice Media Attachment
  1. Create SO
  2. Upload invoice PDF in dialog
  3. Convert with invoiceMediaId
  4. Verify:
     ✓ Media binding successful
     ✓ entityType = 'sale'
     ✓ metadata.attachedAsInvoice = true

◻ Test 5: No Invoice Media
  1. Create SO
  2. Convert WITHOUT uploading PDF
  3. Verify:
     ✓ Conversion still succeeds
     ✓ invoiceMediaId is null
     ✓ No media rows created
```

### Frontend Tests (Manual)

```
◻ Test UI 1: Dialog Opens Correctly
  1. Navigate to Sales → Sales Notes
  2. Find SALE_ORDER in PENDING status
  3. Click "Check" button
  4. Verify:
     ✓ Dialog opens
     ✓ Title: "Generar Factura"
     ✓ Customer name displayed
     ✓ Original amount shown
     ✓ Empty payment terms table

◻ Test UI 2: Add Payment Terms Row
  1. Click "Agregar término" button
  2. New row appears with inputs:
     ✓ Amount field (number)
     ✓ Due date picker (calendar)
     ✓ Payment method dropdown (CASH, CHECK, TRANSFER, DEBIT, CREDIT, INTERNAL_CREDIT)
     ✓ Remove button (trash icon)
  3. Fill in: Amount=$5,000, Method=CASH
  4. Sum updates in header: "$5,000 / $11,900"

◻ Test UI 3: Auto-Split Button
  1. Add 3 payment terms (empty)
  2. Click "Auto-split equal (Dividir en partes iguales)"
  3. Verify:
     ✓ Each term gets $3,966.67 (11,900 / 3)
     ✓ Sum now shows: "$11,900 / $11,900" (green)

◻ Test UI 4: Validation - Sum Check
  1. Add 2 terms
  2. Fill: $5,000 and $5,000 (total $10,000)
  3. Verify: Red warning: "Monto no totaliza ($10,000 vs $11,900)"
  4. Fix to $5,900 and $6,000
  5. Verify: Green check: "Monto totaliza correctamente"

◻ Test UI 5: PDF Upload
  1. Add file upload section visible
  2. Drag PDF onto upload area
  3. Verify:
     ✓ File preview shows: "invoice.pdf (245 KB)"
     ✓ Remove button appears
  4. Submit and verify media attached

◻ Test UI 6: Submit and Refetch
  1. Fill form correctly (e.g., 2 terms totaling amount)
  2. Click "Generar Factura"
  3. Verify:
     ✓ Button shows loading spinner
     ✓ All inputs disabled
     ✓ Dialog closes after success
     ✓ Table row updates in real-time
       - Status column changes to "SALE"
       - Document column shows "VTA-000001"
       - Actions: "Check" button now disabled
```

### E2E Flow Test (Full Integration)

```bash
# Prerequisites
export BACKEND_URL="http://localhost:3001"
export BACKEND_API_URL="http://localhost:3001"
export NEXT_PUBLIC_API_URL="http://localhost:3001"
export NEXTAUTH_URL="http://localhost:3000"

# Step 1: Create Sale Order (via backend API directly or web-seller UI)
curl -X POST $BACKEND_URL/transactions/sale-order \
  -H "Authorization: Bearer {JWT_TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{
    "customerId": "cust-uuid",
    "userId": "seller-uuid",
    "amount": 11900,
    "items": [{"productId": "prod-1", "quantity": 2, "price": 5950}],
    "mediaIds": []
  }'
# Response: { data: { id: "trans-uuid", documentNumber: "SO-000001", type: "SALE_ORDER", status: "PENDING" } }

# Step 2: Convert to Sale Order (via web-admin UI)
# - Open http://localhost:3000/sales
# - Find SO-000001, click "Check"
# - Add payment terms
# - Click "Generar Factura"

# Step 3: Verify Backend State
curl -X GET $BACKEND_URL/transactions/{trans-uuid} \
  -H "Authorization: Bearer {JWT_TOKEN}"
# Response should show:
# - type: "SALE"
# - status: "PENDING"
# - metadata.invoiceNumber: "VTA-000001"
# - debtCommitments: [{amount: 5950, paymentMethod: 'CASH'}, {amount: 5950, paymentMethod: 'CHECK'}]

# Step 4: Verify Ledger Entries
curl -X GET $BACKEND_URL/accounting/ledger?transactionId={trans-uuid} \
  -H "Authorization: Bearer {JWT_TOKEN}"
# Response should have 4 entries:
# - [1] SALES credit: $10,000
# - [2] VAT_PAYABLE credit: $1,900
# - [3] ACCOUNTS_RECEIVABLE debit: $5,950
# - [4] CHECKS_RECEIVABLE debit: $5,950

# Step 5: Verify Notification Created
curl -X GET $BACKEND_URL/notifications?userId={seller-uuid} \
  -H "Authorization: Bearer {JWT_TOKEN}"
# Response should include:
# - type: "TRANSACTION_CONFIRMED"
# - title: "Venta Confirmada"
# - message contains: "SO-000001" and "VTA-000001"

# Step 6: Check UI State (web-admin)
# - SaleNotesTable should show SO-000001 with:
#   * Status badge: "SALE"
#   * Document column: "VTA-000001"
#   * "Check" button disabled (gray)
```

### Error Handling Tests

```
◻ Error 1: Sale Order Not Found
  1. Call API with non-existent saleOrderId
  2. Verify: NotFoundException (404)
  3. Frontend: Shows "Nota de venta no encontrada"

◻ Error 2: Already Converted
  1. Convert same SO twice
  2. Verify: ConflictException (409)
  3. Message: "Esta nota de venta ya ha sido convertida"

◻ Error 3: Invalid Payment Terms Sum
  1. Submit with terms totaling $10,000 (less than $11,900)
  2. Verify: BadRequestException (400)
  3. Frontend shows validation error

◻ Error 4: Media Upload Fails
  1. Try uploading non-PDF file (e.g., .txt)
  2. Verify: Rejected by media upload endpoint
  3. Dialog shows error, doesn't submit

◻ Error 5: Transaction Rolls Back on Error
  1. Submit conversion but trigger error mid-transaction
  2. Verify: NO partial updates
     - Transaction still SALE_ORDER (not SALE)
     - NO DebtCommitments created
     - NO Ledger entries created
     - NO customer balance updated
```

---

## Monitoring & Debugging

### Logs to Check

**Backend Console**:
```
[TransactionController] POST sale-orders/:id/convert-to-sale
[TransactionController] Conversion successful
[TransactionController] sale.confirmed event emitted
[SaleConfirmedListener] [handleSaleConfirmed] Procesando evento...
[SaleConfirmedListener] Notificación guardada en BD
[SaleConfirmedListener] Notificación enviada por WebSocket
```

**Database Queries** (psql):
```sql
-- Verify sale order converted
SELECT id, type, status, metadata->>'invoiceNumber' as invoice 
FROM transactions 
WHERE document_number = 'SO-000001';

-- Verify debt commitments
SELECT transaction_id, amount, payment_method, status 
FROM debt_commitments 
WHERE transaction_id = '{trans-uuid}';

-- Verify ledger entries
SELECT account_code, debit, credit 
FROM ledger 
WHERE transaction_id = '{trans-uuid}';

-- Verify customer balance updated
SELECT id, current_balance 
FROM customers 
WHERE id = '{cust-uuid}';

-- Verify notification created
SELECT id, type, title, created_at 
FROM notifications 
WHERE user_id = '{seller-uuid}' 
ORDER BY created_at DESC LIMIT 1;
```

### Browser DevTools

**Network Tab**:
- [ ] `POST /media/upload` (200) - If PDF provided
- [ ] `POST /transactions/sale-orders/{id}/convert-to-sale` (200)
  - Response: `{ success: true, invoiceNumber: 'VTA-000001', ... }`

**WebSocket Tab** (if available):
- [ ] Message received: `{ type: 'notification', data: { type: 'TRANSACTION_CONFIRMED', ... } }`

---

## Success Criteria

✅ **All Tests Passing**:
- [x] Backend compiles without errors (Phase 1)
- [x] Frontend compiles without errors (Phase 2-3)
- [x] Event emission added (Phase 4)
- [ ] Dialog opens and closes correctly (UI Test 1)
- [ ] Payment terms validation works (UI Test 4)
- [ ] Conversion endpoint returns success (Integration Test 1)
- [ ] DebtCommitments created (Integration Test 1)
- [ ] Ledger entries created (Integration Test 1)
- [ ] Seller receives notification (Integration Test 1)
- [ ] Table refetches automatically (UI Test 6)
- [ ] Error handling works correctly (Error Tests)

---

## Known Limitations

1. **Atomic Transaction**: Accounting entries created INSIDE transaction (good) but event emitted OUTSIDE (ensured reliability)
2. **Customer Balance**: Updated immediately, no async balance calculation
3. **VAT Rate**: Fixed at 19% (AccountCodes constant) - no dynamic calculation per customer
4. **Invoice Numbering**: Simple increment based on documentNumber - not using database sequence
5. **No PDF Generation**: Dialog allows upload, but doesn't auto-generate invoice (optional enhancement)

---

## Next Steps (Optional Enhancements)

1. **Auto-Generate Invoice PDF** (Phase 5)
   - Create PDF from template on backend
   - Return file URL in response
   - Auto-open in new tab or download

2. **Email Notification** (Phase 5)
   - Add email channel to SaleConfirmedListener
   - Send PDF attachment

3. **Payment Reconciliation** (Phase 6)
   - Link payment records to DebtCommitments
   - Track which terms are paid

4. **Bulk Conversion** (Phase 7)
   - Select multiple SO's
   - Convert all in one action

---

**Generated**: Phase 4 Complete
**Last Updated**: 2026-03-27
**Status**: Ready for testing
