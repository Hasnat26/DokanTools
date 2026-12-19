import { jsPDF } from "jspdf";
import { formatLocalCurrency, isLocalCurrency, parseCurrencyMinor } from "./local-currency.mjs";
import { DEFAULT_INVOICE_CREDIT_DESTINATION } from "./quick-invoice-branding.mjs";
import { validateDraftMemoEnglish } from "./invoice-english-text.mjs";

const clean = value => String(value ?? "").trim();

export function createDraftMemoPdf(data) {
  validateDraftMemoEnglish(data);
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
  const W = 105, M = 6, R = W - M, C = W - 2 * M;
  const BODY_BOTTOM = 110.5, FOOTER_RULE_Y = 115, QR_Y = 117, QR_SIZE = 13;
  const LINE_H = 2.45, MAX_ROW_LINES_PER_PAGE = Math.floor((BODY_BOTTOM - 40 - 1.4) / LINE_H);
  const green = [7, 94, 80], ink = [45, 55, 52], muted = [95, 105, 101];
  const text = (value, x, y, options) => doc.text(clean(value), x, y, options);
  const wrap = (value, width) => doc.splitTextToSize(clean(value), width);
  const rule = (y, strong = false) => { doc.setDrawColor(...green); doc.setLineWidth(strong ? 0.45 : 0.18); doc.line(M, y, R, y); };
  const money = minor => formatLocalCurrency(minor, currency);
  const now = data.createdAt ? new Date(data.createdAt) : new Date();
  const dateTime = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", day: "2-digit", month: "2-digit", year: "numeric" }).format(now);
  const time = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now);
  const draftRef = clean(data.draftReference || "DRAFT");
  const optional = data.optional || {};
  let y = 0;

  function drawShopIdentity(compact = false) {
    let top = compact ? 2.5 : 5;
    if (data.logoDataUrl) {
      try {
        const format = data.logoDataUrl.slice(5, data.logoDataUrl.indexOf(";")).split("/")[1].toUpperCase();
        const props = doc.getImageProperties(data.logoDataUrl);
        const ratio = Math.min(20 / props.width, (compact ? 8 : 10.5) / props.height);
        const imageW = props.width * ratio, imageH = props.height * ratio;
        doc.addImage(data.logoDataUrl, format, (W - imageW) / 2, top, imageW, imageH);
        top += imageH + 0.7;
      } catch { /* keep the shop name and mandatory DokanTools credit if an uploaded logo is malformed */ }
    }
    doc.setFont("helvetica", "bold"); doc.setFontSize(compact ? 9.2 : 10.5); doc.setTextColor(...green);
    const shopName = wrap(data.shop?.name || "Shop", C);
    doc.text(shopName, W / 2, top + 3.2, { align: "center", lineHeightFactor: 1.12 });
    top += shopName.length * (compact ? 3.1 : 3.9) + 0.3;
    doc.setFont("helvetica", "normal"); doc.setFontSize(compact ? 5.8 : 6.4); doc.setTextColor(...ink);
    for (const detail of [data.shop?.address, data.shop?.phone ? `Mobile: ${data.shop.phone}` : "", data.shop?.bin ? `BIN: ${data.shop.bin}` : ""].filter(Boolean)) {
      const rows = wrap(detail, C);
      doc.text(rows, W / 2, top + 2.5, { align: "center", lineHeightFactor: 1.28 });
      top += rows.length * (compact ? 2.6 : 3.1);
    }
    top += 1; rule(top, true);
    return top + (compact ? 1.6 : 2.8);
  }

  function drawMetaRows() {
    const title = "INVOICE";
    doc.setFont("helvetica", "bold"); doc.setFontSize(9.3); doc.setTextColor(...green);
    text(title, M, y + 2.8);
    doc.setFont("helvetica", "normal"); doc.setFontSize(6); doc.setTextColor(...ink);
    text(`Reference: ${draftRef}`, M, y + 6.7);
    text(`Date: ${dateTime}`, 57, y + 6.7, { align: "right" });
    y += 5.8;

    const pairs = [
      ["Customer", data.customer?.name, "Mobile", data.customer?.phone],
      ["Order / service", optional.orderType, "Counter / POS", optional.counterReference],
      ["Time", time, "Reference", optional.referenceNumber],
    ];
    doc.setFont("helvetica", "normal"); doc.setFontSize(6.1); doc.setTextColor(...ink);
    for (const [leftLabel, leftValue, rightLabel, rightValue] of pairs) {
      if (!leftValue && !rightValue) continue;
      const leftRows = leftValue ? wrap(`${leftLabel}: ${leftValue}`, 38) : [];
      const rightRows = rightValue ? wrap(`${rightLabel}: ${rightValue}`, 38) : [];
      const rows = Math.max(leftRows.length, rightRows.length);
      if (leftRows.length) doc.text(leftRows, M, y + 2.2, { lineHeightFactor: 1.15 });
      if (rightRows.length) doc.text(rightRows, 58, y + 2.2, { lineHeightFactor: 1.15 });
      y += rows * 2.3;
    }
    y += 1; rule(y); y += 3;
  }

  function drawContinuationHeading() {
    y = drawShopIdentity(true);
    doc.setFont("helvetica", "bold"); doc.setFontSize(9.1); doc.setTextColor(...green);
    text("INVOICE - CONTINUED", M, y + 2.8);
    doc.setFont("helvetica", "normal"); doc.setFontSize(6); doc.setTextColor(...ink);
    text(`Reference: ${draftRef}`, M, y + 6.7);
    text(`Date: ${dateTime}  Time: ${time}`, R, y + 6.7, { align: "right" });
    y += 5.8;
    rule(y); y += 3;
  }

  function drawTableHeader() {
    doc.setFont("helvetica", "bold"); doc.setFontSize(6); doc.setTextColor(...ink);
    text("Item", M, y + 2.2);
    text("Qty", 58, y + 2.2, { align: "right" });
    text("Rate", 78, y + 2.2, { align: "right" });
    text("Amount", R, y + 2.2, { align: "right" });
    y += 2.4; rule(y); y += 1;
    doc.setFont("helvetica", "normal"); doc.setFontSize(6.15); doc.setTextColor(...ink);
  }

  function nextPage(withItemsTable = true) {
    doc.addPage("a6", "portrait");
    drawContinuationHeading();
    if (withItemsTable) drawTableHeader();
  }

  y = drawShopIdentity();
  drawMetaRows();
  drawTableHeader();

  const lines = data.lines || [];
  const totalRows = [
    { label: "Subtotal", amount: data.totals.subtotalMinor },
    ...(optional.discount !== undefined && optional.discount !== "" ? [{ label: "Discount", amount: -data.totals.discountMinor }] : []),
    ...(optional.serviceCharge !== undefined && optional.serviceCharge !== "" ? [{ label: "Service charge", amount: data.totals.serviceChargeMinor }] : []),
    ...(optional.vatRate ? [{ label: `VAT${data.totals.vatInclusive ? " included" : " exclusive"} ${optional.vatRate}%`, amount: data.totals.vatMinor }] : []),
    { label: "Net Total", amount: data.totals.grandTotalMinor, bold: true, strong: true },
  ];
  const paymentMethod = clean(optional.paymentMethod);
  if (paymentMethod) totalRows.push({ label: `Payment method: ${paymentMethod}`, amount: null });
  if (optional.paid !== undefined && optional.paid !== "") totalRows.push({ label: "Paid", amount: data.totals.paidMinor });
  if (data.totals.dueMinor !== null && data.totals.dueMinor !== undefined) totalRows.push({ label: "Balance Due", amount: data.totals.dueMinor, bold: true });
  const businessNote = clean(optional.businessNote);
  if (businessNote) totalRows.push({ label: `Note: ${businessNote}`, amount: null });
  function measureTotalRow(row) {
    const amountText = row.amount === null ? "" : money(row.amount);
    return Math.max(wrap(row.label, 58).length, amountText ? wrap(amountText, 28).length : 1) * LINE_H + (row.strong ? 2.4 : 1.1);
  }
  const thankYou = clean(data.shop?.footerMessage || data.shop?.footer_message) || "Thank you for your business!";
  const thankYouLines = wrap(thankYou, C);
  const totalBlockHeight = totalRows.reduce((sum, row) => sum + measureTotalRow(row), 0) + thankYouLines.length * LINE_H + 7;
  const continuationContentTop = 41;
  const reserveTotalsOnFirstPage = totalBlockHeight < 47;
  for (const line of lines) {
    const itemLines = wrap([clean(line.name), clean(line.description)].filter(Boolean).join(" — "), 34);
    const cells = [
      wrap(`${clean(line.quantity)} ${clean(line.unit)}`.trim(), 16),
      wrap(money(line.unitPriceMinor), 17),
      wrap(money(line.lineTotalMinor), 19),
    ];
    const fullRows = Math.max(itemLines.length, ...cells.map(cell => cell.length));
    const rowHeight = fullRows * LINE_H + 1.4;
    const availableLines = Math.floor((BODY_BOTTOM - y - 1.4) / LINE_H);
    if (fullRows > availableLines && fullRows <= MAX_ROW_LINES_PER_PAGE) nextPage();

    let offset = 0, firstSegment = true;
    while (offset < fullRows) {
      let available = Math.floor((BODY_BOTTOM - y - 1.4) / LINE_H);
      if (available < 1) { nextPage(); available = Math.floor((BODY_BOTTOM - y - 1.4) / LINE_H); }
      const count = Math.min(available, fullRows - offset);
      const textSegment = itemLines.slice(offset, offset + count);
      if (offset + count > itemLines.length) textSegment.push(...Array(Math.min(count - textSegment.length, offset + count - itemLines.length)).fill(""));
      doc.text(textSegment.length ? textSegment : [""], M, y + 2.5, { lineHeightFactor: 1.42 });
      if (firstSegment) {
        for (let index = 0; index < cells.length; index++) {
          const segment = cells[index].slice(offset, offset + count);
          if (segment.length) doc.text(segment, [58, 78, R][index], y + 2.5, { align: "right", lineHeightFactor: 1.42 });
        }
      }
      y += count * LINE_H + (offset + count >= fullRows ? 1.4 : 0);
      offset += count;
      firstSegment = false;
      if (offset < fullRows) nextPage();
    }
    if (offset >= fullRows) { doc.setDrawColor(215, 225, 221); doc.setLineWidth(0.12); doc.line(M, y - 0.5, R, y - 0.5); y += 0.6; }
  }

  function appendTotalsPage() {
    nextPage(false);
    doc.setFont("helvetica", "bold"); doc.setFontSize(7); doc.setTextColor(...green);
    text("TOTALS", M, y + 2.5); y += 4;
  }

  if (y + totalBlockHeight > BODY_BOTTOM && reserveTotalsOnFirstPage && doc.getNumberOfPages() === 1) {
    // A normal short receipt keeps all content together. The item loop has already
    // avoided spilling lines when this totals block fits on the first page.
  } else if (y + totalBlockHeight > BODY_BOTTOM) appendTotalsPage();
  y += 1.4; rule(y); y += 2.6;
  for (const row of totalRows) {
    const amountText = row.amount === null ? "" : money(row.amount);
    const labelLines = wrap(row.label, 58), amountLines = amountText ? wrap(amountText, 28) : [];
    const rowLines = Math.max(labelLines.length, amountLines.length);
    if (row.strong) { y += 1; rule(y, true); y += 2.3; }
    doc.setFont("helvetica", row.bold ? "bold" : "normal");
    doc.setFontSize(row.strong ? 7 : 6.5); doc.setTextColor(...(row.strong ? green : ink));
    doc.text(labelLines, M, y + 2.5, { lineHeightFactor: 1.32 });
    if (amountLines.length) doc.text(amountLines, R, y + 2.5, { align: "right", lineHeightFactor: 1.32 });
    y += rowLines * LINE_H + 0.9;
  }
  y += 2.5;
  doc.setFont("helvetica", "bold"); doc.setFontSize(6.3); doc.setTextColor(...green);
  doc.text(thankYouLines, W / 2, y + 2.5, { align: "center", lineHeightFactor: 1.3 });

  function drawFooter(pageNumber, pageCount) {
    doc.setPage(pageNumber);
    doc.setFont("helvetica", "normal"); doc.setFontSize(5.8); doc.setTextColor(...muted);
    text(`Page ${pageNumber} of ${pageCount}`, R, 114, { align: "right" });
    rule(FOOTER_RULE_Y);
    const hasLocation = Boolean(data.shopQrDataUrl);
    const qrSize = QR_SIZE;
    const shopX = W / 2 - qrSize - 4.2;
    const creditX = hasLocation ? W / 2 + 4.2 : (W - qrSize) / 2;
    if (hasLocation) {
      doc.addImage(data.shopQrDataUrl, "PNG", shopX, QR_Y, qrSize, qrSize);
      doc.setFont("helvetica", "bold"); doc.setFontSize(5.1); doc.setTextColor(...ink);
      text("Shop location", shopX + qrSize / 2, QR_Y + qrSize + 2, { align: "center" });
      if (data.shop?.mapUrl) doc.link(shopX, QR_Y, qrSize, qrSize, { url: data.shop.mapUrl });
    }
    if (data.creditQrDataUrl) {
      doc.addImage(data.creditQrDataUrl, "PNG", creditX, QR_Y, qrSize, qrSize);
      doc.link(creditX, QR_Y, qrSize, qrSize, { url: data.creditDestination || DEFAULT_INVOICE_CREDIT_DESTINATION });
    }
    if (data.creditLogoDataUrl) doc.addImage(data.creditLogoDataUrl, "PNG", (W - 30) / 2, 135.5, 30, 7.7);
    doc.setFont("helvetica", "bold"); doc.setFontSize(6.2); doc.setTextColor(...green);
    text("Created with DokanTools", W / 2, 145.5, { align: "center" });
    doc.setFont("helvetica", "normal"); doc.setFontSize(5.1); doc.setTextColor(...muted);
    text("DRAFT ONLY - NOT AN ISSUED INVOICE", W / 2, 112.5, { align: "center" });
  }

  const pageCount = doc.getNumberOfPages();
  for (let pageNumber = 1; pageNumber <= pageCount; pageNumber++) drawFooter(pageNumber, pageCount);
  if (Math.abs(doc.internal.pageSize.getWidth() - 105) > 0.02 || Math.abs(doc.internal.pageSize.getHeight() - 148) > 0.02) throw new Error("PDF pages must use readable A6 portrait dimensions.");
  return doc;
}
