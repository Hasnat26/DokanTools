# Batch 02.1 IndexedDB Browser Runtime Evidence

**Run date:** 2026-12-17
**Tested source checkpoint:** `9a5e3d4b8dbfd17caa31a3640eac9ce5aeef1e9a`
**Branch:** `fix/dt-batch-01-backup-integrity`
**Browser:** Playwright Chromium Headless Shell `160.0.8195.19`
**Origin:** IPv4 loopback (`http://127.0.0.1:61870`)
**Data:** Synthetic records only

## Isolation

The test ran from `qa/local-first-backup/server.cjs` in a fresh Playwright browser context. The QA page verified its origin was exactly `127.0.0.1`, deleted only the `dokantools-local-first` database in that fresh context, seeded a synthetic IndexedDB v1 database, and then exercised the application’s real IndexedDB store module. No Supabase, Cloudflare, hosted database, credentials, or real shop/customer data were used. No package manifest was changed.

## Browser result

```text
Origin: http://127.0.0.1:61870
PASS: Fresh synthetic IndexedDB v1 stores and invoice/product/customer records seeded
PASS: V1-to-v2 upgrade retained invoice, product, customer, and workspace records
PASS: Historical schema-version-1 backup imported into the upgraded v2 workspace
PASS: Opening stock and receipt movements match expected ledger arithmetic and on-hand balances
PASS: Direct inbound cost allocation is deterministic and reconciles exactly; moving weighted-average costs match expected values
PASS: Suggested catalog price is BDT 140.00; saved shopkeeper catalog price remains BDT 150.00
PASS: Draft create/edit preserved product and selected-price snapshots and did not change stock
PASS: Invoice issuance feature flag remains false and guard rejects issuance

BATCH 02.1 BROWSER RUNTIME RESULT: PASS
```

## Assertions exercised

- The v1 invoice, both v1 products, customer, and workspace survived the transactional v2 upgrade; `purchaseReceipts` and `stockMovements` were present afterward.
- A historical v1 backup imported its invoice (including `INV-000007`), product, and customer after upgrade.
- Opening stock for the synthetic notebook produced a quantity of `2.000` and value of BDT 200.00. A two-product receipt recorded the expected two receipt movements.
- BDT 1.01 freight allocated as BDT 0.29 and BDT 0.72 by extended purchase value, with the allocated total reconciling to BDT 1.01.
- Moving weighted-average results were BDT 106.76 per notebook (3 on hand; inventory value BDT 320.29) and BDT 300.72 per pen (1 on hand; inventory value BDT 300.72).
- A 30% markup and BDT 5.00 round-up increment suggested BDT 140.00 for the notebook; the saved catalog price remained BDT 150.00.
- Creating and editing a product-linked draft retained product ID and selected catalog-price snapshot. On-hand quantities and inventory values were unchanged.
- `INVOICE_ISSUANCE_ENABLED` was `false`, and `assertInvoiceIssuanceDisabled()` rejected the action with `INVOICE_ISSUE_DISABLED_PENDING_PO_APPROVAL`.

## Reproduction

From the repository root, start `node qa/local-first-backup/server.cjs`, open the printed loopback origin at `/inventory-v2-runtime.html` in a fresh browser profile, and inspect the final line for `BATCH 02.1 BROWSER RUNTIME RESULT: PASS`. The harness uses a fixed synthetic database name; use a fresh browser profile for each run.
