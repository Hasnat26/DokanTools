# Local Workspace Currency

**Status:** Implemented for the browser-local invoice and inventory workspace. Invoice issuance remains OFF.

## Behavior

- New browser-local workspaces start in BDT and may select BDT, INR, PKR, USD, EUR, GBP, AED, SAR, CAD, AUD, JPY, or KWD before financial records are created.
- Amount entry and display use the selected ISO 4217 currency's fraction digits (including zero digits for JPY and three for KWD). Amounts remain integer minor units in IndexedDB.
- The workspace currency is saved with product, customer (including any balance), receipt, stock movement, expense, completed-sale, and invoice/draft records. Drafts and generated A6 PDFs preserve the currency code and selected-price snapshot.
- Currency changes are rejected after a product, invoice, receipt, stock movement, completed sale, operating expense, or non-zero customer balance exists. The IndexedDB transaction checks the financial stores together with the workspace write. A clear explanation is shown in the workspace.
- Version 1, 2, and 3 backups without a currency field mean BDT. Version 4 backups store the workspace currency and currency code on each financial record. Import into a workspace with another currency fails closed; there is no conversion or exchange-rate feature.
- The database object-store structure remains version 3; currency is an additive field. Existing invoice/product/customer/inventory/sale/expense records are preserved without amount changes.

## Scope boundary

Currency selection applies to the local-first route. The legacy account-backed routes `/dashboard`, `/dashboard/baki`, `/dashboard/draft-memo`, and `/dashboard/memo`, plus `src/lib/utils.ts`, `src/lib/invoice-domain.mjs`, and `src/lib/invoice-contract.ts`, retain their existing BDT-specific data model and formatting. They are not converted or relabeled by this change. They need a separate schema and migration plan before multi-currency can be supported there. The legacy draft-memo flow also keeps two-decimal BDT entry precision. This implementation does not change those routes or their existing customer records.

## Verification

Focused unit tests cover ISO fraction digits, parsing/formatting, invoice calculation, legacy BDT backup compatibility, v4 currency validation, and draft currency snapshots. The isolated loopback IndexedDB browser test covers selection persistence, local stock and draft snapshots, a v4 export/restore, the post-record lock, and rejection of a legacy BDT import into a KWD workspace. See the current checkpoint's test output in the pull request/commit review.

Synthetic data only. No hosted database or exchange-rate service is used.
