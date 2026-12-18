# Quick Invoice V1 release checklist

**Release state: Preview-verified software candidate; external acceptance is still required before broad market release.**

## Verified in this repository

- [x] Quick Invoice is the primary browser-local entry point; advanced inventory and profit tools remain separate.
- [x] Shop profile supports name, address, optional phone, optional validated logo, currency, and an optional validated Google Maps URL. A location QR is generated only from the supplied URL.
- [x] Catalogue and custom lines support editable units, quantities, and selling prices. Currency amounts remain workspace-scoped and are not converted.
- [x] Drafts are stored in IndexedDB. Save, duplicate, reopen, delete, PDF generation, and sharing do not record a completed sale or move stock.
- [x] A6 PDFs remain one page, carry draft/not-issued wording, and reject layout overflow rather than silently clipping or shrinking content.
- [x] Backup schema v5 preserves shop branding and accepts historical backup versions 1 through 4. Restore validates before applying changes and relies on a single IndexedDB transaction for atomic recovery.
- [x] Invoice issuance remains OFF; no formal invoice number is allocated by Quick Invoice.

### Automated checks

- [x] `npm test` (196 passed, 0 failed, 3 skipped at the verified checkpoint).
- [x] `npm run typecheck`, `npm run lint`, `npm run build`, `npm run verify:sql`, and `git diff --check`.
- [x] Isolated desktop and mobile Playwright workflow against the local app, including offline reload, backup failure/recovery, and draft history actions. The same runner is used for hosted Preview acceptance.
- [x] Production dependency audit: zero vulnerabilities.

## Known limitations

- Shop data and drafts are local to the browser profile and device. Users must export and protect backups when changing devices or browser profiles.
- Browser file sharing depends on platform support. The WhatsApp fallback requires the user to download and attach the PDF; DokanTools does not send messages or report delivery.
- Browser automation verifies PDF generation and A6 page dimensions. It does not substitute for device-native share-sheet acceptance.
- Clearing browser site data can remove local records unless the user has a backup.
- The full `npm audit` reports five moderate advisories in the development-only ESLint chain (`eslint → file-entry-cache → flat-cache → rimraf → glob`). There are no high or critical advisories. The suggested automated repair requires a breaking ESLint 10 upgrade; no dependency changes were made for this phase.

## External acceptance required before broad market release

- [ ] Product owner accepts the supported currencies, wording, and draft-only workflow.
- [ ] A designated tester verifies Android and iOS share-sheet behavior. Any WhatsApp delivery rehearsal must use synthetic content and a consenting test recipient.
- [ ] Product owner confirms privacy copy, backup instructions, browser-support policy, and customer-support route.
- [ ] Product owner reviews any country-specific legal or tax obligations before marketing or enabling formal invoice issuance.

Physical A6 printer review is deferred with printer integration. The V1 scope creates a downloadable/shareable PDF and does not operate printers.

## Decision required before official invoice numbering or issuance

Issuance must stay disabled until the product owner and qualified local accounting/legal reviewer approve, in writing:

1. Applicable jurisdiction and required invoice fields, tax identifiers, tax treatment, language, currency, and retention period.
2. Numbering scope and format (per shop, legal entity, fiscal year, or other rule), uniqueness guarantees, reset policy, and how offline devices avoid collisions.
3. Issued-document immutability, correction/cancellation rules, credit notes, audit history, and duplicate/retry behavior.
4. An accountable release owner, target infrastructure, database migrations, backups/recovery objectives, access controls, and an evidenced rollback plan.
5. Acceptance tests and a separate production release approval.

Only after these decisions are implemented and independently verified may the default-off runtime and database issuance gates be reconsidered. No formal invoice number should be inferred from a saved draft ID.

## Deferred to Phase 2

- Advanced inventory workflows and demand forecasting.
- Competitor price comparison and market scraping.
- Paid subscriptions or payment collection.
- Physical printer integration and printer-dialog automation.
- Advanced billing, tax adjustment, receivables, and formal invoice issuance.
