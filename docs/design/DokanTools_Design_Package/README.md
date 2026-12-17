# DokanTools — Global Retail Workspace Design Package

This package presents a visual direction for DokanTools as a mobile-first management tool for small retail businesses worldwide.

## Start here

1. Open `DokanTools_UI_Preview.html` in Chrome or Edge.
2. Use the left navigation to explore the overview, inventory, catalogue, purchase receipts, sales and profit, expenses, invoice draft, and shop profile screens.
3. Use the currency selector to see how the concept formats sample amounts. This is a visual demonstration only; it does not convert money or change the current DokanTools application.
4. Read `DOKANTOOLS_UI_DESIGN_DIRECTIVE.md` for the design system, workflow notes, accessibility, and implementation boundaries.
5. Browse `assets/screenshots/` for static previews of each screen.

## Prototype status

**Design prototype only — not connected to the DokanTools app, IndexedDB, Supabase, a map provider, or any cloud service.** All business names, products, addresses, quantities, costs, and totals are synthetic sample data. Some views illustrate a proposed future presentation and are not evidence that every screen or feature has shipped.

See the repository root README for the current `main` branch product scope. This concept package is not evidence that its illustrated workflows are implemented. The current pilot creates sales memos and memo PDFs; it does not establish formal invoice issuance.

## Package contents

- `DokanTools_UI_Preview.html` — standalone interactive concept; no server, login, CDN, or dependencies required.
- `DOKANTOOLS_UI_DESIGN_DIRECTIVE.md` — product visual/interaction design and implementation guidance.
- `assets/social-preview-1280x640.png` — GitHub repository cover concept, exactly 1280 × 640 pixels.
- `assets/screenshots/` — synthetic, static captures of the prototype's main screens.
- `GITHUB_UPLOAD_GUIDE.md` — which image belongs in GitHub Social Preview and what is shown in the README gallery.

## Design intent

The interface uses an original forest-green and warm-ivory identity, clear financial hierarchies, compact shop workflows, and responsive layouts. All language and visual assets are specific to DokanTools.

## Screen gallery

These are concept screens generated from the package's own vector source, not screenshots of a live app. All figures and profiles are synthetic.

| Overview | Inventory |
|---|---|
| ![Overview concept](assets/screenshots/01-overview.png) | ![Inventory concept](assets/screenshots/02-inventory.png) |
| Products | Purchases |
| ![Products concept](assets/screenshots/03-products.png) | ![Purchase receipt concept](assets/screenshots/04-purchases.png) |
| Sales & Profit | Expenses |
| ![Sales and profit concept](assets/screenshots/05-sales-profit.png) | ![Expenses concept](assets/screenshots/06-expenses.png) |
| Invoice Draft | Shop Profile, location, and QR |
| ![Invoice draft concept](assets/screenshots/07-invoice-draft.png) | ![Shop profile concept](assets/screenshots/08-shop-profile.png) |

For GitHub's single Social Preview cover, use `assets/social-preview-1280x640.png`. Do not upload the gallery screenshots into the Social Preview field; they belong in the README and product tour.
