# DT-B01-QA-R4 — Historical Backup Compatibility

Date: 2026-12-17

Repository: `Hasnat26/DokanTools`
Branch baseline: `fix/dt-batch-01-backup-integrity`
Starting checkpoint: `82dc9610521f15ed17884a28a9e4990e3c424aa1`

## Scope and provenance

R4 checks synthetic JSON backup envelopes against the current Batch 01 restore API. It does not test IndexedDB database downgrades. No production data or cloud database connection is used.

The additive v1 fixture is derived from `feat/slip-format-and-logo` commit `d33a5cce207e72addff4fd1e79a20f84022baf95`:

- `src/app/local-invoice/page.tsx`: workspace fields `shop_type`, `tax_id`, `map_link`, `service_default`, `logo_data_url`, `paper_size`; invoice fields `invoice_number`, `billing.service_rate`, `billing.vat_rate`, `billing.discount`, `billing.tax_id`, `payment.method`, `payment.txn_id`, and `payment.paid`.
- `src/lib/workspace-settings.mjs`: `settings_version: 3` and normalized `paper_size` workspace setting.
- `src/lib/local-first-store.mjs`: `invoice_number_assigned_at` is persisted with `invoice_number`.
- That source writes `ok.calc.grandTotalMinor` into invoice `total_minor`; the billing-adjusted fixture changes the synthetic subtotal from 5100 to 5355 minor units for a 5% service charge.

All IDs, shop/customer/product names, phone/address values, and timestamps are synthetic. The valid additive fixture keeps the line-derived total at 5100 so its extra historical fields can be checked independently of billing arithmetic.

## Expected matrix

| Fixture | Merge | Replace | Rejection code | Preservation assertion |
|---|---|---|---|---|
| Current Batch 01 v1 envelope | Accept | Accept | — | Successful restore and expected rows |
| Historical v1 envelope with verified additive fields | Accept and preserve/read back/export the fields | Accept and preserve/read back/export the fields | — | Successful restore plus field-by-field checks |
| Historical billing-adjusted total (5100 base, 5355 stored) | Reject | Reject | `INVALID_BACKUP_INVOICE` | Full `workspace`, `invoices`, `products`, and `customers` database snapshot is identical before and after |

The browser page also snapshots the full database around any unexpected failure during an expected-success restore.

## Run commands

Node validator/fixture checks:

```powershell
node --test tests/local-first-invoice.test.mjs
```

IndexedDB restore/readback checks:

```powershell
node qa/local-first-backup/server.cjs
```

Open the printed loopback origin at `/historical-compatibility.html` and click **Run R4 Compatibility QA**. Use only the loopback server and synthetic fixture data.

## Results

- `node --test tests/local-first-invoice.test.mjs`: **19 passed, 0 failed**. Includes synthetic additive-field acceptance and exact `INVALID_BACKUP_INVOICE` validation.
- `node -e "...fetch loopback routes..."` while running `node qa/local-first-backup/server.cjs`: **3/3 HTTP 200** for the R4 page, fixture module, and current store module.
- `git diff --check`: **passed**.
- `npm.cmd test`: **136 passed, 2 failed, 2 skipped**. The unrelated A6 geometry test cannot start `pdfinfo` (`spawnSync pdfinfo ENOENT`); `pdf-sharing-and-generation.test.mjs` cannot resolve `jspdf` (`ERR_MODULE_NOT_FOUND`).
- `npm.cmd run lint`: **blocked**, local `eslint` executable is missing.
- `npm.cmd run typecheck`: **blocked**, local `tsc` executable is missing.
- Manual browser run (user-provided): Page **Historical Backup Compatibility R4**, origin `http://127.0.0.1:60389`; synthetic workspace initialized. R4 valid Batch 01 v1 baseline / merge: **PASS**. R4 historical additive v1 fields restore and export / merge: **PASS**. R4 billing-adjusted total exact rejection and full state preservation / merge: **PASS**. The same three cases in replace mode: **PASS**. Summary: **Passed 6, Failed 0, Total 6, RESULT PASS**. Production data/cloud connections: **none**. This records the user's observed local browser run; Codex did not run it.

The initial PowerShell `npm` invocations were blocked by execution policy; retrying through `npm.cmd` reached the project scripts and produced the results above.

## Limitations

- The current backup envelope has no explicit migration/version contract for the historical additive properties; these checks characterize the current restore API's behavior only.
- The browser result above is user-provided local evidence and has not been independently reproduced by Codex; independent QA remains outstanding.
- This does not validate the historical logo sanitizer, PDF rendering, invoice counter high-water behavior, production data, cloud backup, browser downgrade behavior, or device acceptance.
- No application source change is included in R4.
