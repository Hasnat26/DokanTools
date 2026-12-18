# ADR-0001 — DokanTools product direction (web PWA + Android wrapper)

Status: PROPOSED (PM/consultant recommendation; PO approval required before commit to the repository)
Date: 2026-12-11
Audit basis: branch `feature/browser-first-local-first-pwa-2026-11-24` at `0bcf14d` (PR #55, draft)

## 1. Product statement

DokanTools is a free, open-source, offline-first billing and shop-records tool for small food shops in rural Bangladesh.
It issues a professional, English-language invoice (hotel-bill style) that a customer, for example an employee of a multinational company on a site visit, can submit as an expense receipt.
The same invoice data feeds the shop's own daily sales and, later, inventory and cost records.

Users: (1) shopkeeper on an Android phone, sometimes a laptop; UI in Bangla. (2) customer who receives a PDF by WhatsApp; invoice in English.

## 2. Decisions

| # | Decision | Rationale |
|---|---|---|
| D1 | One TypeScript codebase: static PWA (Next.js export) deployed on Cloudflare Pages, wrapped with Capacitor for the Android app | One invoice renderer on every surface; no server cost; consistent with PO-approved PR #55 direction |
| D2 | Local-first: all invoice, menu and sales data lives on the device (IndexedDB in the browser, same storage in the Capacitor shell) | Works without internet; internet only needed to send via WhatsApp |
| D3 | No required backend. Backup/restore through user-owned export file and optional Google Drive appData backup (already in the branch) | Keeps the product independent and free to run |
| D4 | Legacy Supabase features (stock, memo, baki, public shop page) are NOT part of the standalone path; they are frozen and replaced by local-first modules in later phases | Removes the dependency the PO does not want |
| D5 | Invoice language is English only; UI is Bangla. Every menu item requires an English name; a food preset catalogue ships with both names | Invoice must be accepted in multinational finance workflows |
| D6 | Currency prints as `BDT`. The app never prints or invents VAT/BIN/tax numbers; a number is printed only if the shopkeeper entered it | Avoids fabricated tax identifiers |
| D7 | License stays MIT (present in repo). Brand name/logo "DokanTools" is reserved by the owner through the official Play listing and signing key, not through the code license | MIT maximises adoption; protection of the official app comes from signing keys and the store listing |
| D8 | Public by default; secret only: signing keys, API/OAuth secrets, real shop data, any future invoice-signing private key | Blueprint stays reproducible; official builds stay trustworthy |
| D9 | Invoice issuance guard stays OFF until the PO approves activation (existing control) | Existing governance gate |

## 3. Audit facts (FACT = verified in this session)

- FACT: `main` is still the old Supabase web starter; the local-first PWA lives in PR #55 (base = delivery branch, not `main`).
- FACT: PWA branch: `npm ci` OK, lint 0 errors / 3 warnings, typecheck clean, 134 tests (132 pass, 0 fail), static build OK.
- FACT: history scan found no literal JWT, `sb_secret_`/`sb_publishable_`, GitHub token or AWS key patterns; only env-var references. Tracked env files are the two `*.example` files.
- FACT: `product-presets.ts` has Bangla names only (no English field), 12 food items.
- FACT: no Capacitor/Android project exists in the repository.
- UNVERIFIED: physical Android share sheet, WhatsApp delivery, A6 printing (Issue #51 open); Google OAuth client/origin not configured; no Cloudflare Pages project deployed.
- UNVERIFIED: whether the owner's employer accepts shopkeeper-generated invoices as expense receipts.

## 4. Phased scope

| Phase | Scope | Exit criterion |
|---|---|---|
| 1 | English hotel-style invoice, menu with English names + food preset catalogue, local save, PDF, share | Issue #51 evidence recorded on a real phone |
| 2 | Android shell (Capacitor) on Play internal testing; daily sales summary; export/backup | APK installed on a real device, invoice shared on WhatsApp |
| 3 | Purchases (kg-priced), per-plate cost estimate, stock | Cost report reconciles with entered purchases |
| 4 | Other verticals (tea stall, street food, small grocery) via presets | Preset packs, no core change |

## 5. Risks

1. Expense-receipt acceptance by employers is unverified and is the main external dependency. Action: PO asks finance/travel policy owner in writing before investing in layout polish.
2. Browser storage can be evicted. Mitigation: persistent-storage request, backup nudges, native shell storage on Android.
3. Open code can be forked and used to print false invoices. Mitigation is trust signals (location QR, sequential number), not code secrecy.
4. Governance load (CH-1..CH-4 roles, many gated PRs) is heavy for a free solo project; PO should decide whether to simplify.
5. Play Store requirements (developer account fee, testing rules) are UNVERIFIED here; check the current Play Console policy before planning the release date.

## 6. Open decisions for the PO

1. Approve D1–D9 (or amend).
2. Who confirms the employer receipt policy, and by when.
3. Cloud sync between devices: not in Phase 1; revisit after Phase 2.
4. Who creates and holds the Play developer account and upload keystore.

## 7. Integration QA findings (branch `integration/v1-android-invoice`, 2026-12-11)

FACT: Android wrapper (`0a96068`) + English hotel-style invoice (`4c9913f`) merge without conflicts. Lint 0 errors / 3 warnings, typecheck clean, 150 tests (148 pass, 0 fail, 2 pre-existing skips), static build OK, `cap sync android` OK.

Defects / gaps still open (not fixed in this branch):
1. HIGH — Single A6 slip holds only about 9 short or 5 long item rows. The local-invoice page does not enable continuation pages, so a larger order fails instead of printing. Fix: enable continuation or an A5/A4 option on the local-invoice path.
2. HIGH — Invoice numbers are not persisted; no sequential counter is wired. Sequential numbering is a core trust signal. Fix before any real use.
3. MED — Custom (non-preset) products need a manually entered English name; there is no `english_name` column in the legacy database. The UI must guide shopkeepers who type Bangla (the PDF generator throws `ENGLISH_TEXT_REQUIRED`).
4. MED — minSdk 24: Android 7–9 may require storage permission for the native "save to Documents" path. UNVERIFIED; test on an old handset.
5. UNVERIFIED — Gradle `assembleDebug`, APK install, native share sheet, WhatsApp delivery, physical A6 print, Google OAuth inside the WebView, `npm audit` findings.
6. Test file imports `.ts` presets directly; requires Node >= 22.18.
