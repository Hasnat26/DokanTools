# Batch 02.2: Local Completed Sales and Operating Expenses

**Status:** Implemented in the local-first browser workflow. Invoice issuance remains OFF.
**Storage:** IndexedDB only. No hosted database, Supabase page, or migration was changed.

## Product and purchase workflow

Product creation can include an optional opening quantity and purchase or landed unit cost. The product record and opening-stock movement are written in one IndexedDB transaction. Existing product quantities and costs are not directly overwritten: opening stock is allowed once, and later stock/cost changes come from posted purchase receipts. The catalogue shows on-hand quantity, inventory value, perpetual moving weighted-average landed cost, latest purchase unit cost, and the shopkeeper-selected catalogue price.

Markup and upward price rounding produce a suggestion only. Choosing a suggestion copies it into the product form; an explicit product save is required to change the selected catalogue price. Purchase receipts continue to allocate direct inbound costs by extended purchase value using deterministic minor-unit reconciliation.

## Draft and completed-sale boundary

Invoice lines selected from the catalogue retain product name, unit, product ID, and selected unit-price snapshots. Later catalogue edits do not rewrite saved drafts. Saving or editing a draft, generating/downloading/sharing its PDF, and deleting an ordinary draft do not change stock.

The separate **Record completed sale** action saves the current draft snapshot, then atomically writes a completed-sale record and negative stock movements in one IndexedDB transaction. Each product's COGS uses the current perpetual moving weighted-average inventory value, allocated deterministically across same-product sale lines. Insufficient stock, workspace mismatch, invalid lines, or transaction failure aborts the sale and all its stock movements. A unique workspace/draft index and operation ID make retries idempotent; a draft with a completed sale cannot be deleted or used to post another sale. A user starts a new draft for another sale.

Completed sales are local business records, not issued invoices. They have `invoice_issued: false`; invoice issuance APIs and the issuance feature flag are unchanged and remain OFF.

## Operating expenses and profit

Operating expenses store a date, category, description, and positive BDT amount in a workspace-scoped IndexedDB store. They remain separate from purchase and direct inbound costs. The inclusive date-range summary defines:

- **Gross profit = completed-sale revenue - weighted-average COGS.**
- **Net profit = gross profit - operating expenses.**

This is a local management summary, not tax, statutory accounting, cash-flow, or receivables reporting.

## Upgrade and backup compatibility

The database upgrades additively to version 3. Existing v1/v2 workspace, invoice, product, customer, purchase receipt, and stock movement stores are preserved. Version-1 and version-2 backup imports remain supported. New exports use schema version 3 and include completed sales and operating expenses. Restore validates sale arithmetic and linked sale movements; posted sales and stock movements are immutable during merge/replace restore.

## Verification and limits

The focused unit tests and isolated loopback Chromium IndexedDB harness use synthetic records. They cover v1-to-v3 and v2-to-v3 preservation, v1 backup import, opening stock, receipt allocation, weighted-average cost, markup/rounding, unchanged draft snapshots and stock, completed-sale idempotency and COGS, rollback after insufficient stock, workspace isolation, operating expenses, profit arithmetic, and issuance OFF.

To rerun the browser harness, start `node qa/local-first-backup/server.cjs`, then run `node qa/local-first-backup/run-inventory-browser.cjs <path-to-playwright-module> <printed-loopback-origin>`. The runner creates separate fresh Chromium contexts for the v1 workflow and v2 upgrade. Playwright is supplied by the local environment and is not a repository dependency.

Known limits: one browser workspace/profile is the data isolation boundary; there is no cloud sync or cross-device concurrency. Only tracked catalogue products can be sold through the completed-sale action, and negative stock is rejected. The UI supports recording expenses but not correcting/deleting them. Completed sales, receipts, and stock movements have no reversal, return, damaged-stock, or correction workflow yet. Payment, taxes, discounts, fees, multi-currency accounting, and issued invoices are outside this batch. A saved draft may be edited after its sale, but the completed-sale snapshot remains immutable and the draft cannot post another sale.

## Subsequent currency implementation

The multi-currency limitation above describes the original Batch 02.2 checkpoint. Currency support was added later to the local-first workflow; see [Local Workspace Currency](LOCAL-WORKSPACE-CURRENCY.md) for the current behavior, v4 backup compatibility, BDT defaults for legacy records, and the currency-change lock. Supabase-backed routes and migration files remain unchanged.

## Verification results

- `node --test tests/local-inventory.test.mjs`: PASS, 11 tests, 0 failures.
- Isolated Chromium loopback run via `qa/local-first-backup/run-inventory-browser.cjs`: PASS in separate fresh contexts for the v1 workflow and v2 upgrade. It reported preserved v1 records through v3, v1 backup import, receipt allocation/WAC, unchanged draft snapshots and stock, product opening stock, duplicate-line COGS rounding, completed-sale COGS and both operation-ID and draft-level idempotency, insufficient-stock rollback, expense isolation/profit totals, v3 backup validation/merge, v2 invoice/product/customer preservation, and issuance OFF.
- `npm.cmd run typecheck`: PASS.
- `npm.cmd run lint`: PASS with 0 errors and 3 existing `<img>` optimization warnings in `src/app/dashboard/draft-memo/page.tsx` and `src/app/dashboard/page.tsx`.
- `npm.cmd run build`: PASS; Next.js generated the static export.
- `npm.cmd run verify:sql`: PASS (static SQL checks only; no database connection).
- `npm.cmd run perf`: PASS (synthetic local benchmark).
- `npm.cmd test`: 160 passed, 1 failed, 2 skipped. The failure is the existing A6 reference-PDF check: `spawnSync pdfinfo ENOENT` in `tests/draft-memo-a6-geometry.test.mjs` because `pdfinfo` is unavailable in this environment. The two PostgreSQL concurrency/rollback cases remain explicitly skipped by their existing model tests; no database was contacted.
