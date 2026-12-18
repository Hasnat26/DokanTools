# Batch 02 Inventory and Costing Design Proposal

**Status:** Proposal for product and engineering review; not implementation authority
**Scope:** Local-first inventory, purchase receipts, landed cost, selling-price suggestions, and auditable sale costing
**Current boundary:** This proposal does not change application behavior, database schema, migrations, hosted settings, or invoice issuance. Invoice issuance remains OFF.

## 1. Goals and accounting boundaries

Batch 02 should provide a shopkeeper with a trustworthy on-hand quantity, a traceable explanation of stock changes, a purchase cost that includes direct acquisition costs, and a suggested catalog price. The shopkeeper remains responsible for choosing the final selling price.

The system should treat a posted business event as the source of truth and derive balances from its ledger. A cached quantity or cost balance may be maintained for responsive screens, but it must reconcile to the event history and be rebuildable.

The local-first deployment is scoped to one browser workspace at a time. IndexedDB is not cross-device synchronization. Any future cloud synchronization needs its own conflict, authorization, and audit design.

## 2. Proposed records and invariants

### Product identity and unit

- Give each product a stable, immutable ID scoped to one workspace. Product name is editable display data, not the record identity.
- Allow an optional shop SKU or barcode. Do not infer identity from a name match; similar names may represent different grades, brands, sizes, or units.
- Store one base stock unit per product, such as `pc`, `kg`, or `L`, and store quantities at a documented precision. Reject implicit unit conversion.
- Once a product has stock history, do not silently change its base unit. Require either a separately audited conversion event with an explicit ratio or creation of a new product and a controlled stock transfer.
- A product catalogue record may retain the shopkeeper-selected selling price independently from its cost basis and suggested price.

### Stock movement ledger

Each posted stock movement should include a stable movement ID, workspace ID, product ID, signed quantity delta, unit, event type, event/reference ID, effective and recorded timestamps, idempotency key, and correction/reversal linkage when applicable. Store actor/source metadata when available. Do not update or delete a posted movement to correct history; append a compensating movement.

The on-hand quantity is the sum of opening-balance and subsequent posted movement quantities. Keep reservations, if later introduced, separate from on-hand stock and report both explicitly.

### Purchase receipts and direct inbound costs

A receipt contains a stable ID, supplier reference as optional shop-entered text, receipt date, currency, status, and receipt lines. Each line records product, received base-unit quantity, purchase unit price, extended purchase amount, and the receipt-time product/unit description snapshot.

Record freight, handling, and other costs that are directly attributable to bringing the receipt into saleable condition as separate receipt-level cost entries. Each entry records amount, currency, category, source/reference, and the chosen allocation basis. Keep recurring rent, utilities, salaries, and other operating expenses out of landed inventory cost.

### Cost allocation and landed unit cost

Recommended default: allocate each direct inbound cost proportionally to the receipt lines' extended purchase value. For a receipt line:

`allocated direct cost = receipt direct-cost pool × line extended purchase value ÷ receipt extended purchase value`

`landed line cost = line purchase amount + allocated direct cost`

`landed unit cost = landed line cost ÷ received base-unit quantity`

Use integer minor currency units for amounts, deterministic rounding, and a documented residual rule: allocate rounded amounts per line, then assign any minor-unit remainder to the line with the largest fractional remainder, with product ID as a deterministic tie-break. Show the original cost pool, allocation basis, each line allocation, and any residual so the shopkeeper can inspect the calculation.

If the receipt has no positive purchase value, do not silently use value allocation. Require an explicit alternate basis (quantity, weight, volume, or manual line allocation) and retain the basis and inputs in the audit record. Mixed currencies must be rejected until an approved exchange-rate source, rate timestamp, and conversion policy exist.

## 3. Selling-price suggestion and invoice snapshots

Keep purchase cost, landed unit cost, suggested selling price, and selected catalog selling price as separate values. They answer different questions and must not overwrite one another.

Recommended starting calculation uses a shopkeeper-selected percentage markup on landed cost (not gross-margin percentage):

`unrounded suggestion = landed unit cost × (1 + markup percent ÷ 100)`

`rounded suggestion = round up to the next configured increment`

