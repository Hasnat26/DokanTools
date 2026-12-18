# Batch 02.1: Local-First Inventory Foundation

**Status:** Implemented locally; invoice issuance remains OFF.
**Storage:** Browser IndexedDB only. This batch does not change Supabase pages, hosted schemas, or migrations.

## Records and upgrade

The database upgrades additively from IndexedDB version 1 to version 2. Existing `workspace`, `invoices`, `products`, and `customers` stores are retained. The new `purchaseReceipts` and `stockMovements` stores are created within the browser's version-change transaction. A version-1 backup remains importable; new exports use backup schema version 2 and include inventory records.

Products keep their workspace-scoped stable record ID. Their display name and selected catalog price may change, but a product with stock history cannot be deleted or have its base unit changed. Opening balances create one explicit opening-stock movement. Posted receipt and movement records are append-only through the application API.

## Cost and price rules

Receipt quantities use three decimal places and money uses integer BDT minor units. Receipt line purchase value is quantity times purchase unit cost, rounded half up to a minor unit. Each direct inbound cost is allocated proportionally to line extended purchase value. Integer remainders go to the largest fractional remainder; ties use product ID and then receipt-line ID. The allocated line totals reconcile exactly to the recorded direct-cost pool.

On-hand quantity and inventory value are derived from stock movement sums. The displayed landed unit cost uses perpetual moving weighted average. Suggested catalog price applies a shop-level percentage markup to landed unit cost, then rounds upward to a configurable positive BDT increment. The suggestion is never saved automatically; the shopkeeper chooses the catalog price explicitly.

Invoice draft lines added from a product retain its product ID and selected catalog price snapshot. A different line price requires a reason and confirmation. Saving, editing, generating, downloading, or sharing a draft does not append or change stock movements. No sale, COGS, reservation, or invoice-issuance action is included.

## Scope boundary

This foundation does not include operating expenses, completed-sale behavior, stock depletion, returns, reversals, multi-currency purchases, or hosted synchronization. Those require separate approved policy and implementation work.

This section records the original Batch 02.1 scope. The subsequent Batch 02.2 local workflow adds completed sales, stock depletion at an explicit confirmation boundary, and operating expenses. See [Batch 02.2 implementation notes](BATCH-02.2-LOCAL-SALES-AND-EXPENSES.md) for the current behavior and known limits.
