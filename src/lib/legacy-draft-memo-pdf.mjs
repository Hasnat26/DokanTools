import { jsPDF } from "jspdf";
import { logoPlacement } from "./shop-logo.mjs";
import { requireInvoiceEnglish } from "./invoice-english-text.mjs";

// Hotel-style, English-only A6 invoice. jsPDF's built-in Helvetica is WinAnsi only: it cannot shape Bangla
// (Bangla would print as mojibake), so every printed string is validated and non-Latin text is REJECTED,
// never silently printed. Currency is printed as "BDT" (no taxka glyph). No VAT/BIN number is ever invented:
// it is printed only when the caller passes shop.taxId (entered by the owner).
export const safe = v => String(v ?? "").trim();
export const PRINTABLE = /^[ -~ -ÿ]*$/;
export class NonEnglishTextError extends Error {
  constructor(field, value) {
    super(`ENGLISH_TEXT_REQUIRED: "${field}" contains characters the invoice font cannot print (Bangla or other scripts). Enter an English ${field}.`);
    this.name = "NonEnglishTextError";
    this.field = field;
    this.value = value;
  }
}
export const isPrintableEnglish = value => PRINTABLE.test(safe(value));
export const english = (value, field) => {
  const text = safe(value).replace(/\s+/g, " ");
  if (!PRINTABLE.test(text)) throw new NonEnglishTextError(field, text);
  return text;
};

const W = 105, H = 148, M = 6, C = W - 2 * M;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export function formatInvoiceDateTime(value, timeZone = "Asia/Dhaka") {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) throw new Error("INVALID_INVOICE_DATE");
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone, year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(d).map(p => [p.type, p.value]));
  const hour = parts.hour === "24" ? "00" : parts.hour;
  return { date: `${parts.day.padStart(2, "0")} ${MONTHS[Number(parts.month) - 1]} ${parts.year}`, time: `${hour}:${parts.minute}` };
}
export function formatInvoiceNumber(sequence, prefix = "INV") {
  if (!Number.isSafeInteger(sequence) || sequence < 1) throw new Error("INVALID_INVOICE_SEQUENCE");
  return `${safe(prefix) || "INV"}-${String(sequence).padStart(6, "0")}`;
}

// Fixed A6 page. Body text starts at 7 pt and shrinks to 5.5 pt before we give up; we never clip or scale
// content past that, and never add continuation pages (the paper is a single A6 slip).
const SIZES = [7, 6.5, 6, 5.5];

