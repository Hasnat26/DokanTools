import { jsPDF } from "jspdf";
import { formatLocalCurrency, isLocalCurrency, parseCurrencyMinor } from "./local-currency.mjs";
import { DEFAULT_INVOICE_CREDIT_DESTINATION } from "./quick-invoice-branding.mjs";

const clean = value => String(value ?? "").trim();

export function createDraftMemoPdf(data) {
  const currency = data.currency || "BDT";
  if (!isLocalCurrency(currency)) throw new Error("UNSUPPORTED_CURRENCY");
  const oldMinor = value => {
    if (value == null || value === "") return null;
    const tagged = String(value).match(/^([A-Z]{3})\s+(.+)$/);
    if (tagged && tagged[1] !== currency) throw new Error("PDF_CURRENCY_MISMATCH");
    return parseCurrencyMinor(tagged ? tagged[2] : String(value), currency);
  };
  if (!data.totals?.subtotalMinor) {
    const oldTotals = data.totals || {};
    data = { ...data,
      lines: (data.lines || []).map(line => ({ ...line, unitPriceMinor: oldMinor(line.unitPrice) ?? 0, lineTotalMinor: oldMinor(line.lineTotal) ?? 0 })),
      shopQrDataUrl: data.shopQrDataUrl || data.qrDataUrl || "",
      totals: { subtotalMinor: oldMinor(oldTotals.subtotal) ?? 0, discountMinor: oldMinor(oldTotals.discount) ?? 0, serviceChargeMinor: 0, vatMinor: oldMinor(oldTotals.tax) ?? 0, vatRate: "", vatInclusive: false, grandTotalMinor: oldMinor(oldTotals.grandTotal) ?? 0, paidMinor: oldMinor(oldTotals.paid), dueMinor: oldMinor(oldTotals.due) },
    };
  }
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a6", compress: true });
  const W = 105, H = 148, M = 7, R = W - M, C = W - 2 * M;
  let y = 5;
  const green = [7, 94, 80];
  const text = (value, x, yy, options) => doc.text(clean(value), x, yy, options);
  const rule = (yy, strong = false) => { doc.setDrawColor(...green); doc.setLineWidth(strong ? 0.45 : 0.18); doc.line(M, yy, R, yy); };
  const wrap = (value, width) => doc.splitTextToSize(clean(value), width);
  const money = minor => formatLocalCurrency(minor, currency);

  // Supplied logo is the default. A custom shop logo replaces only this mark;
  // the independent mandatory DokanTools credit remains in the footer.
  if (data.logoDataUrl) {
    try {
      const format = data.logoDataUrl.slice(5, data.logoDataUrl.indexOf(";")).split("/")[1].toUpperCase();
      const props = doc.getImageProperties(data.logoDataUrl);
      const ratio = Math.min(24 / props.width, 13 / props.height);
      doc.addImage(data.logoDataUrl, format, (W - props.width * ratio) / 2, y, props.width * ratio, props.height * ratio);
      y += props.height * ratio + 1;
    } catch { /* retain the printable name and mandatory DokanTools credit */ }
  }
  doc.setTextColor(...green); doc.setFont("helvetica", "bold"); doc.setFontSize(12);
  const shopName = wrap(data.shop?.name || "Shop", C);
  doc.text(shopName, W / 2, y + 3, { align: "center" }); y += shopName.length * 4.4 + 0.8;
  doc.setTextColor(45, 55, 52); doc.setFont("helvetica", "normal"); doc.setFontSize(7.2);
  for (const detail of [data.shop?.address, data.shop?.phone ? `Mobile: ${data.shop.phone}` : "", data.shop?.bin ? `BIN: ${data.shop.bin}` : ""].filter(Boolean)) {
    const rows = wrap(detail, C); doc.text(rows, W / 2, y, { align: "center" }); y += rows.length * 3.1;
  }
  y += 1; rule(y, true); y += 4;
  doc.setFont("helvetica", "bold"); doc.setTextColor(...green); doc.setFontSize(10); text("QUICK INVOICE", M, y); y += 3.5;
  doc.setFont("helvetica", "normal"); doc.setTextColor(45, 55, 52); doc.setFontSize(6.6);
  const now = data.createdAt ? new Date(data.createdAt) : new Date();
  const dateTime = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now);
  text(`Draft ref: ${clean(data.draftReference || "DRAFT")}`, M, y);
  text(dateTime, R, y, { align: "right" }); y += 3.2;
  for (const [label, value] of [["Customer", data.customer?.name], ["Mobile", data.customer?.phone], ["Order type", data.optional?.orderType], ["Counter / POS", data.optional?.counterReference]]) {
    if (!value) continue;
    const left = `${label}: ${clean(value)}`, rows = wrap(left, C);
    doc.text(rows, M, y); y += rows.length * 3;
  }
  y += 1; rule(y); y += 3;
  doc.setFont("helvetica", "bold"); doc.setFontSize(6.1);
  doc.text("Item", M, y); doc.text("Qty", 60, y, { align: "right" }); doc.text("Rate", 79, y, { align: "right" }); doc.text("Amount", R, y, { align: "right" }); y += 1.5; rule(y); y += 3;
  doc.setFont("helvetica", "normal"); doc.setFontSize(6.3);
  for (const line of data.lines || []) {
    const item = wrap(line.name, 39), qty = `${clean(line.quantity)} ${clean(line.unit)}`.trim();
    const qtyLines = wrap(qty, 12); const rowH = Math.max(item.length, qtyLines.length) * 2.7 + 1.7;
    if (y + rowH > 116) throw new Error("A6 PDF content overflow. Reduce bill lines or optional details.");
    doc.text(item, M, y); doc.text(qtyLines, 60, y, { align: "right" }); doc.text(money(line.unitPriceMinor), 79, y, { align: "right" }); doc.text(money(line.lineTotalMinor), R, y, { align: "right" });
    y += rowH; doc.setDrawColor(215, 225, 221); doc.setLineWidth(0.12); doc.line(M, y - 0.7, R, y - 0.7);
  }
  y += 1.3; rule(y); y += 3.4;
  doc.setFont("helvetica", "normal"); doc.setFontSize(7);
  const totals = data.totals;
  const totalRow = (label, amount, bold = false, color = [45, 55, 52]) => {
    if (amount === null || amount === undefined) return;
    if (y > 117) throw new Error("A6 PDF totals overflow. Reduce optional fields or bill lines.");
    doc.setFont("helvetica", bold ? "bold" : "normal"); doc.setTextColor(...color); text(label, M, y); text(money(amount), R, y, { align: "right" }); y += bold ? 4.1 : 3.4;
  };
  totalRow("Subtotal", totals.subtotalMinor);
  if (data.optional?.discount) totalRow("Discount", -totals.discountMinor);
  if (data.optional?.serviceCharge) totalRow("Service charge", totals.serviceChargeMinor);
  if (data.optional?.vatRate) totalRow(`VAT${totals.vatInclusive ? " included" : " exclusive"} ${totals.vatRate}%`, totals.vatMinor);
  y += 1.2; rule(y, true); y += 3.2; totalRow("GRAND TOTAL", totals.grandTotalMinor, true, green);
  if (data.optional?.paymentMethod) { doc.setFont("helvetica", "normal"); doc.setTextColor(45,55,52); text(`Paid by: ${data.optional.paymentMethod}`, M, y); y += 3.3; }
  if (data.optional?.paid) totalRow("Paid", totals.paidMinor);
  totalRow("Balance due", totals.dueMinor, true);

  // The supplied promotional QR is always kept separate from the optional shop QR.
  const creditQr = data.creditQrDataUrl;
  const shopQr = data.shopQrDataUrl;
  const qrSize = shopQr ? 13 : 16;
  const leftX = shopQr ? W / 2 - qrSize - 5 : W / 2 - qrSize - 2;
  const rightX = shopQr ? W / 2 + 5 : W / 2 + 2;
  const qrY = 117;
  if (y > qrY - 2) throw new Error("A6 PDF QR/footer overflow. Reduce bill lines or optional fields.");
  if (shopQr) {
    doc.addImage(shopQr, "PNG", leftX, qrY, qrSize, qrSize);
    doc.setFontSize(5.4); doc.setTextColor(45,55,52); doc.text("Shop location", leftX + qrSize / 2, qrY + qrSize + 2, { align: "center" });
  }
  if (creditQr) doc.addImage(creditQr, "PNG", rightX, qrY, qrSize, qrSize);
  // Supplied brand credit artwork is PNG-rendered from its provided SVG asset.
  if (data.creditLogoDataUrl) doc.addImage(data.creditLogoDataUrl, "PNG", (W - 30) / 2, 138.5, 30, 7.7);
  else { doc.setFont("helvetica", "bold"); doc.setFontSize(6.2); doc.setTextColor(...green); text("Created with DokanTools", W / 2, 144, { align: "center" }); }
  if (creditQr) doc.link(rightX, qrY, qrSize, qrSize, { url: data.creditDestination || DEFAULT_INVOICE_CREDIT_DESTINATION });
  if (shopQr && data.shop?.mapUrl) doc.link(leftX, qrY, qrSize, qrSize, { url: data.shop.mapUrl });
  doc.setFont("helvetica", "normal"); doc.setFontSize(5.1); doc.setTextColor(95, 105, 101);
  text("DRAFT ONLY - NOT AN ISSUED INVOICE", W / 2, 147.5, { align: "center" });
  if (doc.getNumberOfPages() !== 1 || Math.abs(doc.internal.pageSize.getWidth() - 105) > 0.02 || Math.abs(doc.internal.pageSize.getHeight() - 148) > 0.02) throw new Error("PDF must remain one readable A6 page.");
  return doc;
}
