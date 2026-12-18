// Local-invoice PDF: narrow restaurant-style slip (80 mm default, 58 mm option) with a height computed from the
// content, or a fixed A6 page. ALWAYS exactly one page: there is no continuation path here. English text only
// (same validation as the legacy A6 generator); currency printed as "BDT".
//
// Slips are built in two passes: the layout runs once on a tall scratch document to measure the content, then the
// real jsPDF document is created with that exact height (min 100 mm) and the same layout is drawn again.
import { jsPDF } from "jspdf";
import { english, formatInvoiceDateTime, PRINTABLE, safe, NonEnglishTextError } from "./legacy-draft-memo-pdf.mjs";
import { logoPlacement } from "./shop-logo.mjs";
import { requireInvoiceEnglish } from "./invoice-english-text.mjs";

export { NonEnglishTextError };
export const MIN_SLIP_HEIGHT_MM = 100;
export const MAX_SLIP_HEIGHT_MM = 2000;
const SCRATCH_HEIGHT_MM = 4000;

// margin: printable-area safety margin per side. 80 mm paper prints ~72 mm and 58 mm paper ~48-50 mm on most
// thermal printers; this is an assumption (printing is UNVERIFIED, see docs/INVOICE-LAYOUT.md).
export const PAPER_SIZES = {
  slip80: { id: "slip80", label: "80 mm slip", width: 80, margin: 4, sizes: [7.5], nameSize: 11, qr: 22, logoH: 14, noteSize: 6.5, cols: [13, 13, 16] },
  slip58: { id: "slip58", label: "58 mm slip", width: 58, margin: 4, sizes: [7], nameSize: 10, qr: 22, logoH: 14, noteSize: 6.5, cols: null /* stacked */ },
  a6: { id: "a6", label: "A6 (105 x 148 mm)", width: 105, height: 148, margin: 6, sizes: [7, 6.5, 6, 5.5], nameSize: 12, qr: 15, logoH: 12, noteSize: 6, cols: [14, 17, 19] },
};
export const PAPER_IDS = Object.keys(PAPER_SIZES);
export const DEFAULT_PAPER = "slip80";
export const normalizePaper = id => (PAPER_SIZES[id] ? id : DEFAULT_PAPER);

export class InvoiceOverflowError extends Error {
  constructor(paper, detail) {
    super(`INVOICE_OVERFLOW: content does not fit ${PAPER_SIZES[paper]?.label || paper}${detail ? " (" + detail + ")" : ""}.`);
    this.name = "InvoiceOverflowError";
    this.code = paper === "a6" ? "A6_OVERFLOW" : "SLIP_TOO_LONG";
    this.paper = paper;
  }
}

