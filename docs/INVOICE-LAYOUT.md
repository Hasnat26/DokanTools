# Invoice layout (local-invoice path)

Status: implemented in `src/lib/invoice-slip-pdf.mjs` (layout), `src/lib/shop-logo.mjs` (logo rules),
`src/lib/shop-logo-canvas.ts` (browser canvas), `src/lib/workspace-settings.mjs` (migration/restore).
The legacy dashboard draft-memo page still uses `createDraftMemoPdf` (fixed A6, optional continuation); the local path never does.

## Paper sizes (default: 80 mm slip)

| id | Paper | Page | Body font |
|---|---|---|---|
| `slip80` (default) | 80 mm slip | 80 mm wide, height computed from content, minimum 100 mm | 7.5 pt |
| `slip58` | 58 mm slip | 58 mm wide, height computed, minimum 100 mm; description wraps on its own line above a Qty / Rate / Amount row | 7 pt |
| `a6` | A6 | fixed 105 x 148 mm | 7 pt, shrinking to 5.5 pt, then error |

The choice is made in the Bangla shop settings and stored as `paper_size` on the workspace record (the shop default).

## Always one page

Slips are built in two passes: the layout is measured on a tall scratch document, then the real jsPDF document is created with
exactly that height (plus a 4 mm bottom margin, minimum 100 mm) and drawn again. There is no continuation path and no
`Page x/y`; `allowContinuation` is ignored by `createInvoicePdf`, and the generator throws if a document would have more than
one page. A slip taller than 2000 mm is rejected (`SLIP_TOO_LONG`). A6 is single-page only: if the content cannot fit even at
5.5 pt it throws `InvoiceOverflowError` (`A6_OVERFLOW`) and the UI tells the shopkeeper (Bangla) to choose the 80 mm slip.

## Content (top to bottom)

Logo (if stored), shop name, address, `Tel:`, `BIN:` (only when VAT > 0 and entered), `INVOICE`, Invoice No, Date / Time, Table and
Customer (only when given), item table (long English names wrap), Subtotal, Discount, Service Charge (x%), VAT (x%), GRAND TOTAL,
Paid / Due, `Payment Method:` and `Txn ID:`, Google Maps QR (22 mm on slips, 15 mm on A6; only when a map link is entered),
`Thank you for your visit!`, the computer-generated note, and `DRAFT - NOT AN ISSUED INVOICE` while issuance is OFF
(`INVOICE_ISSUANCE_ENABLED` is unchanged). Money rules are in `BILLING-RULES.md`. The PDF is English only.

## Shop logo

- Upload / replace / remove in the Bangla shop settings. Accepted input: PNG, JPEG, WebP up to 12 MB.
- Normalised in the browser with a canvas before storage: decode (EXIF orientation honoured by `createImageBitmap`), scale down
  only so the longest side is <= 256 px (aspect ratio kept), flatten transparency on white, re-encode PNG, require <= 64 KB and
  the `validateShopLogoFile` limits (>= 32 px per side). If the PNG exceeds 64 KB the canvas retries at 192 px, then 128 px;
  after that the upload is rejected with a Bangla message.
- Stored as `logo_data_url` on the workspace record in IndexedDB. DB version 3 changes no stores; existing workspaces are migrated
  additively on open (`paper_size` defaults to `slip80`; an invalid logo is dropped, nothing else is touched).
- Included in the JSON / Google Drive backup (the backup `workspace` object; `schemaVersion` stays 1). On restore the logo is
  re-validated, and in merge mode a backup made before v3 never removes the logo or paper size already on the device.
- Printed automatically on every invoice, centred at the top, 14 mm tall (12 mm on A6), width capped at 50% of the content
  width, aspect ratio preserved, never stretched. No logo means nothing is printed (no placeholder).

## Print caveat: UNVERIFIED

The slip geometry assumes 4 mm side margins (72 mm printable on 80 mm paper, 50 mm on 58 mm paper). Printing these PDFs on a thermal
printer from a phone or browser has NOT been verified: print dialogs may add their own margins or scale-to-fit, Android print
services often assume A4/A6 media, and some thermal drivers need the exact media size registered. Do a test print on the actual
printer before relying on it; sharing the PDF (WhatsApp, Drive) is the verified-by-rendering path only.

## Tests

`tests/invoice-slip.test.mjs`: page size and height rules, 30 long-named items on 80 mm and 58 mm = one page, A6 overflow code,
logo placement and canvas-pipeline logic (synthetic generated PNG, no real brand marks), storage / export / restore / migration
against fake-indexeddb. Review samples: `node scripts/slip-samples.mjs <outDir>`.
