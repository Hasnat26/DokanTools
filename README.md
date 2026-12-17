<div align="center">
  <img src="docs/assets/dokantools-social-preview.png" alt="DokanTools — mobile-first shop management for independent retailers" width="100%" />

  <h1>DokanTools</h1>
  <p><strong>Practical shop management for independent retailers, wherever they trade.</strong></p>
  <p>Start with private, browser-local inventory, purchase costing, expenses, and invoice drafts. Bangladesh is an initial market, not a product boundary.</p>

  <p>
    <a href="#quick-start"><img alt="Open the local workspace" src="https://img.shields.io/badge/OPEN-LOCAL_WORKSPACE-16845b?style=for-the-badge" /></a>
    <a href="https://github.com/Hasnat26/DokanTools/issues"><img alt="Report an issue" src="https://img.shields.io/badge/REPORT-AN_ISSUE-26364a?style=for-the-badge" /></a>
    <a href="https://github.com/Hasnat26/DokanTools/releases"><img alt="View releases" src="https://img.shields.io/badge/VIEW-RELEASES-c28b48?style=for-the-badge" /></a>
  </p>

  <p><code>Browser-local by default</code> · <code>12 workspace currencies</code> · <code>Invoice issuance OFF</code></p>
</div>

## A quick look

These are genuine screenshots of the current local application. The sample product and draft are synthetic demo data; no real shop or customer records are shown.

<p align="center">
  <img src="docs/screenshots/local-workspace-desktop.png" alt="DokanTools local workspace on desktop with synthetic Demo Notebook product and draft" width="88%" />
  <br />
  <em>Desktop · synthetic demo data</em>
</p>

<p align="center">
  <img src="docs/screenshots/local-workspace-mobile.png" alt="DokanTools local workspace on a mobile viewport" width="34%" />
  <br />
  <em>Mobile · synthetic demo data</em>
</p>

## Current product scope

| Status | What it means today |
| --- | --- |
| **Implemented · local-first** | Browser-local workspace, product catalogue, opening stock and stock-movement ledger, purchase receipts, direct inbound-cost allocation, perpetual moving weighted-average cost, markup and round-up suggestions, operating expenses, completed-sale stock/COGS posting, gross/net profit summary, local backup import/export, and A6 draft PDF generation. |
| **Implemented · currency** | New workspaces can select BDT, INR, PKR, USD, EUR, GBP, AED, SAR, CAD, AUD, JPY, or KWD. Formatting follows ISO currency precision. Currency locks after financial history exists. No exchange rates or automatic conversion are used. |
| **Limited** | Local data belongs to the browser profile and device. There is no cross-device synchronization or concurrent-edit service. Google Drive backup is optional and requires owner-authorized OAuth configuration. Older account-backed pages remain a separate, limited Supabase-backed experience with their existing BDT assumptions. |
| **OFF** | Invoice issuance. A completed sale records a local sale and stock movement; it does not create or issue an invoice. |
| **Planned / policy pending** | Cross-device sync and conflict handling, correction/reversal and returns workflows, and any future invoice-issuance capability require separate design and approval. |

### Important data behavior

- Existing local workspaces and legacy v1/v2/v3 backups are interpreted as BDT. The v4 backup records ISO currency codes and preserves them in financial snapshots.
- Changing currency after products with prices, invoices, purchases, stock movements, completed sales, operating expenses, or customer balances exist is blocked. Importing a backup into a differently configured currency workspace is rejected. DokanTools does not convert or relabel those amounts.
- Saving or editing a draft and generating, downloading, or sharing its PDF do not change stock. Only the explicit **Record completed sale** action updates stock and weighted-average COGS.
- Local data is not a substitute for a tested off-device backup. Export a backup and store it somewhere safe.

## Quick start

### Run the browser-local workspace

Requirements: Node.js 20 or newer.

```bash
npm ci
npm run dev
```

