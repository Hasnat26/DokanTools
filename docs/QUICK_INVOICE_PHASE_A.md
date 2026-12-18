# Phase A: Quick Invoice and shop branding

## Try Quick Invoice

1. Open `/quick-invoice/` and enter your shop name, address, optional phone, currency, and optional logo or Google Maps share URL.
2. Save the shop profile. A QR code appears only for a valid Google Maps URL you provide.
3. Add optional customer details, select a saved catalogue item or enter a custom item, then adjust quantity or unit price.
4. Save the draft, generate the branded A6 PDF, then download or use the device share sheet.

The browser stores the shop profile, logo, map link, catalogue, and drafts in the existing IndexedDB workspace. Export a local JSON backup to keep another copy. The profile fields are backward-compatible optional properties on the existing workspace record, so the IndexedDB database version does not change. Backup export advances additively to version 5; restore continues to accept historical backup versions 1–4.

Catalog items default to no stock tracking. Stock tracking is an explicit opt-in. A draft may optionally reference an already tracked catalog item, but draft save, PDF generation, and sharing never add or deduct stock. Completed sales, purchase receipts, and stock ledger records remain separate actions in the advanced workspace.

The PDF prints the shop logo and provided location QR when present, customer information when supplied, item details, totals in the selected currency, and a clear **DRAFT ONLY — NOT AN ISSUED INVOICE** label. Formal invoice issuance remains OFF.

## Future paid capabilities

Possible future paid features, not implemented in Phase A:

- Advanced inventory
- Demand forecasting
- Material requirements planning (MRP) and markup comparison
- Manual competitor price comparison
- Advanced pricing recommendations

There are no paid subscriptions or market-scraping features in this release.
