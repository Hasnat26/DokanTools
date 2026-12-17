# DokanTools — Retail Workspace
## Visual Identity, Product Tour, and Interaction Design Directive v1.0

**Purpose:** handoff package for the DokanTools product and UI implementation.
**Positioning:** mobile-first shop management for small retail businesses worldwide.
**Reference:** ULTRON's design-package structure (directive + self-contained interactive preview + individual screen images). Do not copy its copy, assets, colors, or exact layout.
**Status:** this document and the accompanying HTML are design concepts. They are not proof of released functionality.
**Language:** all customer-facing product UI and this package are in English.

## 1. Product intent

DokanTools should help a small retailer understand what they have in stock, what each product costs, what price they chose, what sales they completed, and how operating expenses affect profit. The interface should feel dependable, quick to learn, and usable on a phone at a shop counter.

The brand should not present Bangladesh as the product boundary. Bangladesh can be an initial market. Currency selection is a product direction; the current application still uses BDT and does not yet provide multi-currency accounting. Never imply otherwise until implemented and tested.

Core ideas:

- **Know your stock:** on-hand quantity and a traceable movement history.
- **Understand product cost:** purchase cost, direct inbound cost, and landed cost are distinct and visible.
- **Choose the selling price:** suggestions help; the shop owner chooses and saves the final catalogue price.
- **Separate drafts from sales:** a draft invoice does not decrease stock. A confirmed completed sale is a separate action.
- **See operating profit clearly:** gross profit and net profit have visible, plain-language formulas.
- **Protect shop information:** location, logo, contact details, and public QR controls are explicit.

## 2. Verified implementation boundary on `main`

The `main` branch contains an online, Supabase-backed pilot. Its current workflows include product catalog and stock management, stock adjustments, sales memos, customer due/payment entries, memo PDF generation, and owner-controlled public shop pages. Amounts are displayed in Bangladeshi taka. The app does not provide multi-currency accounting or currency conversion. The memo PDF is not evidence of formal invoice issuance.

This package is a separate visual concept. Its inventory, purchase, profit, expense, invoice-draft, and shop-profile screens use synthetic values and do not connect to the current app, Supabase, or shop data. They must not be described as implemented features. See the repository root README for the current pilot scope and limitations.

## 3. Visual identity

| Token | Value | Use |
|---|---|---|
| Deep Forest | `#073B32` | Brand hero, navigation, strong anchors |
| Emerald | `#087F5B` | Primary actions and selected states |
| Fresh Green | `#19A974` | Positive indicators and highlights |
| Warm Ivory | `#F8F7F2` | Main canvas and card backgrounds |
| Paper White | `#FFFFFF` | Elevated surfaces and forms |
| Ink | `#17231F` | Primary text |
| Slate | `#66756F` | Supporting text |
| Border | `#E2E8E3` | Quiet separators |
| Amber | `#D98A16` | Warnings and pending actions |
| Red | `#C2413A` | Destructive actions and errors |

Use a clean, modern system font stack. Use generous whitespace, clear typography, accessible contrast, restrained shadows, and consistent rounded cards. Avoid the dark/crimson ULTRON palette, excessive gradients, decorative motion, and generic dashboard clutter. Use icons only when their meaning is clear; pair them with text labels.

## 4. Navigation and screen structure

The prototype includes these selectable screens:

1. **Overview** — concise today/period summary, stock alerts, recent activity, and shortcuts.
2. **Inventory** — current on-hand quantities, low-stock state, average landed cost, and inventory value.
3. **Products** — name, base unit, quantity, latest purchase cost, weighted-average landed cost, selected selling price, markup, and price suggestion.
4. **Purchase receipt** — supplier/reference, date, product quantities, purchase values, freight/handling, allocated inbound cost, and receipt total.
5. **Sales & profit** — completed-sale revenue, COGS, gross profit, operating expenses, and net profit over a selected date range.
6. **Expenses** — date, category, description, amount, and date-range summary.
7. **Invoice draft** — customer, product lines, selected price snapshots, quantity, and total. Draft actions must not post stock.
8. **Shop profile** — shop name, logo, address, phone, location/map link, and public-page/QR visibility controls.

Each section must have an obvious page title, one main task, and a visible status or success/error message after an action. On phones, navigation should become a compact drawer or bottom bar; forms should remain one-column and controls comfortably tappable.

## 5. Important workflow and data rules

