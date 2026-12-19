export const A6_PAGE = Object.freeze({ width: 105, height: 148, left: 6, right: 99, top: 6, bodyBottom: 106.5, closingTop: 108, footerTop: 135, footerBottom: 142 });
export const DRAFT_MEMO_META_LINE_HEIGHT_MM = 2.82;
const intersects = (a, b) => a.x < b.x + b.width - 0.01 && a.x + a.width > b.x + 0.01 && a.y < b.y + b.height - 0.01 && a.y + a.height > b.y + 0.01;
const rect = (kind, x, y, width, height, extra = {}) => ({ kind, x, y, width, height, ...extra });

export function layoutDraftMemoMetadata({ startY, draftReference, date, time, customer = {}, optional = {}, wrap }) {
  const items = [];
  let y = startY;
  const lineHeight = DRAFT_MEMO_META_LINE_HEIGHT_MM;
  items.push({ kind: "title", text: "INVOICE", x: 6, y: y + 2.8 }); y += 4.1;
  items.push({ kind: "reference", text: `Reference: ${draftReference}`, x: 6, y: y + 2.1 });
  items.push({ kind: "date", text: `Date: ${date}  Time: ${time}`, x: 99, y: y + 2.1 }); y += 6.4;
  const pairs = [
    [customer.name && `Customer: ${customer.name}`, customer.phone && `Mobile: ${customer.phone}`],
    [
      [optional.orderType && `Order type: ${optional.orderType}`, optional.referenceNumber && `Reference: ${optional.referenceNumber}`].filter(Boolean).join("  "),
      optional.counterReference && `Counter: ${optional.counterReference}`,
    ],
  ];
  for (const [left, right] of pairs) {
    if (!left && !right) continue;
    const leftLines = left ? wrap(left, right ? 44 : 91) : [];
    const rightLines = right ? wrap(right, 39) : [];
    const lineCount = Math.max(leftLines.length, rightLines.length, 1);
    items.push({ kind: "pair", left: leftLines, right: rightLines, lineCount, y });
    y += lineCount * lineHeight + 0.5;
  }
  if (customer.address) {
    const lines = wrap(`Customer address: ${customer.address}`, 91);
    items.push({ kind: "full", lines, lineCount: lines.length, y });
    y += lines.length * lineHeight + 0.5;
  }
  const separatorY = y + 0.5;
  return { items, separatorY, tableStartY: separatorY + 2.1 };
}

export function layoutDraftMemoContinuationHeader({ startY, draftReference, date, time }) {
  const titleY = startY + 2.8, referenceY = titleY + 4.3;
  const dateTimeY = referenceY;
  const separatorY = referenceY + 3.1;
  return { titleY, reference: `Reference: ${draftReference}`, dateTime: `Date: ${date}  Time: ${time}`, referenceY, dateTimeY, separatorY, tableStartY: separatorY + 2.1 };
}

function assertPlan(plan) {
  for (const page of plan.pages) {
    for (const item of page.elements) {
      const bottom = item.region === "footer" ? A6_PAGE.footerBottom : item.region === "closing" ? A6_PAGE.footerTop : A6_PAGE.bodyBottom;
      const top = item.region === "footer" ? A6_PAGE.footerTop : item.region === "closing" ? A6_PAGE.closingTop : A6_PAGE.top;
      if (item.x < A6_PAGE.left - 0.01 || item.x + item.width > A6_PAGE.right + 0.01 || item.y < top - 0.01 || item.y + item.height > bottom + 0.01) throw new Error(`A6_LAYOUT_OUT_OF_BOUNDS:${item.kind}:x=${item.x.toFixed(2)},y=${item.y.toFixed(2)},w=${item.width.toFixed(2)},h=${item.height.toFixed(2)};allowed=${A6_PAGE.left},${top}..${A6_PAGE.right},${bottom}`);
      if (item.region === "body" && item.y + item.height > A6_PAGE.bodyBottom + 0.01) throw new Error(`A6_BODY_OVERFLOW:${item.kind}:${item.y.toFixed(1)}+${item.height.toFixed(1)}`);
    }
    for (let i = 0; i < page.elements.length; i++) for (let j = i + 1; j < page.elements.length; j++) {
      const a = page.elements[i], b = page.elements[j];
      if (a.region !== b.region) continue;
      if (a.group && a.group === b.group) continue;
      if (intersects(a, b) && a.kind !== "rule" && b.kind !== "rule") throw new Error(`A6_LAYOUT_OVERLAP:${a.kind}:${b.kind}`);
    }
  }
  return plan;
}

