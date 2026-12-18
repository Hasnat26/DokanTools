// Billing glue for the local-first invoice page: payment methods, rate parsing, totals and the PDF payload.
// Pure functions only (no IndexedDB / DOM) so everything here is unit-tested under node.
// Calculation order and rounding are defined once in draft-memo-domain.mjs and documented in docs/BILLING-RULES.md.
// The app records owner-entered rates only; it gives no tax advice and never invents or defaults a BIN.
import { calculateDraftMemo } from "./legacy-draft-memo-domain.mjs";
import { formatLocalBDT, validateLocalUnitPrice } from "./local-first-invoice.mjs";
import { isPrintableEnglish } from "./legacy-draft-memo-pdf.mjs";

export const SERVICE_CHARGE_QUICK = ["0", "5", "10"];
export const VAT_QUICK = ["0", "5", "7.5", "10", "15"];
export const MAX_SERVICE_RATE = 30;

// Payment method labels are stored and printed in English.
export const PAYMENT_METHODS = [
  { id: "cash", en: "Cash", cash: true },
  { id: "bkash", en: "bKash", cash: false },
  { id: "nagad", en: "Nagad", cash: false },
  { id: "rocket", en: "Rocket", cash: false },
  { id: "upay", en: "Upay", cash: false },
  { id: "bangla_qr", en: "Bangla QR", cash: false },
  { id: "card", en: "Card (Credit/Debit)", cash: false },
  { id: "bank", en: "Bank Transfer", cash: false },
  { id: "other", en: "Other", cash: false },
];
export const paymentMethodById = id => PAYMENT_METHODS.find(m => m.id === id) || PAYMENT_METHODS[0];

/** Parse a percentage typed by the owner: "" -> "0.00"; up to 2 decimals; 0..max. Returns null when invalid. */
export function parseRate(text, max) {
  const raw = String(text ?? "").trim();
  if (raw === "") return "0.00";
  if (!/^\d+(?:\.\d{1,2})?$/.test(raw)) return null;
  const hundredths = BigInt(raw.split(".")[0]) * 100n + BigInt(((raw.split(".")[1] || "") + "00").slice(0, 2));
  if (hundredths > BigInt(Math.round(max * 100))) return null;
  const [w, f = ""] = raw.split(".");
  return `${w}.${(f + "00").slice(0, 2)}`;
}
/** "5.00" -> "5", "7.50" -> "7.5", "12.25" -> "12.25" (used in "Service Charge (5%)" / "VAT (7.5%)"). */
export const rateLabel = rate => `${Number(rate)}%`;
const isPositive = rate => Number(rate) > 0;

/**
 * Totals for one invoice. `input`: { lines:[{name, englishName, quantity, unitPrice}], discount, serviceRate, vatRate,
 * taxId, paymentMethod, paid }. VAT > 0 requires a BIN/tax number entered by the owner. A non-cash method defaults
 * Paid to the full total; cash leaves Paid/Due off the invoice unless an amount is entered.
 */
export function computeInvoiceBilling(input) {
  const fail = reason => ({ valid: false, reason });
  const serviceRate = parseRate(input.serviceRate, MAX_SERVICE_RATE);
  if (serviceRate === null) return fail("INVALID_SERVICE_CHARGE_RATE");
  const vatRate = parseRate(input.vatRate, 100);
  if (vatRate === null) return fail("INVALID_TAX_RATE");
  const taxId = String(input.taxId ?? "").trim();
  if (isPositive(vatRate) && !taxId) return fail("VAT_REQUIRES_BIN");
  const lines = Array.isArray(input.lines) ? input.lines : [];
  for (const line of lines) if (!validateLocalUnitPrice(line?.unitPrice).valid) return fail("INVALID_UNIT_PRICE");
  const discountText = String(input.discount ?? "").trim();
  const method = paymentMethodById(input.paymentMethod);
  const paidText = String(input.paid ?? "").trim();
  const lineInput = lines.map((l, i) => ({ product_id: String(i + 1), item_name: String(l.englishName || l.name || "").trim() || "-", quantity: String(l.quantity ?? ""), unit_price: String(l.unitPrice ?? "") }));
  const options = {
    discountEnabled: discountText !== "" && Number(discountText) !== 0, discountAmount: discountText || "0",
    serviceChargeEnabled: isPositive(serviceRate), serviceChargeRate: serviceRate,
    taxEnabled: isPositive(vatRate), taxRate: vatRate,
    paidEnabled: paidText !== "", paidAmount: paidText || "0",
  };
  let calc = calculateDraftMemo(lineInput, options);
  if (!calc.valid) return fail(calc.reason);
  if (!method.cash && paidText === "") {
    // Non-cash default: Paid = full total (the method only records how the customer paid).
    const grand = String(calc.grandTotalMinor).padStart(3, "0");
    calc = calculateDraftMemo(lineInput, { ...options, paidEnabled: true, paidAmount: `${grand.slice(0, -2)}.${grand.slice(-2)}` });
    if (!calc.valid) return fail(calc.reason);
  }
  return { valid: true, reason: null, serviceRate, vatRate, taxId, method, calc };
}