### Inventory and costing

- Distinguish purchase unit cost from landed unit cost.
- Show the source of stock changes: opening stock, receipt, completed sale, and future correction/return events.
- Stock quantity is not a currency value. Price calculations must preserve the selected currency precision when multi-currency is implemented.
- Suggested price is based on cost + markup + explicit rounding configuration. It never silently overwrites the shopkeeper's saved price.

### Draft and sale

- Saving/editing a draft preserves product and price snapshots and does not change stock.
- Recording a completed sale is a separate, explicit confirmation action. It atomically records the sale, stock movements, and COGS; retries cannot post twice.
- A completed sale is not a formal invoice. The current pilot creates sales memos; this concept does not claim formal invoice issuance.

### Profit and expenses

- Display the formulas next to the summary:
  - Gross profit = completed-sale revenue − cost of goods sold.
  - Net profit = gross profit − operating expenses.
- Direct inbound costs belong in landed inventory cost; recurring overhead such as rent or utilities belongs in operating expenses.
- Label the report as a shop-management estimate, not tax or statutory accounting.

### Currency direction

- A future workspace setting should use ISO 4217 codes, currency-specific fraction digits, and backup/invoice snapshots.
- Existing workspaces and old backups remain BDT unless a separately approved conversion process exists.
- Do not fetch exchange rates or imply that switching a currency selector converts existing amounts.
- The currency selector in the prototype only changes sample display formatting; it is intentionally labeled as illustrative.

### Shop profile and location

- Logo selection should show a preview and an explicit remove/replace action.
- Address and map link are separate fields; do not infer a precise location from a text address.
- Public profile, contact details, and product visibility require clear owner-controlled opt-in.
- Keep private customer details, dues, and exact stock quantities out of public views.

## 6. Prototype interactions

The HTML preview is self-contained and uses no server or remote dependencies. Its controls should work within the demo: section navigation, sample currency formatting, date-range selection, product search, adding a sample expense, invoice line selection, and logo-file preview. All mutations remain in memory and are reset by reloading the page. No browser database, location permission, camera, microphone, or cloud API is used.

The prototype must display a persistent banner: **“Design preview · synthetic data · not connected to your shop.”** Screens that describe intended behavior must carry a “Concept” or “Preview” marker where needed.

## 7. Accessibility and responsive behavior

- Semantic buttons, headings, forms, table labels, and accessible names.
- Keyboard navigation and clear focus indicators.
- Status is conveyed by words and icons, not color alone.
- Support reduced motion; no animation is required for data comprehension.
- At narrow widths, avoid horizontal page scrolling. Tables may become stacked records or a contained horizontal scroll region.
- Test the layout at a 360 px phone width and a 1440 px desktop width.

## 8. Social preview and GitHub presentation

The single 1280 × 640 social-preview image is the repository cover only. The customer-facing gallery is separate and should contain individual screens for Overview, Inventory, Products, Purchases, Profit & Expenses, Invoice Draft, and Shop Profile. The README should link to the interactive tour and explain which parts are live versus illustrative.

Use real screenshots of the running app only for implemented screens. Use the standalone product-tour prototype for concept screens, with a visible sample-data label. Never present a concept as an implemented feature or use fabricated statistics as real evidence.

## 9. Implementation guidance

1. Keep this visual package separate from production code until reviewed.
2. Inspect current app architecture, current source, and the project’s product decisions before implementation.
3. Map each screen to an existing route or approved new local-first route; identify legacy/Supabase-only sections honestly.
4. Implement interactions and backend/storage behavior before relying on decorative states.
5. Preserve the current Supabase tenant isolation, row-level security, transaction, and retry guarantees. Define any offline, backup, or formal invoice workflow before implementation.
6. Add focused unit and browser tests for each real workflow and migration.
7. Re-run the visual tour and verify keyboard/mobile behavior before publishing.

## 10. Acceptance criteria

- The package opens offline from a local file and all navigation works.
- Every screen clearly marks synthetic preview data.
- Inventory, purchases, profit, expenses, draft invoice, and shop profile are visually distinct and easy to inspect.
- Currency examples are visibly illustrative; no conversion is claimed.
- Invoice draft and completed sale remain separate; issuance stays OFF.
- The social cover is exactly 1280 × 640 PNG.
- Screenshot gallery images are readable and individually named.
- No ULTRON content or assets are copied.