export function planDraftMemoLayout(data, measure) {
  const pages = [];
  const makePage = (index, continuation) => {
    const page = { index, continuation, elements: [], rows: [], y: 6 };
    pages.push(page); return page;
  };
  const addBody = (page, kind, x, y, width, height, extra = {}) => page.elements.push(rect(kind, x, y, width, height, { region: "body", ...extra }));
  let page = makePage(0, false);
  const fullHeader = measure.header(data.shop || {}, false);
  addBody(page, "shop-header", 6, 6, 93, fullHeader.height, { lines: fullHeader.lines, font: fullHeader.font, content: fullHeader.content });
  page.y = 6 + fullHeader.height + 2;
  const metadata = measure.metadata(page.y, data);
  for (const entry of metadata.elements) addBody(page, entry.kind, entry.x, entry.y, entry.width, entry.height, entry);
  page.y = metadata.endY + 1.5;
  const tableHead = 3.8;
  const rows = (data.lines || []).map((line, index) => ({ line, index, ...measure.row(line) }));
  const totals = measure.totals(data);
  const close = measure.closing(data);
  const closingHeight = totals.height + close.height + 1;
  const startContinuation = () => {
    page = makePage(pages.length, true);
    const cont = measure.header(data.shop || {}, true);
    const compact = { ...cont, height: 10, lines: cont.lines.slice(0, 1), logoH: 0 };
    addBody(page, "continuation-header", 6, 6, 93, compact.height, { lines: compact.lines, font: compact.font, content: compact.content });
    page.y = 6 + compact.height + 1;
  };
  const ensureTableHeading = () => {
    if (!page.tableStarted) {
      addBody(page, "table-heading", 6, page.y, 93, tableHead, { content: "Item | Qty | Rate | Amount" });
      page.y += tableHead; page.tableStarted = true;
    }
  };
  for (const row of rows) {
    let offset = 0;
    while (offset < row.nameLines.length) {
      if (page.y + tableHead + row.height + 1 > A6_PAGE.bodyBottom && !page.tableStarted) startContinuation();
      ensureTableHeading();
      let available = A6_PAGE.bodyBottom - page.y - 0.8;
      if (available < row.lineHeight + 1) { startContinuation(); ensureTableHeading(); available = A6_PAGE.bodyBottom - page.y - 0.8; }
      const remaining = row.nameLines.length - offset;
      const count = Math.min(remaining, Math.max(1, Math.floor((available - 1.2) / row.lineHeight)));
      const height = count * row.lineHeight + 1;
      if (count < remaining) {
        const item = { ...row, nameLines: row.nameLines.slice(offset, offset + count), qty: offset === 0 ? row.qty : [], rate: offset === 0 ? row.rate : [], amount: offset === 0 ? row.amount : [] };
        addBody(page, "product-row", 6, page.y, 93, height, { row: item, fragment: true, firstFragment: offset === 0 });
        page.rows.push({ row, y: page.y, height, fragment: true }); page.y += height + 0.6; offset += count;
        startContinuation(); ensureTableHeading();
      } else {
        if (row.height + 0.8 > A6_PAGE.bodyBottom - page.y && page.rows.length) { startContinuation(); ensureTableHeading(); available = A6_PAGE.bodyBottom - page.y - 0.8; }
        const item = { ...row, nameLines: row.nameLines.slice(offset), qty: offset === 0 ? row.qty : [], rate: offset === 0 ? row.rate : [], amount: offset === 0 ? row.amount : [] };
        const finalHeight = Math.min(row.height, A6_PAGE.bodyBottom - page.y);
        addBody(page, "product-row", 6, page.y, 93, finalHeight, { row: item });
        page.rows.push({ row, y: page.y, height: finalHeight }); page.y += finalHeight + 0.8; offset = row.nameLines.length;
      }
    }
  }
  if (!page.tableStarted) { addBody(page, "table-heading", 6, page.y, 93, tableHead, { content: "Item | Qty | Rate | Amount" }); page.y += tableHead; page.tableStarted = true; }
  if (page.y + closingHeight > A6_PAGE.bodyBottom) {
    const previous = page;
    const lastRowIndex = previous.elements.findLastIndex(element => element.kind === "product-row");
    const candidate = lastRowIndex >= 0 ? previous.elements[lastRowIndex] : null;
    const continuationHeader = measure.header(data.shop || {}, true);
    const continuationMeta = measure.continuation(6 + continuationHeader.height + 1, data);
    const nextContentY = continuationMeta.endY + 1 + tableHead;
    const canMoveLastRow = candidate && !candidate.fragment && nextContentY + candidate.height + 0.8 + closingHeight <= A6_PAGE.bodyBottom;
    if (canMoveLastRow) {
      previous.elements.splice(lastRowIndex, 1);
      previous.rows.pop();
      previous.y = candidate.y;
      startContinuation();
      ensureTableHeading();
      addBody(page, "product-row", 6, page.y, 93, candidate.height, { row: candidate.row });
      page.rows.push({ row: candidate.row, y: page.y, height: candidate.height });
      page.y += candidate.height + 0.8;
    } else startContinuation();
  }
  addBody(page, "totals", 6, page.y, 93, totals.height, { rows: totals.rows }); page.y += totals.height + 1;
  if (close.height) { addBody(page, "closing", 6, page.y, 93, close.height, { lines: close.lines }); page.y += close.height; }
  const pageCount = pages.length;
  pages.forEach((p, i) => {
    p.elements.push(rect("draft-marker", 6, 135, 57, 2, { region: "footer", content: "DRAFT ONLY - NOT AN ISSUED INVOICE" }));
    p.elements.push(rect("page-number", 75, 135, 24, 2, { region: "footer", content: `Page ${i + 1} of ${pageCount}` }));
  });
  const final = pages.at(-1);
  final.elements.push(rect("footer-rule", 6, 108, 93, 0.2, { region: "closing" }));
  const hasLocation = Boolean(data.shopQrDataUrl), hasPromo = Boolean(data.creditQrDataUrl);
  const qrSize = 19, qrY = 112.5;
  const locationX = hasLocation && hasPromo ? 23 : 43;
  if (hasLocation) {
    final.elements.push(rect("location-qr", locationX, qrY, qrSize, qrSize, { region: "closing", group: "location-qr" }));
    final.elements.push(rect("location-qr-caption", locationX - 5.5, 132, 30, 2, { region: "closing", group: "location-caption" }));
  }
  if (hasPromo) {
    const x = hasLocation ? 62.5 : 43;
    final.elements.push(rect("promo-qr", x, qrY, qrSize, qrSize, { region: "closing", group: "promo-qr" }));
    final.elements.push(rect("promo-qr-caption", x - 5.5, 132, 30, 2, { region: "closing", group: "promo-caption" }));
  }
  final.elements.push(rect("credit-text", 31, 109.4, 43, 1.5, { region: "closing" }));
  const validated = assertPlan({ pageWidth: 105, pageHeight: 148, pages });
  return validated;
}

export function renderDraftMemoLayoutSvg(plan) {
  return plan.pages.map(page => `<svg xmlns="http://www.w3.org/2000/svg" width="105mm" height="148mm" viewBox="0 0 105 148"><rect width="105" height="148" fill="#fff" stroke="#111" stroke-width=".3"/><rect x="6" y="6" width="93" height="100.5" fill="none" stroke="#b7c8c1" stroke-dasharray="1 1"/><text x="52.5" y="4" text-anchor="middle" font-size="2.5">A6 layout preview — page ${page.index + 1} / ${plan.pages.length}</text>${page.elements.map(e => `<g><rect x="${e.x}" y="${e.y}" width="${e.width}" height="${e.height}" fill="${e.region === "footer" ? "#e9f2ef" : "#f8faf9"}" stroke="#16745f" stroke-width=".18"/><text x="${e.x + 1}" y="${e.y + Math.min(3, e.height - .5)}" font-size="2" fill="#26332f">${e.kind}</text></g>`).join("")}</svg>`);
}
