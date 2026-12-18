# DokanTools — PO-Confirmed Standard Invoice Mockup

**Document type:** Product decision record  
**Decision owner:** Product Owner (PO)  
**Prepared/reviewed by:** PM / AI Team Lead, incorporating CH-1 correction  
**Status:** PO-confirmed invoice format; no implementation approval  
**Scope:** Invoice layout and bill QR purpose only

## 1. Decision

The PO confirmed the previously established Bangla-language food-bill mockup as the standard DokanTools invoice format for small food shops, hotels, and restaurants in Bangladesh. The approved mockup's labels and footer were in Bangla; this is a historical product decision. Repository documentation and application-generated text are now maintained in English.

This decision replaced the generic English invoice layout previously suggested. The record does not authorize replacing the approved layout with a generic invoice format.

## 2. PO-confirmed invoice layout

Illustrative structure, expressed in English here:

- Shop name
- Shop address
- Mobile number
- Google Maps shop location
- Heading: **Food Bill** (the approved mockup heading was in Bangla)
- Bill number
- Date
- Time
- Food/item name
- Quantity
- Price
- Total bill amount
- QR code for bill verification / bill details
- Footer: **Thank you; please visit again!** (the approved mockup footer was in Bangla)

Example:

```text
Shop name
Shop address
Mobile: 01XXXXXXXXX
Google Maps Location

Food Bill

Bill No: 0001
Date: DD-MM-YYYY
Time: HH:MM

Food/Item             Quantity       Price
Rice                       1          ৳30
Chicken                    1          ৳120

Total Bill
৳150

Bill Verification / Bill Details QR
Bill verification / bill details

Thank you; please visit again!
```

The shop details, bill number, food items, and amounts above are examples only. English translations are provided for documentation readability; they do not revise the historical PO decision.

## 3. Bill QR and shop QR are distinct

### Bill verification / bill details QR
- Appears on an individual bill.
- Purpose: identify that bill and provide bill verification/details.
- **PO-confirmed in the invoice mockup.**

### Shop promotional/profile QR
- Purpose: identify the shop and show shop profile/promotional information.
- Separate concept.
- Must not replace the individual bill QR.

The QR implementation remains a technical design matter. Offline-generated bill QR behavior, verification availability before/after internet connectivity, QR payload/reference, and cancelled-bill display have not been finalized.

## 4. Decision status

| Decision | Status |
|---|---|
| Bangla food-bill invoice layout | PO-confirmed |
| Food Bill heading (approved wording was in Bangla) | PO-confirmed |
| Shop name, address, mobile, Google Maps location | PO-confirmed |
| Bill number, date, time | PO-confirmed |
| Food/item, quantity, price, total | PO-confirmed |
| Thank-you footer (approved wording was in Bangla) | PO-confirmed |
| Bill verification/details QR | PO-confirmed |
| Shop promotional QR as a substitute for bill QR | Not accepted |
| QR technical implementation/offline verification | Pending technical design |

## 5. Governance and limitations

- This record documents the PO-confirmed invoice mockup and QR distinction only.
- It does not reopen unrelated PO decisions.
- No code, database, migration, branch, PR, deployment, or pilot implementation is authorized by this record.
- M0-01: **NOT ACCEPTED**
- Implementation approval: **NOT GRANTED**
- Financial pilot: **NO-GO**
- Technical design: **CONDITIONAL GO**
- Implementation readiness: **NO-GO**

---
This document records product direction. It is not evidence that invoice or QR functionality has been implemented or tested.