Use integer minor units and a positive increment configured per shop, such as BDT 1, BDT 5, or BDT 10. Show the cost, markup percentage, increment, and resulting suggestion. A change to cost or markup recalculates the suggestion but never silently changes the catalog price. The shopkeeper explicitly accepts or edits the final catalog selling price.

An invoice/draft line should snapshot product ID, product name, selected unit, selected selling unit price, quantity, line amount, and (only after a committed sale) the applicable cost and gross-profit basis. Later catalogue changes must not rewrite historical line snapshots.

**Override policy requiring approval:** Decide whether a user may enter a selling price on an individual invoice line that differs from the selected catalog price. Recommended default is to permit an explicit per-line override only after confirmation, require a short reason, preserve the catalog price, and record both the catalog and chosen prices in the line snapshot/audit event. Reject silent overrides. A stricter alternative is to prohibit per-line overrides and require a catalog price edit first.

## 4. Gross profit, net profit, and valuation method

For a completed sale, calculate gross profit as net sales value less the cost of goods sold (COGS) assigned by the approved inventory valuation method. Direct acquisition costs are included in inventory landed cost and therefore flow into COGS when stock is sold.

Net profit is a broader period result: gross profit less recurring operating expenses and other approved period expenses. Do not label gross profit as net profit. Do not allocate rent, utilities, salaries, or general administration into receipt landed cost by default. Tax treatment, discounts, and fees require separate approved policies and are outside this proposal's invoice-issuance scope.

### FIFO compared with moving weighted average

| Method | Advantages | Costs and risks |
|---|---|---|
| FIFO | Preserves receipt layers; useful for expiry, batch traceability, and visibly distinct purchase prices; sale COGS follows oldest available units. | Requires reliable layer depletion, returns-to-layer rules, and more state to reconcile across offline edits/restores. |
| Perpetual moving weighted average | Recalculates one average cost after each receipt; simpler sale costing and compact local state; dampens short-term purchase price changes. | Hides layer-specific cost differences and is unsuitable where lot/expiry traceability is required; correction ordering must be deterministic. |

**Recommended default for this small-retailer local-first scope:** perpetual moving weighted average, calculated in integer minor units at the product's base-unit precision. Keep every receipt and direct-cost allocation in the audit ledger so the average can be recomputed. If the target shops require batch/expiry traceability, choose FIFO before implementation instead; changing methods later must be treated as an accounting policy migration, not a display preference.

## 5. Drafts, sale confirmation, and stock timing

Saving, editing, printing, downloading, or sharing a draft must not reduce on-hand stock, create COGS, or represent an issued invoice. A draft may display an indicative price and total, but must be labeled as a draft and must not reserve or commit inventory silently.

Proposed stock boundary: a separate, explicit **Record completed sale** confirmation after the shopkeeper confirms that goods were sold/handed over. The action should atomically record the completed-sale event, stock movements, cost snapshot, and any local payment/balance facts approved for scope. Retries must use the same operation identity so a repeated click or lost response cannot decrement stock twice. If stock is insufficient, reject by default and explain the available quantity; negative stock needs an explicit policy decision.

This sale-confirmation event is not invoice issuance. Invoice issuance remains OFF until separately authorized, designed, implemented, and accepted. The product owner must decide whether a future completed sale can be recorded without a printable/issued invoice and how a user can tell the two states apart.

## 6. Corrections, returns, workspace isolation, and backups

- Treat posted receipts, direct-cost allocations, completed sales, and stock movements as immutable. Correct them with linked reversal and replacement events, retaining the original values and reason.
- A supplier return reverses the relevant receipt quantity and cost using a documented cost rule. A customer return should reverse the original sale's recorded COGS basis and create an inbound movement only after returned goods are accepted back into saleable stock. Damaged goods need a separate write-off movement.
- Apply workspace ownership checks to every product, receipt, cost entry, movement, sale, backup record, and restore target. Reject cross-workspace ID collisions before mutation.
- Keep a complete local backup snapshot with schema version, workspace identity, records, and ledger references. Validate all IDs, quantities, amounts, and cross-record references before a restore begins. Merge behavior must be deterministic and report additions, updates, conflicts, and rejected records.
- Preserve existing version-1 invoice backups. Recommend writing a new additive backup schema version for inventory records while retaining a version-1 reader. Unknown future versions must fail closed with a clear English message.
- Any IndexedDB structure change requires a versioned, transactional upgrade and an explicit backup/rollback rehearsal. Do not rewrite already-applied database migration files. If a hosted database is later approved, add a new forward-only migration with reconciliation and rollback planning; do not connect or migrate production data as part of Batch 02 design.
- Reconciliation checks should prove: cached on-hand equals the signed movement sum; receipt landed totals equal purchase plus allocated direct cost; allocated cost pools reconcile including rounding residual; and sale COGS agrees with the selected valuation method.