const money = minor => formatLocalBDT(minor);

/** Payload for createDraftMemoPdf. VAT/BIN lines appear only when VAT > 0; service charge only when > 0. */
export function buildInvoicePdfData({ shop, invoiceNumber, issuedAt, customerName, lines, billing, paymentMethod, txnId, qrDataUrl = "", logoDataUrl = "" }) {
  const c = billing.calc, vat = isPositive(billing.vatRate), service = isPositive(billing.serviceRate);
  const method = paymentMethodById(paymentMethod);
  const hasPaid = c.paidMinor > 0 || !method.cash;
  return {
    shop: { name: shop.name, address: shop.address, phone: shop.phone, mapUrl: shop.mapUrl || undefined, ...(vat ? { taxId: billing.taxId, taxIdLabel: "BIN" } : {}) },
    invoice: { number: invoiceNumber || undefined, issuedAt: issuedAt ?? new Date(), customer: String(customerName ?? "").trim() || undefined },
    lines: lines.map((l, i) => ({ name: l.englishName || l.name, quantity: String(l.quantity), unit: l.englishUnit || l.unit, unitPrice: formatLocalBDT(Math.round(Number(l.unitPrice) * 100)), lineTotal: money(c.lineTotals[i]) })),
    totals: {
      subtotal: money(c.subtotalMinor), discount: c.discountMinor > 0 ? money(c.discountMinor) : null,
      serviceCharge: service ? money(c.serviceChargeMinor) : null, serviceChargeLabel: service ? `Service Charge (${rateLabel(billing.serviceRate)})` : null,
      tax: vat ? money(c.taxMinor) : null, taxLabel: vat ? `VAT (${rateLabel(billing.vatRate)})` : null,
      grandTotal: money(c.grandTotalMinor), paid: hasPaid ? money(c.paidMinor) : null, due: hasPaid ? money(c.dueMinor) : null,
    },
    payment: { method: method.en, txnId: String(txnId ?? "").trim() || undefined },
    qrDataUrl, logoDataUrl,
  };
}

/**
 * Pre-flight check for English-only invoice fields. Empty array = safe to generate.
 */
export function findEnglishProblems({ shop, customerName, lines, txnId, taxId }) {
  const out = [];
  const bad = value => !isPrintableEnglish(value);
  if (bad(shop?.name)) out.push({ field: "shop.name", message: "Enter the shop name in English." });
  if (bad(shop?.address)) out.push({ field: "shop.address", message: "Enter the written shop address in English." });
  if (bad(shop?.phone)) out.push({ field: "shop.phone", message: "Enter the shop phone number using English digits." });
  if (bad(customerName)) out.push({ field: "customer", message: "Enter the customer name in English, or leave it blank." });
  if (bad(txnId)) out.push({ field: "txn", message: "Enter the transaction or reference ID using English letters and digits." });
  if (bad(taxId)) out.push({ field: "bin", message: "Enter the BIN using English letters and digits." });
  (lines || []).forEach((line, index) => {
    const item = index + 1;
    if (!String(line.englishName ?? "").trim() || bad(line.englishName)) out.push({ field: "line." + index + ".english", message: "Item " + item + ": enter an English name for the invoice." });
    const unit = line.englishUnit || line.unit;
    if (bad(unit) || !String(unit ?? "").trim()) out.push({ field: "line." + index + ".unit", message: "Item " + item + ": enter the unit in English (for example, plate, pc, or kg)." });
  });
  return out;
}
