<div align="center">

# DokanTools

### Practical, browser-based shop management for independent retailers

Track products, stock, purchase costs, completed sales, and operating expenses in a workspace stored in your browser. DokanTools is built for clear day-to-day shop workflows, with invoice issuance intentionally disabled.

[Open the local workspace](#quick-start) · [Explore the design concept](docs/design/DokanTools_Design_Package/DokanTools_UI_Preview.html) · [Report an issue](https://github.com/Hasnat26/DokanTools/issues)

<img src="docs/design/DokanTools_Design_Package/assets/social-preview-1280x640.png" alt="DokanTools repository cover design concept" width="100%" />

![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs) ![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript) ![License](https://img.shields.io/badge/License-see%20LICENSE-informational)

</div>

## At a glance

- **Browser-local workspace:** products, stock movements, purchases, sales, expenses, and drafts are stored locally in the browser using IndexedDB.
- **Inventory costing:** record opening stock and purchase receipts, allocate direct receipt costs, and follow moving weighted-average cost.
- **Sales and profit:** record a completed sale as a separate action that updates stock and cost of goods sold (COGS); review gross and net profit for a date range.
- **Currency selection:** choose a supported workspace currency before financial records are created. Amounts are never automatically converted, and currency becomes locked after financial history exists.
- **Draft documents only:** save a draft and generate an A6 PDF. Invoice issuance is **OFF**; a draft or PDF is not an issued invoice.

> **Data stays in this browser by default.** There is no built-in cross-device sync. Export backups and store them somewhere safe.

## Product tour

The images below are **design concepts with synthetic sample data**, not screenshots of the live application. The linked HTML preview is interactive, but it is not connected to DokanTools, its browser database, accounts, or cloud services.

**[Open the interactive design concept](docs/design/DokanTools_Design_Package/DokanTools_UI_Preview.html)** · [Read the design package](docs/design/DokanTools_Design_Package/README.md)

| Overview | Inventory |
|---|---|
| ![Overview concept with synthetic data](docs/design/DokanTools_Design_Package/assets/screenshots/01-overview.png) | ![Inventory concept with synthetic data](docs/design/DokanTools_Design_Package/assets/screenshots/02-inventory.png) |
| **Products** | **Purchase receipts** |
| ![Products concept with synthetic data](docs/design/DokanTools_Design_Package/assets/screenshots/03-products.png) | ![Purchases concept with synthetic data](docs/design/DokanTools_Design_Package/assets/screenshots/04-purchases.png) |
| **Sales and profit** | **Expenses** |
| ![Sales and profit concept with synthetic data](docs/design/DokanTools_Design_Package/assets/screenshots/05-sales-profit.png) | ![Expenses concept with synthetic data](docs/design/DokanTools_Design_Package/assets/screenshots/06-expenses.png) |
| **Invoice draft** | **Shop profile** |
| ![Invoice draft concept with synthetic data; issuance is off](docs/design/DokanTools_Design_Package/assets/screenshots/07-invoice-draft.png) | ![Shop profile concept with synthetic data](docs/design/DokanTools_Design_Package/assets/screenshots/08-shop-profile.png) |

The [Social Preview cover](docs/design/DokanTools_Design_Package/assets/social-preview-1280x640.png) is a repository presentation image. The eight screens above are the product-tour gallery; neither image type represents live application output.

## What works today

| Area | Current status |
|---|---|
| Products and inventory | **Available** in the browser-local workspace: product catalogue, opening stock, stock movement history, and on-hand quantities. |
| Purchases and costing | **Available:** purchase receipts, direct inbound-cost allocation, and moving weighted-average landed cost. |
| Prices | **Available:** markup and round-up suggestions; the shop owner chooses and saves the catalogue price. |
| Sales and profit | **Available:** explicitly record completed sales, post stock and COGS, record operating expenses, and view gross/net profit summaries. |
| Currency | **Available with limits:** workspace selection and currency-precision formatting are supported. No exchange-rate lookup or conversion is performed. Existing BDT data and older backups retain their BDT meaning. |
| Drafts and PDF | **Available as drafts:** save/load a local draft and generate an A6 PDF. **Invoice issuance is OFF.** Drafting and PDF generation do not update stock; recording a completed sale is a separate action. |
| Backups | **Available:** export and import browser-local JSON backups. Imports with a different workspace currency are rejected rather than converted. Google Drive backup is optional and requires owner-authorized OAuth configuration. |
| Cross-device synchronization | **Not available** for the browser-local workspace. Data is tied to the browser profile and device. |
| Older account-backed routes | **Limited / separate:** legacy pages use their existing Supabase-backed behavior and assumptions; they are not the browser-local workspace. |
| Corrections, returns, and invoice issuance | **Planned / gated:** these workflows require separate product design and approval. Invoice issuance remains disabled. |

Gross profit is completed-sale revenue minus COGS. Net profit is gross profit minus operating expenses for the selected period. These are shop-management summaries, not tax or statutory accounting reports.

## Quick start

### Requirements

- Node.js 20 or newer
- npm

### Run locally

```bash
npm ci
npm run dev
```

Open [http://localhost:3000/local-invoice/](http://localhost:3000/local-invoice/). The browser-local workspace does not require Supabase credentials. Use synthetic records when evaluating the app.

### Checks

```bash
npm run lint
npm run typecheck
npm test
npm run verify:sql
npm run perf
npm run build
```

## Roadmap

- Continue isolated browser QA for inventory, backup recovery, mobile workflows, and A6 draft output.
- Design auditable correction, reversal, returns, and damaged-stock workflows before implementation.
- Define identity, encryption, conflict handling, and recovery before considering cross-device synchronization.
- Keep invoice issuance disabled until its product policy, authorization, and operational gates are approved.

Related technical notes: [inventory and costing](docs/implementation/BATCH-02-INVENTORY-COSTING-DESIGN.md) · [local inventory foundation](docs/implementation/BATCH-02.1-LOCAL-INVENTORY-FOUNDATION.md) · [sales and expenses](docs/implementation/BATCH-02.2-LOCAL-SALES-AND-EXPENSES.md) · [workspace currency](docs/implementation/LOCAL-WORKSPACE-CURRENCY.md)

## Contributing

Bug reports and focused improvements are welcome. Use synthetic data in issue reports, include the route and browser, and never attach credentials, customer records, or an unredacted backup.

- [Report a bug or request an improvement](https://github.com/Hasnat26/DokanTools/issues)
- [Contribution guide](CONTRIBUTING.md)
- [License](LICENSE)
- [Releases](https://github.com/Hasnat26/DokanTools/releases)

If DokanTools is useful to you, [star the repository](https://github.com/Hasnat26/DokanTools).

---

This branch's README and design package appear on the repository's main page only after the branch is merged into the default branch.