/** Draws the whole invoice on `doc` and returns the y (mm) just below the last printed element. */
function layout(doc, data, spec, fs) {
  const W = spec.width, M = spec.margin, C = W - 2 * M, cx = W / 2, R = W - M;
  const lh = fs * 0.44;
  const set = (bold, size = fs) => { doc.setFont("helvetica", bold ? "bold" : "normal"); doc.setFontSize(size); };
  const wrap = (text, width, size = fs, bold = false) => { set(bold, size); return doc.splitTextToSize(text, width); };
  const rule = (weight = 0.2, dashed = false) => { doc.setLineWidth(weight); if (dashed) doc.setLineDashPattern([0.8, 0.8], 0); doc.line(M, y, R, y); if (dashed) doc.setLineDashPattern([], 0); };
  doc.setTextColor(0, 0, 0); doc.setDrawColor(0, 0, 0); doc.setLineWidth(0.2);
  let y = 4;
  const slip = !spec.height;

  // ---- header
  const shop = data.shop || {};
  const shopName = english(shop.name, "shop name");
  if (!shopName) throw new Error("SHOP_NAME_REQUIRED");
  const address = english(shop.address, "shop address"), phone = english(shop.phone, "shop phone");
  if (data.logoDataUrl && /^data:image\/(?:png|jpeg|webp);base64,/i.test(data.logoDataUrl)) {
    try {
      const format = data.logoDataUrl.slice(5, data.logoDataUrl.indexOf(";")).split("/")[1].toUpperCase();
      const props = doc.getImageProperties(data.logoDataUrl);
      const size = logoPlacement(props.width, props.height, C, { targetHeight: spec.logoH });
      doc.addImage(data.logoDataUrl, format, cx - size.width / 2, y, size.width, size.height);
      y += size.height + 1.6;
    } catch { /* logo is optional; print nothing (no placeholder) on failure */ }
  }
  const nameLines = wrap(shopName, C, spec.nameSize, true);
  const nameLh = spec.nameSize * 0.44;
  doc.text(nameLines, cx, y + nameLh * 0.8, { align: "center" }); y += nameLines.length * nameLh + 1;
  for (const d of [address, phone ? "Tel: " + phone : "", shop.taxId ? `${english(shop.taxIdLabel || "BIN", "tax ID label")}: ${english(shop.taxId, "tax ID")}` : ""].filter(Boolean)) {
    const t = wrap(d, C); doc.text(t, cx, y + lh * 0.8, { align: "center" }); y += t.length * lh + 0.4;
  }
  y += 1.2; rule(0.4, slip); y += 3.7;
  set(true, 10); doc.text("INVOICE", cx, y, { align: "center" }); y += 2.2;
  rule(0.2, slip); y += lh + 0.4;

  // ---- meta rows: label left, value right
  const inv = data.invoice || {};
  const when = formatInvoiceDateTime(inv.issuedAt ?? new Date());
  const pair = (left, right, bold = false, size = fs, gap = 0.9) => {
    set(bold, size);
    const lw = doc.getTextWidth(left), rw = doc.getTextWidth(right);
    if (lw + rw + 2 <= C) { doc.text(left, M, y); doc.text(right, R, y, { align: "right" }); y += size * 0.44 + gap; }
    else { doc.text(left, M, y); y += size * 0.44 + 0.4; doc.text(right, R, y, { align: "right" }); y += size * 0.44 + gap; }
  };
  const metaRow = (key, value) => {
    set(true); const kw = doc.getTextWidth(key + ": ") + 1;
    const lines = wrap(value, C - kw - 1);
    set(true); doc.text(key + ":", M, y); set(false); doc.text(lines, R, y, { align: "right" });
    y += lines.length * lh + 0.9;
  };
  if (inv.number) metaRow("Invoice No", english(inv.number, "invoice number"));
  set(true); doc.text("Date:", M, y); set(false); doc.text(when.date, M + doc.getTextWidth("Date: ") + 0.5, y);
  set(true); const tl = "Time:"; const tv = when.time; set(false); const tw = doc.getTextWidth(tv); set(true);
  doc.text(tl, R - tw - doc.getTextWidth(tl) - 1.2, y); set(false); doc.text(tv, R, y, { align: "right" }); y += lh + 0.9;
  if (inv.table) metaRow("Table", english(inv.table, "table"));
  if (inv.customer) metaRow("Customer", english(inv.customer, "customer name"));
  y += 0.4;

  // ---- item table
  const stacked = !spec.cols;
  const [qtyW, rateW, amtW] = spec.cols || [0, 0, 0];
  const descW = C - qtyW - rateW - amtW, pad = slip ? 1.8 : 1.3;
  const xQty = M + descW + qtyW, xRate = xQty + rateW, xAmt = R; // right edges of the numeric columns
  // stacked (58 mm): Qty left, Rate and Amount right-aligned columns under a one-line header
  const sQty = M, sRate = M + C * 0.62, sAmt = R;
  rule(0.3, slip); y += 3.1;
  set(true);
  if (!stacked) {
    doc.text("Description", M, y); doc.text("Qty", xQty - 1, y, { align: "right" }); doc.text("Rate", xRate - 1, y, { align: "right" }); doc.text("Amount", xAmt, y, { align: "right" });
  } else {
    doc.text("Item", M, y); y += lh + 0.6;
    doc.text("Qty", sQty, y); doc.text("Rate", sRate, y, { align: "right" }); doc.text("Amount", sAmt, y, { align: "right" });
  }
  y += 1.6; rule(0.3, slip); y += 3.1; doc.setLineWidth(0.1); set(false);
  for (const [index, line] of (data.lines || []).entries()) {
    const label = english(line.englishName || line.name, `item name (line ${index + 1})`);
    const unit = line.englishUnit || line.unit;
    if (!PRINTABLE.test(safe(unit))) throw new NonEnglishTextError(`unit (line ${index + 1})`, safe(unit));
    const qty = safe(line.quantity) + (safe(unit) ? " " + safe(unit) : "");
    set(false);
    if (!stacked) {
      const name = wrap(label, descW - 1.5), q = wrap(qty, qtyW - 1);
      const rows = Math.max(name.length, q.length);
      doc.text(name, M, y); doc.text(q, xQty - 1, y, { align: "right" });
      doc.text(safe(line.unitPrice), xRate - 1, y, { align: "right" }); doc.text(safe(line.lineTotal), xAmt, y, { align: "right" });
      y += rows * lh + pad;
    } else {
      const name = wrap(label, C), q = wrap(qty, sRate - M - 12);
      doc.text(name, M, y); y += name.length * lh + 0.2;
      doc.text(q, sQty, y); doc.text(safe(line.unitPrice), sRate, y, { align: "right" }); doc.text(safe(line.lineTotal), sAmt, y, { align: "right" });
      y += q.length * lh + pad;
    }
    // separator midway between this row's descenders and the next row's cap height
    const sepY = (y - lh - pad) + (0.7 + lh + pad - fs * 0.25) / 2;
    doc.setDrawColor(190, 190, 190); doc.setLineWidth(0.1); doc.line(M, sepY, R, sepY); doc.setDrawColor(0, 0, 0);
  }
  y -= 1.4; rule(0.3, slip); y += 3.2;

  // ---- totals
  const t = data.totals || {};
  const money = v => "BDT " + safe(v);
  const rows = [["Subtotal", t.subtotal != null && money(t.subtotal)], ["Discount", t.discount && "- " + money(t.discount)], [t.serviceChargeLabel || "Service Charge", t.serviceCharge && money(t.serviceCharge)], [t.taxLabel || "VAT", t.tax && money(t.tax)]].filter(r => r[1]);
  for (const [label, value] of rows) pair(english(label, "total label"), value);
  y -= 0.3; rule(0.4, false); y += 3.4;
  pair("GRAND TOTAL", money(t.grandTotal), true, fs + 3, 1.6);
  for (const [label, value] of [["Paid", t.paid], ["Due", t.due]]) if (value !== null && value !== undefined && value !== "") pair(label, money(value), label === "Due", fs + (label === "Due" ? 1 : 0), 0.6);
  const method = data.payment?.method ? english(data.payment.method, "payment method") : "";
  const txnId = data.payment?.txnId ? english(data.payment.txnId, "transaction ID") : "";
  if (method) { set(false); const ml = wrap("Payment Method: " + method, C); doc.text(ml, M, y); y += ml.length * lh + 0.9; }
  if (txnId) { set(false); const xl = wrap("Txn ID: " + txnId, C); doc.text(xl, M, y); y += xl.length * lh + 0.9; }

  // ---- footer block
  y += 0.6; rule(0.2, slip); y += 3.4;
  const qr = data.qrDataUrl ? spec.qr : 0;
  if (qr) {
    doc.addImage(data.qrDataUrl, "PNG", cx - qr / 2, y, qr, qr);
    if (shop.mapUrl) doc.link(cx - qr / 2, y, qr, qr, { url: shop.mapUrl });
    y += qr + 2.2;
    const cap = wrap(shop.mapUrl ? "Scan for shop location (Google Maps)" : "Scan to visit shop profile", C, spec.noteSize);
    doc.text(cap, cx, y, { align: "center" }); y += cap.length * spec.noteSize * 0.44 + 1.4;
  }
  set(true, fs + 1.5); doc.text("Thank you for your visit!", cx, y + 1, { align: "center" }); y += 4.1;
  const notes = wrap("This is a computer-generated invoice and requires no signature.", C, spec.noteSize);
  doc.text(notes, cx, y, { align: "center" }); y += notes.length * spec.noteSize * 0.44 + 0.9;
  if (data.draft !== false) { const d = wrap("DRAFT - NOT AN ISSUED INVOICE", C, spec.noteSize, true); doc.text(d, cx, y, { align: "center" }); y += d.length * spec.noteSize * 0.44 + 0.9; }
  return y;
}

