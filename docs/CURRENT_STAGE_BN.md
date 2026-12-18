# DokanTools — Current V1 Development Stage

## Current status

**PR #47 software integration is complete.** PR #47 was merged into the `delivery/dokantools-v1-2026-11-19` branch. Merge commit / verified branch HEAD:

`2f257211e5f296d49b7ccf30e50fedcb2530a9f5`

Post-merge CI [Run #199](https://github.com/Hasnat26/DokanTools/actions/runs/45166285135) — all five required jobs PASS. See [PR #47 Post-Merge Closeout](./PR47-POST-MERGE-CLOSEOUT.md) for details.

## Verified software

- Shop Profile create/edit, logo upload/replace/remove, and reload persistence.
- Google Maps URL validation; public shop profile opt-in and QR destination.
- Category create/rename/delete; product create/edit, category association, and persistence.
- Stock-linked catalogue product rename/delete guard.
- Multi-product Draft Memo; quantity, unit price, subtotal, and optional discount/VAT/tax/paid/due validation.
- IndexedDB draft save/edit/reload/delete.
- Fresh A6 PDF generation/download and stale PDF invalidation after line removal/edit.
- Browser Share API payload and unsupported-fallback simulation.
- Category tenant isolation for two synthetic users in disposable local Supabase Auth/PostgREST/RLS.
- PostgreSQL 17 category/stock identity integrity regression.
- Full migration chain reset/apply in disposable local Supabase; migration parity and issuance-off check.

## CI results

| Job | Job ID | Result |
|---|---:|---|
| Chromium authenticated V1 workflow + fresh A6 PDF | 137663956967 | PASS |
| A6 PDF artifact verification | 137663957489 | PASS |
| Unit tests | 137663957547 | PASS |
| PostgreSQL 17 tenant integrity | 137663957570 | PASS |
| Build, lint, typecheck, startup | 137663957626 | PASS |

Unit tests: 113 total; 111 passed, 0 failed, 2 skipped. Chromium test: 1 passed, 0 skipped/unexpected/flaky.

## Invoice issuance control

Invoice issuance is **OFF**. A valid Invoice-First request receives HTTP `423` and `INVOICE_ISSUE_DISABLED_PENDING_PO_APPROVAL`. The database runtime control is seeded as false; table privileges are revoked from the authenticated role; the security-definer transaction RPC checks the disabled control. The API also has a fail-closed guard. No invoice was issued, no production write was made, and no financial transaction was performed.

## Incomplete / NOT VERIFIED

1. Android Chrome native share sheet on a real device.
2. Sending a PDF attachment to a real WhatsApp test recipient and opening it on the recipient side.
3. Physical A6 printer/driver acceptance.
4. Hosted migration, production deployment, environment configuration, and rollback readiness.
5. Backup/restore drill.
6. Full offline transaction outbox/sync and conflict resolution; these are outside PR #47's verified scope.
7. Customer pilot/live onboarding.

The print handler and Web Share behavior were simulated in CI; therefore Android, WhatsApp recipient delivery, and physical printer results cannot be marked PASS.

## PO-controlled boundary

Production deployment, hosted migration, production data changes, invoice issuance activation, customer pilot/live onboarding, and PO-10 scope changes are not authorized without a separate PO decision.

**PM recommendation:** SOFTWARE CLOSEOUT COMPLETE — EXTERNAL ACCEPTANCE PENDING, after the documentation closeout PR is merged. This is not production release authorization.
