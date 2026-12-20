<div align="center">

# DokanTools

### Mobile-first shop operations for small retailers

Keep products, stock, purchase costs, completed sales, expenses, and invoice drafts in one clear workspace. Start in the browser, keep your data on your device, and export a backup when you need one.

[Open Quick Invoice V1 — Live](https://dokantools-v1-preview.pages.dev/quick-invoice/) · [Explore features](#product-showcase) · [Get started](#quick-start) · [Sponsor the project](#sponsor-dokantools)

<img src="docs/design/DokanTools_Design_Package/assets/social-preview-1280x640.png" alt="DokanTools product cover" width="100%" />

<br />

<a href="https://github.com/Hasnat26/DokanTools/blob/main/LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/License-MIT-16a085?style=for-the-badge"></a>
<img alt="Mobile-first" src="https://img.shields.io/badge/Designed-mobile--first-6c5ce7?style=for-the-badge">
<img alt="Invoice issuance off" src="https://img.shields.io/badge/Invoice_issuance-OFF-e17055?style=for-the-badge">

</div>

> **Quick Invoice V1 is live:** [Open the verified Production workflow](https://dokantools-v1-preview.pages.dev/quick-invoice/). Set up your shop, save products, build an itemized bill, and download a branded A6 draft PDF. Data stays in this browser. **Formal invoice issuance is OFF.**

<br />

<table>
<tr>
<td width="33%" bgcolor="#e8f7f2"><h3>📦 Know your stock</h3><p>Track products, opening stock, purchase receipts, and weighted-average landed cost.</p></td>
<td width="33%" bgcolor="#eef1ff"><h3>📈 Understand the numbers</h3><p>Record sales and expenses separately, then review stock, COGS, gross profit, and net profit.</p></td>
<td width="33%" bgcolor="#fff3df"><h3>🧾 Draft with care</h3><p>Save a draft and download an A6 PDF. A draft is not an issued invoice; issuance remains OFF.</p></td>
</tr>
</table>

## DokanTools Quick Invoice V1 — Live

[Open Quick Invoice](https://dokantools-v1-preview.pages.dev/quick-invoice/) · [Open DokanTools home](https://dokantools-v1-preview.pages.dev/)

Quick Invoice is designed for independent shops and small retailers who need a straightforward way to prepare customer bills:

- **Set up your shop** with its name, address, mobile number, logo, and optional Google Maps location.
- **Build a product catalogue** with descriptions, units, selling prices, and optional stock display.
- **Create a bill quickly** by selecting saved products. The first selection adds one item; selecting it again or using the plus button increases the invoice quantity by one. Line amounts and totals update automatically.
- **Download a branded A6 PDF** with the shop details, totals, draft status, page numbering, and QR codes for the shop location and DokanTools credit when those destinations are supplied.
- **Share the PDF** using the device’s available share sheet. If sharing is unavailable, DokanTools gives instructions for attaching the downloaded PDF manually in WhatsApp or another app. It never sends messages automatically.
- **Keep data in the browser** and export or restore a local backup. Data is not automatically synchronized between devices.
- **Choose a supported currency:** BDT, INR, USD, or EUR. Currency conversion is not provided.

Invoices remain draft PDFs. **Formal invoice issuance is OFF**; generating or sharing a PDF does not issue an invoice or record a sale. Advanced paid capabilities remain planned and are not part of this V1 release.

<table>
<tr>
<td width="50%"><img src="docs/screenshots/quick-invoice-v1-desktop.png" alt="Quick Invoice V1 on desktop with synthetic shop and catalogue data" width="100%"><p>Production desktop workflow, shown with synthetic data.</p></td>
<td width="50%"><img src="docs/screenshots/quick-invoice-v1-mobile.png" alt="Quick Invoice V1 on mobile with synthetic shop data" width="100%"><p>Responsive mobile workflow, shown with synthetic data.</p></td>
</tr>
</table>

Quick Invoice stores shop details, catalogue entries, and drafts locally in the browser’s IndexedDB. Export a backup regularly, especially before clearing browser data or changing devices.

## A calm workspace for daily shop operations

| Keep it simple | Keep control |
|---|---|
| Products, stock receipts, sales, expenses, profit summaries, and draft documents in one workspace. | The local workspace stores data in this browser using IndexedDB. Export backups regularly; there is no built-in cross-device sync. |
| Clear landed-cost and price suggestions help explain inventory decisions. | A suggested selling price never replaces the price you choose. Currency amounts are not automatically converted. |

## Product showcase

The gallery below uses **genuine DokanTools design-package screenshots** with synthetic sample data. They illustrate the product interface; they are not captures of the current hosted application. The [interactive concept](docs/design/DokanTools_Design_Package/DokanTools_UI_Preview.html) is a standalone design demo, not connected to the app database, accounts, or cloud services.

<table>
<tr>
<td width="50%"><h3>✨ Shop dashboard</h3><a href="docs/design/DokanTools_Design_Package/assets/screenshots/01-overview.png"><img src="docs/design/DokanTools_Design_Package/assets/screenshots/01-overview.png" alt="Dashboard design concept with synthetic shop data" width="100%"></a><p>At-a-glance shop activity concept.</p></td>
<td width="50%"><h3>🛍️ Product catalogue</h3><a href="docs/design/DokanTools_Design_Package/assets/screenshots/03-products.png"><img src="docs/design/DokanTools_Design_Package/assets/screenshots/03-products.png" alt="Product catalogue design concept" width="100%"></a><p>Product details and chosen selling prices.</p></td>
</tr><tr>
<td><h3>📦 Inventory and purchase costing</h3><a href="docs/design/DokanTools_Design_Package/assets/screenshots/02-inventory.png"><img src="docs/design/DokanTools_Design_Package/assets/screenshots/02-inventory.png" alt="Inventory design concept" width="100%"></a><p>Stock views pair with receipt costing and landed-cost allocation.</p></td>
<td><h3>🚚 Purchase receipts</h3><a href="docs/design/DokanTools_Design_Package/assets/screenshots/04-purchases.png"><img src="docs/design/DokanTools_Design_Package/assets/screenshots/04-purchases.png" alt="Purchase receipt design concept" width="100%"></a><p>Record quantities, unit cost, and direct inbound costs.</p></td>
</tr><tr>
<td><h3>💳 Sales and profit overview</h3><a href="docs/design/DokanTools_Design_Package/assets/screenshots/05-sales-profit.png"><img src="docs/design/DokanTools_Design_Package/assets/screenshots/05-sales-profit.png" alt="Sales and profit design concept" width="100%"></a><p>Completed sales update stock and COGS; summaries show gross and net profit.</p></td>
<td><h3>🧾 Invoice drafts and A6 PDFs</h3><a href="docs/design/DokanTools_Design_Package/assets/screenshots/07-invoice-draft.png"><img src="docs/design/DokanTools_Design_Package/assets/screenshots/07-invoice-draft.png" alt="Invoice draft design concept, not issued" width="100%"></a><p>Draft and PDF only. **Formal invoice issuance is OFF.**</p></td>
</tr><tr>
<td><h3>⚙️ Shop profile and currency</h3><a href="docs/design/DokanTools_Design_Package/assets/screenshots/08-shop-profile.png"><img src="docs/design/DokanTools_Design_Package/assets/screenshots/08-shop-profile.png" alt="Shop profile design concept with currency selection" width="100%"></a><p>Choose a supported currency before creating financial history. No exchange-rate lookup or conversion is performed.</p></td>
<td><h3>🧾 Expenses</h3><a href="docs/design/DokanTools_Design_Package/assets/screenshots/06-expenses.png"><img src="docs/design/DokanTools_Design_Package/assets/screenshots/06-expenses.png" alt="Operating expense design concept" width="100%"></a><p>Keep operating expenses separate when reviewing net profit.</p></td>
</tr>
</table>

For actual responsive workspace screens, see the [desktop screenshot](docs/screenshots/local-workspace-desktop.png) and [mobile screenshot](docs/screenshots/local-workspace-mobile.png). The browser-local workspace supports responsive layouts; screenshots are static evidence, not interactive mockups.

### What is available today

| Capability | Status and limits |
|---|---|
| Products and stock | Available in the browser-local workspace: catalogue, opening stock, stock movement history, and on-hand quantities. |
| Purchases and landed cost | Available: purchase receipts, direct inbound-cost allocation, and moving weighted-average cost. |
| Prices | Markup and round-up suggestions are available; the shopkeeper chooses and saves the catalogue price. |
| Sales and expenses | Completed sales post stock and COGS; operating expenses are recorded separately. Profit summaries are not tax or statutory accounting reports. |
| Currencies | Supported workspace currency selection and currency-precision formatting. Amounts are never converted. Currency is locked after financial records exist. Existing BDT data and older backups retain their BDT meaning. See [supported currency behavior](src/lib/currency.mjs). |
| Drafts and PDFs | Local drafts and A6 PDF generation are available. Drafting does not update stock; completed sale is a separate action. Formal invoice issuance is OFF. |
| Quick Invoice and shop branding | Live at `/quick-invoice/`: shop logo, optional verified Google Maps URL/QR, customer fields, catalogue-based lines and quantities, save, download, and device share. Formal invoice issuance is OFF. See [Phase A workflow](docs/QUICK_INVOICE_PHASE_A.md). |
| Backups | Export/import of browser-local JSON backups. Different-currency imports are rejected rather than converted. Google Drive backup is optional and requires owner-authorized OAuth configuration. |
| Synchronization | Cross-device sync is not available for the browser-local workspace. Data belongs to its browser profile and device. |
| Account-backed pages | Existing Supabase-backed routes are a separate, limited legacy area; they are not the local workspace. |
| Returns, corrections, physical printing, advanced billing | Deferred for separate product design and release gates. |

## Technology stack

These cards describe the technologies present in the repository and their current role; a package being present does not mean every route uses it.

<table>
<tr>
<td width="33%" bgcolor="#e8f7f2"><h3>🟢 Active application</h3><p><b>Next.js · React · TypeScript</b><br/>App framework, UI, and typed application code.</p><p><b>Tailwind CSS</b><br/>Utility styling for application screens.</p><p><b>IndexedDB · PWA</b><br/>Local-first browser storage, manifest, service worker, and offline fallback.</p></td>
<td width="33%" bgcolor="#eef1ff"><h3>🟣 Product capabilities</h3><p><b>jsPDF · QRCode</b><br/>Present in the existing account-backed memo/PDF feature. Local workspace draft PDFs use its own A6 workflow.</p><p><b>Supabase · PostgreSQL</b><br/>Existing account-backed routes, schema, migrations, and database tests. Not required for the local workspace.</p><p><b>Capacitor · Android</b><br/>Native Android wrapper/scaffolding is present; browser workspace remains the primary local-first experience.</p></td>
<td width="33%" bgcolor="#fff3df"><h3>🔵 Delivery and quality</h3><p><b>Cloudflare Pages</b><br/>Hosts the verified Quick Invoice V1 Production deployment and branch previews.</p><p><b>Node.js test runner · fake-indexeddb</b><br/>Automated domain and storage tests.</p><p><b>Playwright</b><br/>Used by separate browser QA workflows; not a runtime dependency.</p></td>
</tr>
</table>

**Optional, legacy, and deferred:** Supabase access depends on the separate authenticated routes and configuration; Google Drive backup requires owner-authorized OAuth setup. Android is scaffolding, not a claim of a published store app. Physical printing, advanced billing, formal invoice issuance, cross-device sync, and tax accounting are deferred or unavailable.

## Languages in this repository

Language descriptions reflect actual tracked source and tooling. Generated dependency files and platform scaffolding are identified separately; no language percentages are hardcoded.

| Language | Where it appears and what it does |
|---|---|
| **JavaScript** | Application domain modules in `src/lib/*.mjs`, Next/Node configuration, service worker, and Node-based test and verification scripts. This is active application logic and tooling. |
| **TypeScript** | React/Next application routes and components under `src/**/*.tsx`, plus typed helpers/configuration. This is active application code. |
| **HTML** | Static offline page, draft memo demo, local QA fixtures, and the standalone design concept. These are static application support, QA, or concept pages; the design demo is not connected to live data. |
| **Shell** | Local Supabase and invoice/PostgreSQL test runners in `scripts/*.sh`. These automate development/QA tasks. |
| **Python** | A PDF normalization helper and design-package mockup generator. These are supporting tools, not runtime application code. |
| **CSS** | Global application styles and Tailwind/PostCSS configuration. Active UI styling is primarily authored through Tailwind utilities with supporting CSS. |
| **Java** | Android `MainActivity` and generated Capacitor example unit/instrumentation test scaffolding. This belongs to the native wrapper, not the browser app. |
| **SQL** | Supabase schema, migrations, rollback scripts, and database assertions/fixtures. This is the account-backed database layer and QA, separate from local IndexedDB storage. |

The repository also contains generated build output and dependency code under ignored `node_modules/`; those are not authored application languages and are not counted as first-party source.

<!-- dokantools-system-architecture:start -->
## System Architecture

DokanTools Quick Invoice runs in the browser. Shop setup and the product catalogue are saved locally; the invoice screen selects catalogue items and produces a draft PDF. The diagram shows the current workflow.

```mermaid
flowchart TB
    A["Shopkeeper"] --> B["DokanTools Web App"]
    H["Cloudflare Pages"] --> B
    B --> S["Shop Setup"]
    B --> C["Product Catalogue"]
    B --> I["Generate Invoice"]
    S <--> D[("Browser IndexedDB")]
    C <--> D
    D --> I
    I --> V["Draft calculation and A6 layout"]
    V --> P["English PDF"]
    P --> W["Download / device share"]
    W --> M["WhatsApp manual attachment"]
    D --> K["Local JSON backup / restore"]
    F["Service Worker / PWA cache"] --> B

    classDef entry fill:#0e7490,stroke:#67e8f9,color:#ffffff
    classDef workflow fill:#166534,stroke:#86efac,color:#ffffff
    classDef data fill:#6b21a8,stroke:#d8b4fe,color:#ffffff
    classDef output fill:#92400e,stroke:#fcd34d,color:#ffffff
    class A,B,H,F entry
    class S,C,I,V workflow
    class D,K data
    class P,W,M output
```

### Architecture notes

- **Local data** â€” IndexedDB stores the shop profile, catalogue and drafts in the current browser. Export backups before clearing browser data or moving devices.
- **PDF output** â€” A6 draft PDFs use the saved catalogue and shop details. Formal invoice issuance remains disabled.
- **Sharing** â€” Device sharing depends on browser support. WhatsApp fallback provides instructions for attaching the downloaded PDF; the app does not send messages.
- **Offline** â€” The PWA service worker caches app resources for repeat visits. Offline availability depends on previously cached assets.
- **Future scope** â€” Advanced paid inventory and forecasting are planned separately. They are outside the Quick Invoice flow shown here.
<!-- dokantools-system-architecture:end -->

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

## Sponsor DokanTools

DokanTools is built to make everyday shop operations easier to understand for small retailers. Sponsorship can help sustain dependable local data handling, accessible mobile workflows, backup recovery, security updates, and thorough release checks.

There is no verified GitHub Sponsors profile or payment destination configured in this repository, so no donation button or payment link is published. If you would like to support the work:

- **Individual sponsors:** open a GitHub issue to discuss recurring support and priorities.
- **Business sponsors:** start a conversation through a GitHub issue about transparent, product-aligned sponsorship.
- **Technical partners:** propose security, accessibility, localization, or testing collaboration.
- **Open-source contributors:** review the [contribution guide](CONTRIBUTING.md), open an issue, or submit a focused pull request.

Funding priorities are security and dependency maintenance, reliable backup and restore, mobile usability, internationalization, and automated quality checks. Sponsorship does not buy access to private customer data, product claims, or control over release decisions.

## License

<a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/Open_Source-MIT-16a085?style=for-the-badge"></a>

DokanTools is released under the **MIT License**. You may use, copy, modify, merge, publish, distribute, sublicense, and sell copies of the software. Include the copyright and permission notice in copies or substantial portions. The software is provided without warranty. Read the [full MIT License](LICENSE) and the [third-party license inventory](docs/THIRD_PARTY_LICENSES.md).

## Roadmap and release boundaries

- Continue isolated browser QA for inventory, backup recovery, mobile workflows, and A6 draft output.
- Design auditable correction, reversal, returns, and damaged-stock workflows before implementation.
- Define identity, encryption, conflict handling, and recovery before considering cross-device synchronization.
- Keep physical printing, advanced billing, and formal invoice issuance deferred. Invoice issuance remains OFF.

Related notes: [inventory and costing](docs/implementation/BATCH-02-INVENTORY-COSTING-DESIGN.md) · [local inventory foundation](docs/implementation/BATCH-02.1-LOCAL-INVENTORY-FOUNDATION.md) · [sales and expenses](docs/implementation/BATCH-02.2-LOCAL-SALES-AND-EXPENSES.md) · [workspace currency](docs/implementation/LOCAL-WORKSPACE-CURRENCY.md) · [contribution guide](CONTRIBUTING.md) · [report an issue](https://github.com/Hasnat26/DokanTools/issues)