Open [http://localhost:3000/local-invoice/](http://localhost:3000/local-invoice/). The local workspace uses IndexedDB in that browser profile and does not need Supabase credentials. Start with synthetic records if you are evaluating the workflow.

The rest of the application includes older account-backed routes. Their setup and data behavior differ from the browser-local workspace; do not treat those routes as proof of local-first operation.

## Screens, workflows, and checks

- **Inventory and costing:** create products, record opening stock and purchase receipts, allocate freight/handling by extended purchase value, and review moving weighted-average landed cost.
- **Prices:** review a markup-based, upward-rounded suggestion, then explicitly save the selling price you choose.
- **Drafts:** select catalogue products and retain a product, price, and currency snapshot. PDF output is a draft document, not an issued invoice.
- **Expenses and profit:** keep operating expenses separate from acquisition costs. Gross profit is completed-sale revenue less weighted-average COGS; net profit is gross profit less operating expenses for the selected period.
- **Backups:** JSON export/import is browser-local. Version 1, 2, and 3 backups retain BDT meaning; version 4 stores currency explicitly.

Run the main local checks:

```bash
npm run lint
npm run typecheck
npm test
npm run verify:sql
npm run perf
npm run build
```

## Roadmap

1. Continue isolated browser QA for inventory, backup recovery, mobile workflows, and A6 output.
2. Design auditable corrections, reversals, returns, and damaged-stock handling before adding those workflows.
3. Decide whether and how local data should synchronize across devices, including identity, encryption, conflict policy, and recovery.
4. Keep invoice issuance disabled until its product policy, authorization, and operational gates are explicitly approved.

See [Batch 02 inventory and costing design](docs/implementation/BATCH-02-INVENTORY-COSTING-DESIGN.md), [Batch 02.1 inventory foundation](docs/implementation/BATCH-02.1-LOCAL-INVENTORY-FOUNDATION.md), [Batch 02.2 sales and expenses](docs/implementation/BATCH-02.2-LOCAL-SALES-AND-EXPENSES.md), and [currency support notes](docs/implementation/LOCAL-WORKSPACE-CURRENCY.md).

## Contributing

Bug reports and focused improvements are welcome. Please use synthetic data in issue reports, include the route and browser, and never attach credentials, customer records, or an unredacted backup.

- [Report an issue](https://github.com/Hasnat26/DokanTools/issues)
- [Review contribution guidance](CONTRIBUTING.md)
- [Browse releases](https://github.com/Hasnat26/DokanTools/releases)

If this project is useful to your shop or your work, consider [starring the repository](https://github.com/Hasnat26/DokanTools).

## Project history and audit records

The links below preserve earlier release decisions and validation evidence. Historical claims describe their checkpoint and are not assertions of current hosting, production acceptance, or invoice authorization.

- [V1 release readiness tracker](docs/V1-RELEASE-READINESS-TRACKER.md) and [release runbook](docs/V1-RELEASE-READINESS-RUNBOOK.md)
- [PR #47 post-merge closeout](docs/PR47-POST-MERGE-CLOSEOUT.md) and [PR #47 scope and decisions](docs/PR47-SCOPE-AND-DECISIONS.md)
- [Browser-first/local-first architecture audit](docs/ARCHITECTURE-AUDIT-BROWSER-FIRST-LOCAL-FIRST.md) and [architecture diagram](docs/ARCHITECTURE-BROWSER-FIRST-LOCAL-FIRST.md)
- [Historical backup compatibility evidence](qa/local-first-backup/EVIDENCE-QA-R4.md) and [Batch 02.1 IndexedDB browser evidence](qa/local-first-backup/EVIDENCE-BATCH-02.1-INDEXEDDB-BROWSER-RUNTIME.md)
- [PostgreSQL invoice integration evidence](docs/engineering-history/INVOICE_POSTGRES_INTEGRATION_RUN_2026-12-17.md)
- [Static Pages hosting notes](docs/CLOUDFLARE-PAGES-STATIC-DEPLOYMENT.md) and [Google Drive backup setup](docs/GOOGLE-DRIVE-BACKUP-SETUP.md)

## Repository presentation handoff

GitHub repository settings are intentionally unchanged. See [the presentation handoff](docs/engineering-history/GITHUB-PRESENTATION-HANDOFF.md) for a suggested repository description and topics, plus the manual Social Preview upload steps. The preview image is included at [`docs/assets/dokantools-social-preview.png`](docs/assets/dokantools-social-preview.png).
