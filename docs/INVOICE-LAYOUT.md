# V1 PDF and sharing behavior

## Active local-first flow

`/local-invoice` uses `src/lib/draft-memo-pdf.mjs`. It generates one fixed A6 portrait (105 × 148 mm) draft PDF in the browser, formats amounts with the workspace ISO currency code and its precision, rejects content overflow, and marks the document `DRAFT ONLY - NOT AN ISSUED INVOICE`. PDF output is generated on demand and held in memory; it is not a formal invoice and does not issue a number.

The page offers **Download PDF** and Web Share file sharing where supported. When file sharing is unavailable or fails, download the PDF and attach it as a Document in WhatsApp or another app. The user completes sending in that app; DokanTools cannot confirm delivery. No physical printer or native Android share-sheet acceptance is claimed.

## Other generators retained

- `src/lib/legacy-draft-memo-pdf.mjs` supports the legacy account-backed dashboard draft-memo flow. It uses fixed A6 and has an explicit optional continuation mode. It is distinct from the V1 local-first generator.
- `src/lib/invoice-slip-pdf.mjs` is historical/legacy slip work for 58 mm and 80 mm slips and a separate A6 layout. It is not exposed by the V1 local-first flow. Its geometry and tests do not constitute printer acceptance.

## Deferred to Phase 2

- A4 PDF layout and printer workflow.
- 58 mm and 80 mm thermal-printer workflows.
- Physical printer calibration, driver testing and acceptance.
- Native Android PDF sharing verification on a device.
- Advanced billing, VAT and service-charge workflows.
- Formal invoice numbering and invoice issuance.

Invoice issuance remains OFF. Preserve historical generators, fixtures, assets and acceptance records for future review; do not treat them as active V1 features.

## Verification boundaries

Automated PDF tests check currency text, A6 page geometry, one-page output, overflow rejection, draft labeling and Web Share fallback states. These checks do not prove physical print size, printer-driver behavior, Android sharing, WhatsApp sending or recipient delivery. Physical and hosted acceptance require separate current evidence.