function draw(data, fs, paginate = false) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a6", compress: true });
  const lh = fs * 0.46;                      // line height in mm
  const set = (bold, size = fs) => { doc.setFont("helvetica", bold ? "bold" : "normal"); doc.setFontSize(size); };
  const wrap = (text, width, size = fs, bold = false) => { set(bold, size); return doc.splitTextToSize(text, width); };
  doc.setTextColor(0, 0, 0); doc.setDrawColor(0, 0, 0); doc.setLineWidth(0.2);
  let y = 6;

  // ---- header: optional logo, shop name, address, phone, optional tax ID
  const shop = data.shop || {};
  const shopName = english(shop.name, "shop name");
  if (!shopName) throw new Error("SHOP_NAME_REQUIRED");
  const address = english(shop.address, "shop address"), phone = english(shop.phone, "shop phone");
  if (data.logoDataUrl && /^data:image\/(?:png|jpeg|webp);base64,/i.test(data.logoDataUrl)) {
    try {
      const format = data.logoDataUrl.slice(5, data.logoDataUrl.indexOf(";")).split("/")[1].toUpperCase();
      const props = doc.getImageProperties(data.logoDataUrl);
      const size = logoPlacement(props.width, props.height, C, { targetHeight: 12 }); // aspect ratio preserved, never stretched
      doc.addImage(data.logoDataUrl, format, W / 2 - size.width / 2, y, size.width, size.height); y += size.height + 1.5;
    } catch { /* logo is optional; omit on failure */ }
  }
  const nameLines = wrap(shopName, C, 12, true);
  doc.text(nameLines, W / 2, y + 3.5, { align: "center" }); y += nameLines.length * 5 + 1;
  set(false, fs);
  for (const d of [address, phone ? "Tel: " + phone : "", shop.taxId ? `${english(shop.taxIdLabel || "BIN", "tax ID label")}: ${english(shop.taxId, "tax ID")}` : ""].filter(Boolean)) {
    const t = wrap(d, C); doc.text(t, W / 2, y + 2, { align: "center" }); y += t.length * lh + 0.3;
  }
  y += 1.5; doc.setLineWidth(0.4); doc.line(M, y, W - M, y); y += 4;
  set(true, 10); doc.text("INVOICE", W / 2, y, { align: "center" }); y += 2.5;
  doc.setLineWidth(0.2); doc.line(M, y, W - M, y); y += 3.5;

  // ---- meta: invoice no, date, time, table, customer
  const inv = data.invoice || {};
  const when = formatInvoiceDateTime(inv.issuedAt ?? new Date());
  const meta = [["Invoice No", inv.number && english(inv.number, "invoice number")], ["Date", when.date], ["Time", when.time], ["Table", inv.table && english(inv.table, "table")], ["Customer", inv.customer && english(inv.customer, "customer name")]].filter(r => r[1]);
  for (let i = 0; i < meta.length; i += 2) {
    const pair = meta.slice(i, i + 2);
    pair.forEach(([k, v], j) => { const x = M + j * (C / 2); set(true); doc.text(k + ":", x, y); set(false); const t = wrap(v, C / 2 - 17); doc.text(t[0], x + 15, y); });
    y += lh + 0.9;
  }
  y += 0.5;

  // ---- item table: Description | Qty | Rate | Amount
  const widths = [43, 14, 17, 19], xs = [M, M + 43, M + 57, M + 74];
  const tableHead = () => {
    doc.setLineWidth(0.3); doc.line(M, y, W - M, y); y += 3.2;
    set(true); doc.text("Description", xs[0], y); doc.text("Qty", xs[1] + widths[1] - 1, y, { align: "right" });
    doc.text("Rate", xs[2] + widths[2] - 1, y, { align: "right" }); doc.text("Amount", xs[3] + widths[3], y, { align: "right" });
    y += 1.6; doc.line(M, y, W - M, y); y += 3.2; doc.setLineWidth(0.1); set(false);
  };
  // Content must end above the bottom margin; with `paginate` the item table continues on further A6 pages.
  const bottomLimit = H - 8;
  const newPage = label => {
    if (!paginate) throw new Error("A6 PDF content overflow. Reduce bill lines or shorten item names.");
    doc.addPage("a6", "portrait"); doc.setTextColor(0, 0, 0); doc.setDrawColor(0, 0, 0);
    y = 7; set(true, 8); doc.text(`${shopName} - Invoice${inv.number ? " " + english(inv.number, "invoice number") : ""} (${label})`, W / 2, y, { align: "center" }); y += 4;
  };
  tableHead();
  for (const [index, line] of (data.lines || []).entries()) {
    const label = english(line.englishName || line.name, `item name (line ${index + 1})`);
    const unit = line.englishUnit || line.unit;
    const qty = safe(line.quantity) + (unit && PRINTABLE.test(safe(unit)) ? " " + safe(unit) : "");
    if (!PRINTABLE.test(safe(unit))) throw new NonEnglishTextError(`unit (line ${index + 1})`, safe(unit));
    const name = wrap(label, widths[0] - 1.5), q = wrap(qty, widths[1] - 1);
    const rows = Math.max(name.length, q.length);
    if (y + rows * lh + 1.1 > bottomLimit) { newPage("continued"); tableHead(); }
    doc.text(name, xs[0], y);
    doc.text(q, xs[1] + widths[1] - 1, y, { align: "right" });
    doc.text(safe(line.unitPrice), xs[2] + widths[2] - 1, y, { align: "right" });
    doc.text(safe(line.lineTotal), xs[3] + widths[3], y, { align: "right" });
    y += rows * lh + 1.1;
    doc.setDrawColor(190, 190, 190); doc.line(M, y - 2.1, W - M, y - 2.1); doc.setDrawColor(0, 0, 0);
  }
  doc.setLineWidth(0.3); doc.line(M, y - 1.2, W - M, y - 1.2); y += 2;

  // ---- totals (kept together with the footer on the final page)
  const needBelow = 62 + (data.qrDataUrl ? 21 : 0);
  if (paginate && y + needBelow > H) newPage("continued");
  const t = data.totals || {};
  const money = v => "BDT " + safe(v);
  const rows = [["Subtotal", t.subtotal], ["Discount", t.discount && "- " + money(t.discount)], [t.serviceChargeLabel || "Service Charge", t.serviceCharge && money(t.serviceCharge)], [t.taxLabel || "VAT", t.tax && money(t.tax)]].filter(r => r[1] !== null && r[1] !== undefined && r[1] !== "" && r[1] !== false);
  for (const [label, value] of rows) { set(false); doc.text(english(label, "total label"), M, y); doc.text(label === "Subtotal" ? money(value) : safe(value), W - M, y, { align: "right" }); y += lh + 0.9; }
  doc.setLineWidth(0.4); doc.line(M, y - 1.5, W - M, y - 1.5); y += 2;
  set(true, fs + 3); doc.text("GRAND TOTAL", M, y); doc.text(money(t.grandTotal), W - M, y, { align: "right" }); y += lh + 2.2;
  const tail = [["Paid", t.paid], ["Due", t.due]].filter(r => r[1] !== null && r[1] !== undefined && r[1] !== "");
  for (const [label, value] of tail) { set(label === "Due", fs + (label === "Due" ? 1 : 0)); doc.text(label, M, y); doc.text(money(value), W - M, y, { align: "right" }); y += lh + 1; }
  const method = data.payment?.method ? english(data.payment.method, "payment method") : "";
  const txnId = data.payment?.txnId ? english(data.payment.txnId, "transaction ID") : "";
  if (method) { set(false); doc.text("Payment Method: " + method, M, y); y += lh + 1; }
  if (txnId) { set(false); const tl = wrap("Txn ID: " + txnId, C); doc.text(tl, M, y); y += tl.length * lh + 1; }

  // ---- footer block, anchored to the bottom of the page
  const qr = data.qrDataUrl ? 15 : 0;
  const note = data.draft === false ? [] : ["DRAFT - NOT AN ISSUED INVOICE"];
  const footerH = 4 + (qr ? qr + 6 : 0) + 4 + 3.5 + note.length * 3.5 + 3;
  const footerTop = H - 4 - footerH;
  if (y > footerTop) throw new Error("A6 PDF content overflow. Reduce bill lines or shorten item names.");
  let fy = footerTop;
  doc.setLineWidth(0.2); doc.line(M, fy, W - M, fy); fy += 4;
  if (qr) {
    doc.addImage(data.qrDataUrl, "PNG", (W - qr) / 2, fy, qr, qr);
    if (shop.mapUrl) doc.link((W - qr) / 2, fy, qr, qr, { url: shop.mapUrl });
    fy += qr + 3; set(false, 6); doc.text(shop.mapUrl ? "Scan for shop location (Google Maps)" : "Scan to visit shop profile", W / 2, fy, { align: "center" }); fy += 4;
  }
  set(true, fs + 1.5); doc.text("Thank you for your visit!", W / 2, fy, { align: "center" }); fy += 3.8;
  set(false, 6); doc.text("This is a computer-generated invoice and requires no signature.", W / 2, fy, { align: "center" }); fy += 3.5;
  for (const n of note) { set(true, 6); doc.text(n, W / 2, fy, { align: "center" }); fy += 3.5; }
  // Continuation pages: stamp "Page x/y" on every page once the total is known.
  const pages = doc.getNumberOfPages();
  if (pages > 1) for (let i = 1; i <= pages; i++) { doc.setPage(i); set(false, 6); doc.text(`Page ${i}/${pages}`, W - M, H - 2.5, { align: "right" }); }
  return doc;
}

