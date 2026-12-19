import { jsPDF } from "jspdf";
import { formatLocalCurrency, isLocalCurrency, parseCurrencyMinor } from "./local-currency.mjs";
import { DEFAULT_INVOICE_CREDIT_DESTINATION } from "./quick-invoice-branding.mjs";
import { validateDraftMemoEnglish } from "./invoice-english-text.mjs";
import { A6_PAGE, layoutDraftMemoContinuationHeader, layoutDraftMemoMetadata, planDraftMemoLayout } from "./draft-memo-layout.mjs";

const clean = value => String(value ?? "").trim();

export function createDraftMemoPdf(input) {
  validateDraftMemoEnglish(input);
  const currency = input.currency || "BDT";
  if (!isLocalCurrency(currency)) throw new Error("UNSUPPORTED_CURRENCY");
  let data = input;
  const oldMinor = value => {
    if (value == null || value === "") return null;
    const tagged = String(value).match(/^([A-Z]{3})\s+(.+)$/);
    if (tagged && tagged[1] !== currency) throw new Error("PDF_CURRENCY_MISMATCH");
    return parseCurrencyMinor(tagged ? tagged[2] : String(value), currency);
  };
  if (!data.totals?.subtotalMinor) {
    const old = data.totals || {};
    data = { ...data,
      lines: (data.lines || []).map(line => ({ ...line, unitPriceMinor: oldMinor(line.unitPrice) ?? 0, lineTotalMinor: oldMinor(line.lineTotal) ?? 0 })),
      shopQrDataUrl: data.shopQrDataUrl || data.qrDataUrl || "",
      totals: { subtotalMinor: oldMinor(old.subtotal) ?? 0, discountMinor: oldMinor(old.discount) ?? 0, serviceChargeMinor: 0, vatMinor: oldMinor(old.tax) ?? 0, vatRate: "", vatInclusive: false, grandTotalMinor: oldMinor(old.grandTotal) ?? 0, paidMinor: oldMinor(old.paid), dueMinor: oldMinor(old.due) },
    };
  }
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a6", compress: true });
  const M = A6_PAGE.left, R = A6_PAGE.right, W = A6_PAGE.width, C = R - M;
  const green = [7, 94, 80], ink = [45, 55, 52], muted = [95, 105, 101];
  const wrapAt = (value, width, size = 6.1, font = "normal") => {
    doc.setFont("helvetica", font); doc.setFontSize(size);
    return doc.splitTextToSize(clean(value), width);
  };
  const lineHeight = (size, factor = 1.3) => size * factor * 25.4 / 72;
  const measure = {
    header(shop, compact) {
      const size = compact ? 9.2 : 10.5, detailSize = compact ? 5.8 : 6.4;
      const rows = [];
      const name = wrapAt(shop.name || "Shop", C, size, "bold"); rows.push({ label: "name", lines: name, size, h: name.length * lineHeight(size, 1.13) + 0.4 });
      for (const [label, value] of [["address", shop.address], ["phone", shop.phone && `Mobile: ${shop.phone}`], ["bin", shop.bin && `BIN: ${shop.bin}`]]) if (value) {
        const lines = wrapAt(value, C, detailSize);
        rows.push({ label, lines, size: detailSize, h: lines.length * lineHeight(detailSize, 1.28) + 0.25 });
      }
      const logoH = data.logoDataUrl ? (compact ? 7 : 8.5) : 0;
      const height = logoH + 0.8 + rows.reduce((n, r) => n + r.h, 0) + 1.5;
      return { height, lines: rows, logoH, font: detailSize, content: shop.name || "Shop" };
    },
    metadata(startY, payload) {
      const layout = layoutDraftMemoMetadata({ startY, draftReference: clean(payload.draftReference || "DRAFT"), date: payload.dateText, time: payload.timeText, customer: payload.customer || {}, optional: payload.optional || {}, wrap: (value, width) => wrapAt(value, width) });
      const elements = layout.items.filter(item => item.kind === "pair" || item.kind === "full").map(item => ({ kind: `metadata-${item.kind}`, x: M, y: item.y, width: C, height: item.lineCount * lineHeight(6.1, 1.3) + 0.45, data: item }));
      const title = layout.items.find(x => x.kind === "title"), reference = layout.items.find(x => x.kind === "reference");
      elements.push({ kind: "metadata-reference", x: M, y: title.y - 2.2, width: C, height: reference.y - title.y + 2.8, data: { kind: "metadata-reference", items: layout.items, separatorY: layout.separatorY } });
      return { elements, endY: layout.tableStartY };
    },
    continuation(startY, payload) {
      const h = layoutDraftMemoContinuationHeader({ startY, draftReference: clean(payload.draftReference || "DRAFT"), date: payload.dateText, time: payload.timeText });
      return { elements: [{ kind: "continuation-meta", x: M, y: h.titleY - 2, width: C, height: h.tableStartY - h.titleY + 1, data: h }], endY: h.tableStartY };
    },
    row(line) {
      const nameLines = wrapAt([clean(line.name), clean(line.description)].filter(Boolean).join(" — "), 38, 6.15);
      const qty = wrapAt(`${clean(line.quantity)} ${clean(line.unit)}`.trim(), 12, 6.15);
      const rate = wrapAt(formatLocalCurrency(line.unitPriceMinor || 0, currency), 18, 6.15);
      const amount = wrapAt(formatLocalCurrency(line.lineTotalMinor || 0, currency), 19, 6.15);
      const n = Math.max(nameLines.length, qty.length, rate.length, amount.length, 1);
      return { nameLines, qty, rate, amount, height: n * lineHeight(6.15, 1.28) + 1, lineHeight: lineHeight(6.15, 1.28) };
    },
    totals(payload) {
      const t = payload.totals, optional = payload.optional || {}, rows = [
        { label: "Subtotal", amount: t.subtotalMinor },
        ...(optional.discount !== undefined && optional.discount !== "" ? [{ label: "Discount", amount: -t.discountMinor }] : []),
        ...(optional.serviceCharge !== undefined && optional.serviceCharge !== "" ? [{ label: "Service charge", amount: t.serviceChargeMinor }] : []),
        ...(optional.vatRate ? [{ label: `VAT ${t.vatInclusive ? "included" : "exclusive"} ${optional.vatRate}%`, amount: t.vatMinor }] : []),
        { label: "Net Total", amount: t.grandTotalMinor, bold: true },
        ...(clean(optional.paymentMethod) ? [{ label: `Payment method: ${clean(optional.paymentMethod)}`, amount: null }] : []),
        ...(optional.paid !== undefined && optional.paid !== "" ? [{ label: "Paid", amount: t.paidMinor }] : []),
        ...(t.dueMinor !== null && t.dueMinor !== undefined ? [{ label: "Balance Due", amount: t.dueMinor, bold: true }] : []),
        ...(clean(optional.businessNote) ? [{ label: `Note: ${clean(optional.businessNote)}`, amount: null }] : []),
      ];
      const rowHeights = rows.map(row => Math.max(wrapAt(row.label, 61, row.bold ? 7 : 6.5, row.bold ? "bold" : "normal").length, row.amount === null ? 1 : wrapAt(formatLocalCurrency(row.amount, currency), 29, row.bold ? 7 : 6.5, row.bold ? "bold" : "normal").length) * lineHeight(row.bold ? 7 : 6.5, 1) + (row.bold ? 1.1 : 0.2));
      return { rows, rowHeights, height: rowHeights.reduce((a, b) => a + b, 0) + 1.2 };
    },
    closing(payload) {
      const message = clean(payload.shop?.footerMessage || payload.shop?.footer_message) || "Thank you for your business!";
      const lines = wrapAt(message, C, 6.3, "bold");
      const note = clean(payload.optional?.businessNote);
      return { lines, height: lines.length * lineHeight(6.3, 1.3) + (note ? 0 : 0) + 1.2 };
    },
  };
  const now = data.createdAt ? new Date(data.createdAt) : new Date();
  data = { ...data,
    dateText: new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", day: "2-digit", month: "2-digit", year: "numeric" }).format(now),
    timeText: new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now),
  };
  const plan = planDraftMemoLayout(data, measure);
  const txt = (value, x, y, options) => doc.text(clean(value), x, y, options);
  const rule = (y, strong = false) => { doc.setDrawColor(...green); doc.setLineWidth(strong ? 0.45 : 0.18); doc.line(M, y, R, y); };
  function drawHeader(element, continuation) {
    const info = element.lines || [];
    let y = element.y + 0.3;
    if (data.logoDataUrl && !continuation) {
      try { const p = doc.getImageProperties(data.logoDataUrl); const fmt = data.logoDataUrl.slice(5, data.logoDataUrl.indexOf(";")).split("/")[1].toUpperCase(); const boxH = continuation ? 7 : 8.5;
        const k = Math.min(20 / p.width, boxH / p.height); const w = p.width * k, h = p.height * k; doc.addImage(data.logoDataUrl, fmt, (W - w) / 2, y, w, h); y += h + 0.7;
      } catch { /* malformed optional shop logo does not suppress invoice details */ }
    }
    for (const row of info) {
      doc.setFont("helvetica", row.label === "name" ? "bold" : "normal"); doc.setFontSize(row.size); doc.setTextColor(...(row.label === "name" ? green : ink));
      doc.text(row.lines, W / 2, y + row.size * 25.4 / 72, { align: "center", lineHeightFactor: row.label === "name" ? 1.13 : 1.28 });
      y += row.h;
    }
    if (continuation) {
      doc.setFont("helvetica", "normal"); doc.setFontSize(6); doc.setTextColor(...muted);
      txt(`Reference: ${clean(data.draftReference || "DRAFT")}`, M, element.y + 8.2);
      txt(`Date: ${data.dateText}  Time: ${data.timeText}`, R, element.y + 8.2, { align: "right" });
    }
    rule(element.y + element.height - 0.5, true);
  }
  function drawMeta(element) {
    const { data: m } = element; doc.setFont("helvetica", "normal"); doc.setFontSize(6.1); doc.setTextColor(...ink);
    if (element.kind === "metadata-pair") {
      if (m.left.length) doc.text(m.left, M, m.y + 2.2, { lineHeightFactor: 1.3 });
      if (m.right.length) doc.text(m.right, 58, m.y + 2.2, { lineHeightFactor: 1.3 });
    } else if (element.kind === "metadata-full") doc.text(m.lines, M, m.y + 2.2, { lineHeightFactor: 1.3 });
    else if (element.kind === "metadata-reference") {
      doc.setFont("helvetica", "bold"); doc.setFontSize(9.3); doc.setTextColor(...green); txt("INVOICE", M, element.y + 2.4);
      doc.setFont("helvetica", "normal"); doc.setFontSize(6.1); doc.setTextColor(...ink);
      const title = m.items.find(x => x.kind === "title"), ref = m.items.find(x => x.kind === "reference"), date = m.items.find(x => x.kind === "date");
      txt(ref.text, M, ref.y); txt(date.text, R, date.y, { align: "right" });
      const sep = m.separatorY; rule(sep);
    }
  }
  for (const page of plan.pages) {
    if (page.index > 0 && doc.getNumberOfPages() < page.index + 1) doc.addPage("a6", "portrait");
    doc.setPage(page.index + 1);
    for (const element of page.elements) {
      if (element.kind === "shop-header" || element.kind === "continuation-header") { drawHeader(element, element.kind === "continuation-header"); continue; }
      if (element.kind.startsWith("metadata-")) { drawMeta(element); continue; }
      if (element.kind === "table-heading") {
        doc.setFont("helvetica", "bold"); doc.setFontSize(6); doc.setTextColor(...ink); const y = element.y + 2.2;
        txt("Item", 6, y); txt("Qty", 58, y, { align: "right" }); txt("Rate", 78, y, { align: "right" }); txt("Amount", 99, y, { align: "right" }); rule(element.y + element.height - 0.6); continue;
      }
      if (element.kind === "product-row") {
        const r = element.row, y = element.y + 2.1; doc.setFont("helvetica", "normal"); doc.setFontSize(6.15); doc.setTextColor(...ink);
        if (r.nameLines.length) doc.text(r.nameLines, 6, y, { lineHeightFactor: 1.28 }); if (r.qty.length) doc.text(r.qty, 58, y, { align: "right", lineHeightFactor: 1.28 }); if (r.rate.length) doc.text(r.rate, 78, y, { align: "right", lineHeightFactor: 1.28 }); if (r.amount.length) doc.text(r.amount, 99, y, { align: "right", lineHeightFactor: 1.28 });
        doc.setDrawColor(215, 225, 221); doc.setLineWidth(0.12); doc.line(6, element.y + element.height - 0.2, 99, element.y + element.height - 0.2); continue;
      }
      if (element.kind === "totals") {
        let y = element.y + 1.8;
        for (let i = 0; i < element.rows.length; i++) {
          const row = element.rows[i], size = row.bold ? 7 : 6.5;
          if (row.label === "Net Total") { rule(y + 0.3, true); y += 0.8; }
          doc.setFont("helvetica", row.bold ? "bold" : "normal"); doc.setFontSize(size); doc.setTextColor(...(row.bold ? green : ink));
          const labels = doc.splitTextToSize(row.label, 61); doc.text(labels, 6, y + size * 25.4 / 72, { lineHeightFactor: 1 });
          if (row.amount !== null) { const a = doc.splitTextToSize(formatLocalCurrency(row.amount, currency), 29); doc.text(a, 99, y + size * 25.4 / 72, { align: "right", lineHeightFactor: 1 }); }
          y += measure.totals(data).rowHeights[i];
        }
        continue;
      }
      if (element.kind === "closing") {
        doc.setFont("helvetica", "bold"); doc.setFontSize(6.3); doc.setTextColor(...green); doc.text(element.lines, W / 2, element.y + 2.4, { align: "center", lineHeightFactor: 1.3 }); continue;
      }
    }
  }
  const pageCount = plan.pages.length;
  for (let index = 0; index < pageCount; index++) {
    doc.setPage(index + 1);
    doc.setFont("helvetica", "normal"); doc.setFontSize(5.5); doc.setTextColor(...muted);
    txt(`Page ${index + 1} of ${pageCount}`, R, 136.5, { align: "right" });
    doc.setFont("helvetica", "bold"); doc.setTextColor(...muted); txt("DRAFT ONLY - NOT AN ISSUED INVOICE", M, 136.5);
    if (index + 1 !== pageCount) continue;
    rule(108);
    const hasLocation = Boolean(data.shopQrDataUrl), hasCreditQr = Boolean(data.creditQrDataUrl), qr = 19, qrY = 112.5;
    const locationX = hasLocation && hasCreditQr ? 23 : 43, creditX = hasLocation ? 62.5 : 43;
    if (hasLocation) {
      doc.addImage(data.shopQrDataUrl, "PNG", locationX, qrY, qr, qr);
      doc.setFont("helvetica", "bold"); doc.setFontSize(5.1); doc.setTextColor(...ink); txt("Shop location", locationX + qr / 2, 134, { align: "center" });
      if (data.shop?.mapUrl) doc.link(locationX, qrY, qr, qr, { url: data.shop.mapUrl });
    }
    if (hasCreditQr) {
      doc.addImage(data.creditQrDataUrl, "PNG", creditX, qrY, qr, qr);
      doc.link(creditX, qrY, qr, qr, { url: data.creditDestination || DEFAULT_INVOICE_CREDIT_DESTINATION });
      doc.setFont("helvetica", "bold"); doc.setFontSize(5.1); doc.setTextColor(...ink); txt("DokanTools", creditX + qr / 2, 134, { align: "center" });
    }
      doc.setFont("helvetica", "bold"); doc.setFontSize(5.2); doc.setTextColor(...green); txt("Created with DokanTools", W / 2, 111.3, { align: "center" });
  }
  if (Math.abs(doc.internal.pageSize.getWidth() - 105) > 0.02 || Math.abs(doc.internal.pageSize.getHeight() - 148) > 0.02) throw new Error("PDF pages must use readable A6 portrait dimensions.");
  doc.quickInvoiceLayout = plan;
  return doc;
}