## 7. Recommended Batch 02 delivery sequence

1. Approve the policy decisions below and produce synthetic fixtures covering receipts, direct costs, markup, rounding, sales, reversals, and restore conflicts.
2. Implement the local data model and append-only stock ledger with workspace guards and transaction-level tests.
3. Add purchase receipts and inspectable direct-cost allocation; verify cost-pool reconciliation.
4. Add landed-cost and suggested-price calculation using integer arithmetic; require shopkeeper confirmation of catalog selling price.
5. Add read-only stock/cost views and reconciliation diagnostics.
6. Add the explicit local completed-sale boundary only after its relationship to drafts, invoice issuance, returns, and offline retry behavior is approved.
7. Test backup version compatibility, upgrade interruption, restore isolation, duplicate retries, correction/reversal, and offline multi-tab contention with synthetic data.

No implementation step should enable invoice issuance or silently change stock from a draft workflow.

## 8. Decisions requiring product-owner confirmation

| Decision | Recommended default | Alternative / decision needed |
|---|---|---|
| Inventory valuation | Perpetual moving weighted average | FIFO if lot/expiry traceability or local accounting practice requires receipt-layer costing. |
| Direct-cost allocation | Proportional to extended purchase value; show allocation and residual | Quantity, weight/volume, or manual line allocation by cost category. |
| Markup meaning | Percentage markup on landed cost | Gross-margin target; these formulas are not interchangeable. |
| Price rounding | Configurable positive increment, rounded upward | Nearest increment or fixed decimal precision; choose shop-level defaults. |
| Final catalog price | Shopkeeper explicitly accepts/edits suggestion | Automatically accept suggestions, which is not recommended. |
| Per-line selling-price override | Allow only with confirmation and reason; retain catalog price snapshot | Disallow overrides and require catalog edit. |
| Negative stock | Reject completed sale when available stock is insufficient | Permit with explicit warning and debt/negative-stock reconciliation. |
| Draft reservation | No reservation and no stock movement | Introduce separate expiring reservations only with multi-device conflict design. |
| Sale commit | Separate explicit “Record completed sale” action | Commit stock only with a future issued invoice; this would require issuance approval. |
| Returns and damaged goods | Reverse original cost basis; separate saleable return from write-off | Alternative supplier/customer return valuation policy. |
| Unit precision | Product-specific configured precision; no implicit conversion | Fixed global precision or approved conversion table. |
| Currency and exchange | Single shop currency; reject mixed-currency receipts | Add a rate source and immutable rate snapshot before accepting mixed currencies. |
| Backup compatibility | Write additive version 2; continue reading version 1 | Export version 1 until every workspace has completed an approved local upgrade. |
| Product duplicates | Stable IDs; warn on similar normalized name/unit but never merge automatically | Enforce unique SKU when shops have reliable SKU data. |
| Opening balances | Explicit opening-stock event with date, quantity, and cost basis | Import opening inventory from a reconciled source with signed acceptance. |

These are design recommendations only. Product-owner approval and a separate implementation scope are required before changing stored data, migrations, or stock behavior.

## Implementation status update

The recommendations for local inventory foundation and the next local workflow have since been implemented in scoped batches. Batch 02.1 covers the v2 stock ledger, receipt allocation, weighted-average cost, suggestions, and draft snapshots. Batch 02.2 adds the v3 completed-sale and operating-expense stores, atomic sale posting, sale COGS, and local gross/net profit reporting. See [Batch 02.1 implementation notes](BATCH-02.1-LOCAL-INVENTORY-FOUNDATION.md) and [Batch 02.2 implementation notes](BATCH-02.2-LOCAL-SALES-AND-EXPENSES.md) for actual behavior and limitations. Invoice issuance remains OFF; hosted migrations and legacy Supabase pages remain unchanged.
