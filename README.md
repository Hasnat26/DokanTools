<div align="center">

# DokanTools

### Mobile-first shop operations for small retailers

DokanTools is a Supabase-backed pilot for managing shop inventory, sales memos, customer balances, and an optional public shop page.

![Pilot build](https://img.shields.io/badge/Status-Pilot%20build-d89a36?style=for-the-badge)
![Next.js](https://img.shields.io/badge/Next.js-15-111827?style=for-the-badge&logo=next.js)
![Supabase](https://img.shields.io/badge/Supabase-Backend-3ecf8e?style=for-the-badge&logo=supabase&logoColor=white)

[Run locally](#run-locally) · [Explore the design concepts](#design-preview) · [Report an issue](https://github.com/Hasnat26/DokanTools/issues) · [Releases](https://github.com/Hasnat26/DokanTools/releases)

<img src="docs/design/DokanTools_Design_Package/assets/social-preview-1280x640.png" alt="DokanTools visual design concept cover" width="100%" />

<sub>Repository cover concept · not a screenshot of the current application</sub>

</div>

---

## Overview

The current application is an online pilot built with Next.js and Supabase for small retailers. Shop accounts, inventory, sales memos, and customer ledger entries use the configured Supabase project. The concepts below illustrate a possible visual direction; they do not document the current interface or add functionality to the app.

## Current capabilities

- **Product catalog and stock:** manage catalog entries and stock items, set prices and expiry dates, review low-stock and expiry alerts, and record stock-count adjustments with a reason.
- **Sales memos:** create a memo with product lines and an optional customer balance. The database transaction records the memo and applies the corresponding stock deduction together. Download the memo as a PDF or share its details through WhatsApp.
- **Customer ledger:** record due and payment entries and review customer balances. A due recorded on a memo is linked to its customer ledger as part of the transaction.
- **Optional public shop page:** shop owners control whether to publish the page and which products to show. The public product view shows product names, units, sale prices, and a stock-availability indicator; it does not show exact quantities, purchase prices, or customer balances.

## Pilot status and limits

| Status | Details |
|---|---|
| **Available in the pilot** | Supabase-backed catalog and stock management, stock adjustments, sale memos, customer due/payment entries, memo PDF generation, and owner-controlled public shop pages. |
| **Limited** | The app needs a configured Supabase service for account and transaction workflows. Pending memo recovery supports retrying an uncertain operation; it is not a complete offline transaction queue. |
| **Available with limits** | Each shop selects BDT (Bangladeshi taka), INR (Indian rupee), USD (US dollar), or EUR (euro) when it is created. Amounts show the ISO currency code and use two decimal places. Existing shops remain BDT. Currency is locked after shop creation; no conversion is performed. |
| **Not included** | Purchase receipt costing, expense tracking, profit reporting, and formal invoice issuance are not available in the current application. A memo PDF is a sales memo, not an issued invoice. |
| **Not included in this pilot** | Complete offline transaction sync, multi-branch workflows, OCR bill capture, automatic purchase orders, payment gateway integrations, and automated messaging integrations. |

Treat this as a pilot, not a production-ready accounting or tax system. Apply database changes to a staging project and complete authenticated, privacy, and recovery checks before using real business records. The public page is opt-in; owners should review the information they publish.

## Design preview

**Every screen in this gallery and the linked HTML preview is a synthetic design concept, not a live application screenshot.** Names, products, locations, amounts, and other sample data are fictional. The interactive preview runs independently and is not connected to DokanTools, Supabase, or shop data.

[Open the interactive design concept](docs/design/DokanTools_Design_Package/DokanTools_UI_Preview.html) · [Read the design package notes](docs/design/DokanTools_Design_Package/README.md)

| Overview concept | Inventory concept |
|---|---|
| ![Overview design preview with synthetic data](docs/design/DokanTools_Design_Package/assets/screenshots/01-overview.png) | ![Inventory design preview with synthetic data](docs/design/DokanTools_Design_Package/assets/screenshots/02-inventory.png) |
| **Products concept** | **Purchase receipt concept** |
| ![Products design preview with synthetic data](docs/design/DokanTools_Design_Package/assets/screenshots/03-products.png) | ![Purchase receipt design preview with synthetic data](docs/design/DokanTools_Design_Package/assets/screenshots/04-purchases.png) |
| **Sales and profit concept** | **Expenses concept** |
| ![Sales and profit design preview with synthetic data](docs/design/DokanTools_Design_Package/assets/screenshots/05-sales-profit.png) | ![Expenses design preview with synthetic data](docs/design/DokanTools_Design_Package/assets/screenshots/06-expenses.png) |
| **Invoice draft concept** | **Shop profile concept** |
| ![Invoice draft design preview with synthetic data; not an issued invoice](docs/design/DokanTools_Design_Package/assets/screenshots/07-invoice-draft.png) | ![Shop profile design preview with synthetic data](docs/design/DokanTools_Design_Package/assets/screenshots/08-shop-profile.png) |

The [Social Preview cover](docs/design/DokanTools_Design_Package/assets/social-preview-1280x640.png) is repository artwork. Its decorative currency marks do not indicate currency conversion or multi-currency accounting in the application.

## Run locally

### Requirements

- Node.js 20 or newer
- A Supabase project with email/password authentication configured

### Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Configure the Supabase schema and migrations for a development or staging project. For a new database, start with [`supabase/schema.sql`](supabase/schema.sql). For an existing database, follow the applicable migration sequence under [`supabase/migrations/`](supabase/migrations/).
3. Copy `.env.local.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
4. Start the development server:

   ```bash
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000). Never put the Supabase service-role key in browser environment variables. The app uses the public anon key with row-level security and scoped database functions.

### Verification commands

These project checks do not require package downloads once Node.js is available:

```bash
npm test
npm run verify:sql
npm run perf
```

With dependencies installed, also run:

```bash
npm run lint
npm run typecheck
npm run build
```

The SQL verification command checks source definitions; it is not a live database test. The performance script measures local helper calculations, not Supabase or PostgreSQL load. Validate database behavior against staging before a pilot.

The currency migration adds a BDT base currency to existing shops without changing any stored amounts. Apply `supabase/migrations/20261218_shop_base_currency.sql` before using currency selection on an existing installation.

## Roadmap

- Complete offline transaction handling and recovery before describing the app as usable without a network connection.
- Validate database migrations, row-level privacy, and transaction recovery with authenticated staging accounts.
- Design multi-branch, OCR, purchase-order, payment, and automated messaging workflows before implementation.
- Keep the distinction between a sales memo and any future formal invoice workflow explicit.

## Contributing

Use [GitHub issues](https://github.com/Hasnat26/DokanTools/issues) to report bugs or propose focused changes. Include the relevant route and browser, and use synthetic data only. Do not post credentials, customer records, balances, or unredacted database exports.

See the [release history](https://github.com/Hasnat26/DokanTools/releases) for published versions.
