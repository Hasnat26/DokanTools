# DokanTools V1 readiness

**Status:** V1 scope is documented; hosted and external acceptance remains pending. This record is not deployment or release authorization.

**Application and regression-test SHA:** `75c5681a5b80440a6175bf5b9da96ec9ab1f9a8e`
**Invoice issuance:** OFF. Local invoice PDFs are drafts, not issued invoices.

## Included and verified in the local application

- Browser-local workspace, catalogue/customer records, invoice drafts, inventory costing and stock movements, completed sales and operating expenses. Currency is stored with the workspace and financial records; there is no exchange-rate conversion.
- Versioned local JSON backup and restore, including legacy BDT compatibility and current currency-aware record validation. Manual Google Drive appData backup is optional and is not synchronization.
- V1 local-first PDF: currency-aware, one-page A6 portrait (105 × 148 mm), overflow rejection, and `DRAFT ONLY - NOT AN ISSUED INVOICE` marker. Download is available. Web Share file support is attempted where available; fallback instructions tell the user to attach the downloaded PDF in WhatsApp. DokanTools cannot confirm sending or delivery.
- Workspace and tenant isolation checks, additive IndexedDB schema upgrades and issuance-off safeguards remain in place.

## Included with limitations

- PDF geometry and content are tested digitally. No physical printer, driver, paper calibration, Android share sheet, WhatsApp send, or recipient delivery was verified.
- Local-first records are stored in the browser profile. Browser storage can be cleared; users need their own exports/backups. Drive backup requires owner OAuth configuration and real-account acceptance.
- Legacy account-backed Supabase screens remain a separate architecture and retain their existing limitations. CH-4 historical API tests do not describe the current local-first route.

## Deferred to Phase 2

- A4 PDF/printer support; 58 mm and 80 mm thermal-printer workflows.
- Physical printer calibration and acceptance; native Android PDF sharing verification.
- Advanced billing, VAT and service charges.
- Formal invoice numbering and issuance. Issuance remains OFF unless separately authorized and implemented.

Historical generators, samples, tests and acceptance artifacts remain in Git for reference; they are not V1 feature claims.

## Historical evidence and boundaries

- A6 print protocol and 2026-11-19 acceptance register: physical printer gate was BLOCKED. PDF geometry is not physical-print evidence.
- Delivery/recovery snapshot `357a69690d43f640b2850f900bb871c79e8eda0a`: provider-neutral PostgreSQL restore procedure only; hosted backup/restore drill was NOT RUN.
- CH-4 local Supabase QA tip `bb41352e044f3bea562963cc374aa521efa5e146`: historical local GoTrue/PostgREST/RLS runtime tests. Exact-tip CI Run `43164072922` is evidence for that disposable legacy candidate only, not hosted/current-main acceptance.
- PostgreSQL concurrency/rollback and local preview notes are scoped to their recorded local disposable environments and exact tested commits. They do not establish hosted recovery or a public release.

## Automated checks

The application/test tree at `75c5681a5b80440a6175bf5b9da96ec9ab1f9a8e` was checked locally with synthetic data:

| Check | Result |
|---|---|
| `npm.cmd test` | PASS: 191 tests; 187 passed, 0 failed, 4 skipped. Two existing Map-oracle tests are intentionally skipped; the retained-PDF check skipped because `pdfinfo` is unavailable; the IndexedDB backup round-trip skipped because `fake-indexeddb` is absent from this checkout. |
| Focused PDF/UI contract tests | PASS: 16/16 (`tests/pdf-sharing-and-generation.test.mjs`, `tests/static-pwa-contract.test.mjs`). |
| `npm.cmd run lint` | PASS: 0 errors, 3 existing `<img>` warnings. |
| `npm.cmd run verify:sql` | PASS: static schema/migration checks only; not a PostgreSQL runtime check. |
| `git diff --check` | PASS. |
| `npm.cmd run typecheck` | BLOCKED: stale `.next/types` references removed `src/app/shop/[shopId]/page.ts`; `capacitor.config.ts` also cannot resolve missing `@capacitor/cli`. |
| `npm.cmd run build` | BLOCKED during type validation by missing `@capacitor/cli`. |

No packages were installed. The backup round-trip regression is enabled when the declared `fake-indexeddb` dev dependency is available; it has not passed in this checkout. The retained reference-PDF geometry check also needs Poppler `pdfinfo`.

## Remaining external acceptance gates

- Obtain current exact-main CI and a successful production build/typecheck in a complete dependency checkout.
- Run the IndexedDB v4 backup/restore regression with installed test dependencies; verify currency, drafts, receipt/stock ledger, completed sale, customer balance and expenses remain unchanged.
- Record a current hosted preview and demo against an approved non-production environment.
- Complete provider-native backup and separate-target restore rehearsal with measured recovery point/time; no hosted recovery evidence is claimed.
- Complete independent Auth/PostgREST review and any required owner approval; keep historical CH-4 tests labeled to their legacy schema.
- Complete physical A6 printer, Android native sharing, and recipient-delivery acceptance only if those Phase 2 capabilities are pursued.

The GitHub remote could not be reached during this work, so remote SHA verification and push remain pending. No deployment was performed.