/**
 * Builds the invoice PDF on `paper` (slip80 | slip58 | a6). Always one page: a slip grows to fit the content, A6
 * throws InvoiceOverflowError (code A6_OVERFLOW) when it cannot fit, and nothing ever adds a second page.
 */
export function createInvoicePdf(data, { paper = DEFAULT_PAPER } = {}) {
  const shop = data?.shop || {};
  const invoice = data?.invoice || {};
  const payment = data?.payment || {};
  requireInvoiceEnglish(shop.name, "shop name");
  requireInvoiceEnglish(shop.address, "shop address");
  requireInvoiceEnglish(shop.phone, "shop phone number");
  if (!String(shop.address ?? "").trim()) throw new Error("SHOP_ADDRESS_REQUIRED: Enter the written shop address in English.");
  if (!String(shop.phone ?? "").trim()) throw new Error("SHOP_PHONE_REQUIRED: Enter the shop mobile number using English digits.");
  requireInvoiceEnglish(shop.taxId, "BIN");
  requireInvoiceEnglish(invoice.number, "invoice number");
  requireInvoiceEnglish(invoice.table, "table / counter reference");
  requireInvoiceEnglish(invoice.customer, "customer name");
  requireInvoiceEnglish(payment.method, "payment method");
  requireInvoiceEnglish(payment.txnId, "payment reference");
  for (const [key, label] of [["subtotal", "subtotal"], ["discount", "discount"], ["serviceCharge", "service charge"], ["tax", "VAT"], ["grandTotal", "grand total"], ["paid", "paid amount"], ["due", "balance due"], ["taxLabel", "VAT label"], ["serviceChargeLabel", "service charge label"]]) {
    requireInvoiceEnglish(data?.totals?.[key], label);
  }
  for (const [index, line] of (data?.lines || []).entries()) {
    requireInvoiceEnglish(line?.englishName || line?.name, `item ${index + 1} name`);
    requireInvoiceEnglish(line?.englishUnit || line?.unit, `item ${index + 1} unit`);
    requireInvoiceEnglish(line?.quantity, `item ${index + 1} quantity`);
    requireInvoiceEnglish(line?.unitPrice, `item ${index + 1} rate`);
    requireInvoiceEnglish(line?.lineTotal, `item ${index + 1} amount`);
  }
  const id = PAPER_SIZES[paper] ? paper : DEFAULT_PAPER;
  const spec = PAPER_SIZES[id];
  let doc, bodySize = spec.sizes[0];
  if (spec.height) { // fixed A6
    for (const fs of spec.sizes) {
      const candidate = new jsPDF({ orientation: "portrait", unit: "mm", format: "a6", compress: true });
      const end = layout(candidate, data, spec, fs);
      if (end + 2.5 <= spec.height) { doc = candidate; bodySize = fs; break; }
    }
    if (!doc) throw new InvoiceOverflowError(id, "reduce bill lines or shorten item names");
  } else {
    const scratch = new jsPDF({ orientation: "portrait", unit: "mm", format: [spec.width, SCRATCH_HEIGHT_MM], compress: true });
    const end = layout(scratch, data, spec, spec.sizes[0]);
    const height = Math.max(MIN_SLIP_HEIGHT_MM, Math.ceil(end + 4));
    if (height > MAX_SLIP_HEIGHT_MM) throw new InvoiceOverflowError(id, `${height} mm`);
    doc = new jsPDF({ orientation: "portrait", unit: "mm", format: [spec.width, height], compress: true });
    layout(doc, data, spec, spec.sizes[0]);
  }
  if (doc.getNumberOfPages() !== 1) throw new Error("INVOICE_PDF_MUST_BE_ONE_PAGE");
  doc.invoiceLayout = { paper: id, bodySizePt: bodySize, widthMm: doc.internal.pageSize.getWidth(), heightMm: doc.internal.pageSize.getHeight() };
  return doc;
}
