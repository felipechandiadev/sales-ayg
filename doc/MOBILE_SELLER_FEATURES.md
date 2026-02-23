# Mobile Seller App – Functional Requirements

This document enumerates the features and methods that the **seller mobile application** should provide. The analysis is based on the current backend data model (`Transaction`, `Customer`, `Product`, etc.) and the workflows that a field seller would perform when using the sales system.

Assuming the app allows a vendor to create and manage sales from a mobile device, the following table lists the primary business operations (methods) and their functionality.

| Method / Screen Name | Description |
|----------------------|-------------|
| **View Product Catalog** | Fetch and display a list of active products with prices, categories and stock levels. Allows searching and filtering by name, category, or barcode scan. |
| **Select Customer** | Present a searchable list of customers. Support creating a new customer with basic info (name, RUT, address, credit limit). |
| **Create Sale Order** | Start a new sale note (draft) associated with the selected customer. Add multiple products and quantities. Calculates totals and tax. Saves locally until submitted. |
| **Edit Sale Order** | Modify an existing draft: change quantities, add/remove items, update customer. Recalculate amounts. |
| **Submit Sale** | Convert a sale order into a confirmed sale (POST `/transactions/sale`). Sends payment terms, metadata (net / tax), and moves the record to the central server. Should work offline and sync when network returns. |
| **View Past Sales** | List previously submitted sales for the seller, with pagination and date filters. View details including line items and status. |
| **Create Credit Note** | Select an existing sale and issue a credit note (refund) against it, specifying amount and reason (POST `/transactions/credit-note`). |
| **Record Payment** | For a customer with outstanding debts, register a payment (cash, transfer, check) against one or more commitments. Calls `/transactions/payment`. |
| **View Customer Balance** | Display the current balance and pending debts of the selected customer (via `/transactions/customer/:id/statement` and `/pending-debts`). Provide quick action to generate payment or credit note. |
| **Pending Payments Dashboard** | Separate screen listing all customers with unsettled commitments, sortable by due date and amount. Allows vendor to select customer and immediately record payment. |
| **Sync Transactions** | Background process to upload pending sale orders, payments, credit notes when connectivity is available and download any metadata or updates. Includes conflict resolution rules (e.g., duplicate orders). |
| **Scan Barcode** | Use device camera to scan product barcodes to quickly add items to an order. Falls back to manual search. Store history of scanned codes. |
| **Offline Support** | Store orders and payments locally (SQLite/AsyncStorage) when offline; queue for later submission. Provide visual indicator of sync status and ability to retry failed records. |
| **User Authentication** | Log in via JWT to receive token used by subsequent API calls. Handle token refresh and logout. Optionally support biometric unlock. |
| **Settings/Preferences** | Configure basic app preferences: sync frequency, default payment method, signature capture, enable/disable location tracking. |
| **Reports/History** | Allow vendor to view summaries such as daily total sales, outstanding receivables, payments collected by period, by customer or by product. Export to PDF or CSV. |
| **Notifications** | Push or local notifications for events such as payment received, order approved, synchronization errors, new customer assignment. |
| **Customer Search by Location** | Optionally use GPS to show nearby customers or record customer visit locations. Display geo‑location map of visits. |
| **Product Price Override** | Allow vendor to apply discounts or special prices per product within an order (subject to permissions). |
| **Order Templates** | Save frequently used combinations of products as templates that can be reused for quick order creation. |
| **Customer Credit Limit Warning** | Alert the seller when adding items causes a customer to exceed their credit limit. |
| **Signature Capture** | After creating a sale or payment, capture customer signature as image and upload with the transaction record. |
| **Inventory Locking** | When offline, order quantities decrement a local stock cache; reconcile with central inventory on sync and alert of shortages. |

## Data Model Considerations

- **Transaction** entity is central: the app will create `SALE_ORDER` and `SALE` types. It may also query `CUSTOMER_PAYMENT` and `CREDIT_NOTE` types.
- **Customer** and **Product** are read‑only references pulled from backend but cached locally.
- **DebtCommitment** entries created by the app when recording sales with payment terms, and updated when payments are registered.
- **Ledger** entries are produced server‑side; the mobile app does not manipulate them directly but may display summarized account movements.
- **Additional mobile‑specific tables**: local `PendingSync` queue, `ScannedBarcode` log, `VisitLog` for GPS coordinates.

## Workflow Scenario

1. Vendor logs in.
2. Selects customer from list or creates a new one.
3. Builds a sale order by adding products (search/scan), sets quantities.
4. Optionally adds payment terms (e.g., 50% now, 50% later).
5. Submits the order; app attempts immediate sync. Server responds with sale record.
6. Later, vendor records actual payment when collected at customer site.
7. Vendor can consult past sales and outstanding balances on the go.
8. If working offline, records accumulate locally and are synced when network returns, with visual feedback.
9. Vendor can review a pending‑payments dashboard to proactively chase dues.

---

This spec should guide front‑end developers when building the mobile application and ensure all necessary backend endpoints and data structures are in place. The table can be extended with additional features as the product evolves.
## Data Model Considerations

- **Transaction** entity is central: the app will create `SALE_ORDER` and `SALE` types. It may also query `CUSTOMER_PAYMENT` and `CREDIT_NOTE` types.
- **Customer** and **Product** are read‑only references pulled from backend but cached locally.
- **DebtCommitment** entries created by the app when recording sales with payment terms, and updated when payments are registered.
- **Ledger** entries are produced server‑side; the mobile app does not manipulate them directly but may display summarized account movements.

## Workflow Scenario

1. Vendor logs in.
2. Selects customer from list or creates a new one.
3. Builds a sale order by adding products (search/scan), sets quantities.
4. Optionally adds payment terms (e.g., 50% now, 50% later).
5. Submits the order; app attempts immediate sync. Server responds with sale record.
6. Later, vendor records actual payment when collected at customer site.
7. Vendor can consult past sales and outstanding balances on the go.

---

This spec should guide front‑end developers when building the mobile application and ensure all necessary backend endpoints and data structures are in place. The table can be extended with additional features as the product evolves.