export function createDraftMemoPdf(data) {
  requireInvoiceEnglish(data?.shop?.name, "shop name");
  requireInvoiceEnglish(data?.shop?.address, "shop address");
  requireInvoiceEnglish(data?.shop?.phone, "shop phone number");
  if (!String(data?.shop?.address ?? "").trim()) throw new Error("SHOP_ADDRESS_REQUIRED: Enter the written shop address in English.");
  if (!String(data?.shop?.phone ?? "").trim()) throw new Error("SHOP_PHONE_REQUIRED: Enter the shop mobile number using English digits.");
  requireInvoiceEnglish(data?.shop?.taxId, "BIN");
  requireInvoiceEnglish(data?.invoice?.number, "invoice number");
  requireInvoiceEnglish(data?.invoice?.table, "table / counter reference");
  requireInvoiceEnglish(data?.invoice?.customer, "customer name");
  requireInvoiceEnglish(data?.payment?.method, "payment method");
  requireInvoiceEnglish(data?.payment?.txnId, "payment reference");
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
  let lastError;
  const allowContinuation = data?.allowContinuation === true;
  // With continuation enabled we keep a legibility floor of 6.5 pt on the single-slip attempt (shrinking to 5.5 pt
  // would squeeze ~20 rows onto one slip); beyond that the table continues on the next page.
  for (const fs of allowContinuation ? SIZES.filter(size => size >= 6.5) : SIZES) {
    try {
      const doc = draw(data, fs);
      if (doc.getNumberOfPages() !== 1) throw new Error("A6 PDF must remain one page.");
      const s = doc.internal.pageSize;
      if (Math.abs(s.getWidth() - 105) > 0.02 || Math.abs(s.getHeight() - 148) > 0.02) throw new Error("PDF page size is not A6 portrait.");
      return doc;
    } catch (error) {
      if (!/overflow/i.test(error?.message || "")) throw error;
      lastError = error;
    }
  }
  // Opt-in: when even the smallest size cannot fit on one slip, continue the item table on extra A6 pages
  // (every page is exactly A6; totals, QR and the computer-generated note stay together on the last page).
  if (allowContinuation && /overflow/i.test(lastError?.message || "")) {
    const doc = draw(data, 6.5, true);
    const s = doc.internal.pageSize;
    if (Math.abs(s.getWidth() - 105) > 0.02 || Math.abs(s.getHeight() - 148) > 0.02) throw new Error("PDF page size is not A6 portrait.");
    return doc;
  }
  throw lastError;
}
