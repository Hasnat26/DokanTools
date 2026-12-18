# Billing rules (local-invoice path)

Status: implemented in `src/lib/draft-memo-domain.mjs` (math) and `src/lib/billing.mjs` (options, PDF payload).

## Legal status: UNVERIFIED

The Bangladesh legal treatment of VAT and service charge (who must charge it, at what rate, on what base, whether service
charge is itself VATable, Mushak/tax-invoice formats) has NOT been verified for this project. The app:

- records **owner-entered rates only** (defaults: service charge 0%, VAT 0%),
- never invents, guesses or defaults a BIN / tax number,
- never prints "Tax Invoice" or Mushak wording (the document title is always `INVOICE`),
- gives **no tax advice**. The shop owner is responsible for the rates and BIN they enter.

## Inputs

| Input | Rule |
|---|---|
| Service charge | owner-chosen %, 0-30, up to 2 decimals, default 0. Quick picks 0 / 5 / 10 or custom. Shop default stored locally; overridable per invoice. |
| VAT | owner-chosen %, 0-100 (quick picks 0 / 5 / 7.5 / 10 / 15 or custom), up to 2 decimals, default 0. **Only allowed when the shop BIN/tax number is entered**; otherwise the control is disabled and computing with VAT > 0 fails with `VAT_REQUIRES_BIN`. |
| Discount | optional amount; must be strictly less than the subtotal (`DISCOUNT_EXCEEDS_SUBTOTAL`, `DISCOUNT_MUST_BE_LESS_THAN_SUBTOTAL`). |

## Calculation order (integer minor units = paisa)

```
line total     = round(quantity x unit price)
subtotal       = sum(line totals)
taxable base   = subtotal - discount
service charge = round(base x service rate)
VAT            = round((base + service charge) x VAT rate)     # VAT is charged on base + service charge
grand total    = base + service charge + VAT
paid / due     = grand total - paid
```

**Rounding rule (single, applied to line total, service charge and VAT independently):** round half up to the nearest
paisa, using BigInt integer arithmetic (no floating point). The grand total is a plain sum and is not rounded again.

Worked example: base 100.00, service 5% = 5.00, VAT 7.5% of 105.00 = 7.875 -> 7.88, grand total 112.88.

## What the PDF prints

- `Service Charge (x%)` only when the rate is > 0; `VAT (x%)` and `BIN: <owner-entered value>` only when VAT > 0.
- `Customer:` only when a customer name was entered (no name or phone is ever required).
- `Payment Method: <English label>` and, when entered, `Txn ID: <value>`. The method is a record only; there is no payment-gateway integration.
- Non-cash methods default `Paid` to the full total; cash prints Paid/Due only when an amount is entered.
- `Invoice No: INV-000001...` comes from a per-shop counter in IndexedDB, assigned once per draft at PDF generation
  (atomic transaction; never reused on retry/reload/double-tap; a restored backup can only raise the counter).
- The local invoice is always ONE page (80 mm / 58 mm slip that grows with the content, or fixed A6); see `INVOICE-LAYOUT.md`. There is no `Page x/y` on this path.

## Tests

`tests/billing-options.test.mjs` (0%, 7.5%, half-paisa cases, discount boundary, rate ranges, BIN rule, PDF text) and
`tests/local-store-counters.test.mjs` (counter atomicity, menu seeding, snapshot isolation).
