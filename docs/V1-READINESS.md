# DokanTools V1 readiness

**Status:** V1 scope is documented; hosted and external acceptance remains pending. This record is not deployment or release authorization.

**Verification checkpoint SHA:** `453370c9c566e65661f5b229dc0202086a9d37c3`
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

The application/test tree at `453370c9c566e65661f5b229dc0202086a9d37c3` was checked locally with synthetic data:

| Check | Result |
|---|---|
| `npm.cmd ci` | PASS from the committed lockfile; installed 491 packages. npm reported 12 audit advisories (1 low, 7 moderate, 2 high, 2 critical) and blocked install scripts for `core-js` and `unrs-resolver`. |
| `npm.cmd test` | PASS: 191 tests; 188 passed, 0 failed, 3 skipped. Two existing Map-oracle tests are model-only; retained-PDF geometry is skipped because `pdfinfo` is unavailable. The IndexedDB v4 backup/restore regression ran and passed. |
| Focused PDF/UI contract tests | PASS: 16/16 (`tests/pdf-sharing-and-generation.test.mjs`, `tests/static-pwa-contract.test.mjs`). |
| `node --test tests/local-backup-roundtrip.test.mjs` | PASS: 1/1 using fake IndexedDB and synthetic records; USD currency, draft total, customer balance, receipt, stock ledger, completed sale, expense and same-workspace ownership survived export, database recreation and restore. |
| `npm.cmd run lint` | PASS: 0 errors, 3 existing `<img>` warnings. |
| `npm.cmd run verify:sql` | PASS: static schema/migration checks only; not a PostgreSQL runtime check. |
| `git diff --check` | PASS. |
| `npm.cmd run build` | PASS: static export generated 16 pages; 3 existing image warnings. |
| `npm.cmd run typecheck` | PASS after the fresh production build regenerated `.next/types`. |

Root causes were an incomplete `node_modules` tree despite the lockfile declarations and stale ignored `.next/types` from a prior route tree. `npm ci` restored the declared Capacitor CLI and fake IndexedDB dependencies; a clean Next production build regenerated route types. No manifest or lockfile changes were required. Poppler `pdfinfo` is not installed, so the retained reference-PDF geometry test remains skipped; no system packages were installed.

## Remaining external acceptance gates

- Review the 12 dependency audit advisories reported during `npm ci`; no dependency audit remediation was part of this checkpoint.
- Install/enable Poppler in the verification environment if the retained reference-PDF geometry test must run; it is not required for the A6 generator unit tests.
- Record a current hosted preview and demo against an approved non-production environment.
- Complete provider-native backup and separate-target restore rehearsal with measured recovery point/time; no hosted recovery evidence is claimed.
- Complete independent Auth/PostgREST review and any required owner approval; keep historical CH-4 tests labeled to their legacy schema.
- Complete physical A6 printer, Android native sharing, and recipient-delivery acceptance only if those Phase 2 capabilities are pursued.

No hosted or physical acceptance is claimed. No production database was contacted and no deployment was performed.
