import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { calculateQuickInvoiceTotals } from "../src/lib/local-first-invoice.mjs";
import { createDraftMemoPdf } from "../src/lib/draft-memo-pdf.mjs";
import { validateQuickInvoiceProfile } from "../src/lib/shop-branding.mjs";
import { DEFAULT_INVOICE_CREDIT_DESTINATION, getInvoiceCreditDestination } from "../src/lib/quick-invoice-branding.mjs";
import { jsPDF } from "jspdf";
import { A6_PAGE, DRAFT_MEMO_META_LINE_HEIGHT_MM, layoutDraftMemoContinuationHeader, layoutDraftMemoMetadata } from "../src/lib/draft-memo-layout.mjs";

test("Quick Invoice requires a shop name, written address, and mobile number", () => {
  assert.equal(validateQuickInvoiceProfile({ name: "Shop", address: "  ", phone: "555" }).reason, "ADDRESS_REQUIRED");
  assert.equal(validateQuickInvoiceProfile({ name: "Shop", address: "Street", phone: "" }).reason, "PHONE_REQUIRED");
  assert.equal(validateQuickInvoiceProfile({ name: "Shop", address: "Street", phone: "555" }).valid, true);
});

test("DokanTools credit destination defaults to the supplied destination and supports HTTPS configuration", () => {
  assert.equal(DEFAULT_INVOICE_CREDIT_DESTINATION, "https://github.com/Hasnat26/DokanTools#readme");
  assert.equal(getInvoiceCreditDestination("https://example.org/app"), "https://example.org/app");
  assert.equal(getInvoiceCreditDestination("javascript:alert(1)"), DEFAULT_INVOICE_CREDIT_DESTINATION);
});

test("Quick Invoice optional totals round in minor units for VAT exclusive and inclusive prices", () => {
  const exclusive = calculateQuickInvoiceTotals({ subtotalMinor: 10000, vatRate: "5", paidMinor: 5000 });
  assert.equal(exclusive.vatMinor, 500);
  assert.equal(exclusive.grandTotalMinor, 10500);
  assert.equal(exclusive.dueMinor, 5500);
  const inclusive = calculateQuickInvoiceTotals({ subtotalMinor: 10500, vatRate: "5", vatInclusive: true, paidMinor: null });
  assert.equal(inclusive.vatMinor, 500);
  assert.equal(inclusive.grandTotalMinor, 10500);
  assert.equal(inclusive.dueMinor, null);
});

test("Quick Invoice discount, service charge, paid, and balance totals validate", () => {
  const totals = calculateQuickInvoiceTotals({ subtotalMinor: 10000, discountMinor: 1000, serviceChargeMinor: 200, vatRate: "5", paidMinor: 5000 });
  assert.equal(totals.vatMinor, 450);
  assert.equal(totals.grandTotalMinor, 9650);
  assert.equal(totals.dueMinor, 4650);
  assert.equal(calculateQuickInvoiceTotals({ subtotalMinor: 100, discountMinor: 101 }).valid, false);
  assert.equal(calculateQuickInvoiceTotals({ subtotalMinor: 100, paidMinor: 101 }).reason, "INVALID_PAID_AMOUNT");
  assert.equal(calculateQuickInvoiceTotals({ subtotalMinor: 100, vatRate: "101" }).reason, "INVALID_VAT_RATE");
});

test("Quick Invoice PDF keeps both QR destinations and mandatory brand credit in one A6 page", async () => {
  const asset = async file => `data:image/png;base64,${(await readFile(new URL(`../public/invoice-assets/${file}`, import.meta.url))).toString("base64")}`;
  const [logo, credit, creditQr, shopQr] = await Promise.all([
    asset("DokanTools-Icon.png"), asset("DokanTools-Invoice-Credit@4x.png"), asset("DokanTools-QR-Credit-Code.png"), asset("DokanTools-QR-Credit-Code.png"),
  ]);
  const pdf = createDraftMemoPdf({
    currency: "BDT", shop: { name: "Synthetic Shop", address: "Synthetic Address", phone: "555-0100", bin: "SYN-123", mapUrl: "https://maps.google.com/?q=synthetic" },
    customer: { name: "Synthetic Customer", phone: "555-0101" }, optional: { orderType: "Standard service", counterReference: "POS-1", paymentMethod: "Cash" },
    lines: [{ name: "Synthetic item", quantity: "2", unit: "Piece", unitPriceMinor: 5000, lineTotalMinor: 10000 }],
    totals: { subtotalMinor: 10000, discountMinor: 0, serviceChargeMinor: 0, vatMinor: 0, vatRate: "", vatInclusive: false, grandTotalMinor: 10000, paidMinor: null, dueMinor: null },
    logoDataUrl: logo, creditLogoDataUrl: credit, creditQrDataUrl: creditQr, shopQrDataUrl: shopQr,
    draftReference: "SYN-REF", createdAt: "2026-12-18T08:00:00.000Z",
  });
  assert.equal(pdf.getNumberOfPages(), 1);
  assert.ok(Math.abs(pdf.internal.pageSize.getWidth() - 105) < 0.02);
  assert.ok(Math.abs(pdf.internal.pageSize.getHeight() - 148) < 0.02);
  const output = pdf.output();
  assert.match(output, /github\.com\/Hasnat26\/DokanTools#readme/);
  assert.match(output, /maps\.google\.com/);
  assert.ok(pdf.internal.pages[1].join(" ").includes("DRAFT ONLY - NOT AN ISSUED INVOICE"));
  const pageText = pdf.internal.pages[1].join(" ");
  assert.doesNotMatch(pageText, /[\u0980-\u09FF]/, "generated invoice text contains English characters only");
  assert.ok(pageText.includes("Standard service") && pageText.includes("POS-1") && pageText.includes("Cash"));
  const closing = pdf.quickInvoiceLayout.pages[0].elements;
  const qrBoxes = closing.filter(item => item.kind === "location-qr" || item.kind === "promo-qr");
  assert.equal(qrBoxes.length, 2);
  assert.ok(qrBoxes.every(item => item.width === 19 && item.height === 19), "QR image boxes include a four-module quiet zone and measure 19 mm overall");
  for (const qr of qrBoxes) {
    const caption = closing.find(item => item.group === (qr.kind === "location-qr" ? "location-caption" : "promo-caption"));
    assert.ok(caption.y >= qr.y + qr.height, "QR captions sit below the full QR image and quiet zone");
    assert.ok(caption.y + caption.height < A6_PAGE.footerTop, "QR caption remains above the running footer band");
  }

  const minimal = createDraftMemoPdf({ currency: "BDT", shop: { name: "Synthetic Shop", address: "Synthetic Address", phone: "555-0100" }, lines: [{ name: "Item", quantity: "1", unit: "Piece", unitPriceMinor: 100, lineTotalMinor: 100 }], totals: { subtotalMinor: 100, discountMinor: 0, serviceChargeMinor: 0, vatMinor: 0, vatRate: "", vatInclusive: false, grandTotalMinor: 100, paidMinor: null, dueMinor: null } });
  const minimalText = minimal.internal.pages[1].join(" ");
  assert.ok(!minimalText.includes("Customer:") && !minimalText.includes("Payment Method:"));
  assert.ok(!minimalText.includes("Discount") && !minimalText.includes("Balance Due"));
  assert.ok(minimalText.includes("Thank you for your business!"));
  assert.ok(!minimalText.includes("Order / service") && !minimalText.includes("Payment method:"));
});

test("three-item invoices fit A6 with order, counter, charges, VAT, payment and due details", async () => {
  const asset = async file => `data:image/png;base64,${(await readFile(new URL(`../public/invoice-assets/${file}`, import.meta.url))).toString("base64")}`;
  const [logo, credit, qr] = await Promise.all([asset("DokanTools-Icon.png"), asset("DokanTools-Invoice-Credit@4x.png"), asset("DokanTools-QR-Credit-Code.png")]);
  const totals = calculateQuickInvoiceTotals({ subtotalMinor: 38000, discountMinor: 1000, serviceChargeMinor: 500, vatRate: "5", paidMinor: 10000 });
  assert.equal(totals.valid, true);
  assert.equal(totals.vatMinor, 1850);
  assert.equal(totals.grandTotalMinor, 39350);
  assert.equal(totals.dueMinor, 29350);
  const pdf = createDraftMemoPdf({
    currency: "BDT", shop: { name: "Synthetic Badda Store", address: "12 Demo Road, Badda, Dhaka", phone: "555-0100", bin: "SYN-123", mapUrl: "https://maps.google.com/?q=synthetic" },
    customer: { name: "Synthetic Customer", phone: "555-0101" },
    optional: { orderType: "Standard service", counterReference: "POS-SYN-01", referenceNumber: "WEB-42", businessNote: "Synthetic service note", discount: "10.00", serviceCharge: "5.00", vatRate: "5", vatInclusive: false, paymentMethod: "Cash", paid: "100.00" },
    lines: [
      { name: "Fish", quantity: "2", unit: "Plate", unitPriceMinor: 15000, lineTotalMinor: 30000 },
      { name: "Egg", quantity: "3", unit: "Piece", unitPriceMinor: 2000, lineTotalMinor: 6000 },
      { name: "Lemon", quantity: "2", unit: "Piece", unitPriceMinor: 1000, lineTotalMinor: 2000 },
    ],
    totals, logoDataUrl: logo, creditLogoDataUrl: credit, creditQrDataUrl: qr, shopQrDataUrl: qr,
    draftReference: "SYN-3-ITEM", createdAt: "2026-12-18T08:00:00.000Z",
  });
    assert.equal(pdf.getNumberOfPages(), 1, "a normal three-line invoice stays on one A6 page");
  const output = pdf.output();
  const pageText = pdf.internal.pages.flat().join(" ");
  for (const value of ["Synthetic Badda Store", "12 Demo Road", "Mobile: 555-0100", "BIN: SYN-123", "Fish", "Egg", "Lemon", "Discount", "Service charge", "VAT exclusive 5%", "Net Total", "Payment method: Cash", "Balance Due", "WEB-42", "Synthetic service note", "Thank you for your business!", "DRAFT ONLY - NOT AN ISSUED INVOICE"]) assert.ok(pageText.includes(value), `PDF must retain ${value}`);
  assert.ok(output.includes("github.com/Hasnat26/DokanTools#readme"));
  assert.ok(output.includes("maps.google.com/?q=synthetic"));
});

test("customer metadata baselines reserve clear room and advance by measured wrapped lines", () => {
  const measure = new jsPDF({ unit: "mm", format: "a6" });
  measure.setFont("helvetica", "normal"); measure.setFontSize(6.1);
  const layout = layoutDraftMemoMetadata({
    startY: 32, draftReference: "SYN-REF", date: "19/12/2026", time: "11:08",
    customer: {
      name: "A very long synthetic customer name that wraps across more than one line in the narrow metadata column",
      phone: "555-0101",
      address: "A long synthetic customer address at 123 Example Avenue, North Badda, Dhaka, Bangladesh, with several locality details to confirm full-width wrapping.",
    },
    optional: { orderType: "Standard service", counterReference: "POS-01", referenceNumber: "WEB-42" },
    wrap: (value, width) => measure.splitTextToSize(value, width),
  });
  const reference = layout.items.find(item => item.kind === "reference");
  const customer = layout.items.find(item => item.kind === "pair" && item.left.some(line => line.startsWith("Customer:")));
  assert.ok(customer.y - reference.y >= 4, "customer text must start below the reference/date line");
  const rows = layout.items.filter(item => item.kind === "pair" || item.kind === "full");
  assert.ok(customer.left.length > 1, "long customer name wraps");
  assert.ok(rows.some(item => item.kind === "full" && item.lineCount > 1), "long address wraps at the full invoice width");
  for (let index = 1; index < rows.length; index++) {
    const previous = rows[index - 1];
    assert.ok(rows[index].y >= previous.y + previous.lineCount * DRAFT_MEMO_META_LINE_HEIGHT_MM,
      "metadata rows must not overlap wrapped lines above them");
  }
  assert.ok(layout.tableStartY > rows.at(-1).y + rows.at(-1).lineCount * DRAFT_MEMO_META_LINE_HEIGHT_MM);
});

test("continuation reference and date/time clear the separator before item headers", () => {
  const layout = layoutDraftMemoContinuationHeader({ startY: 31, draftReference: "SYN-REF", date: "19/12/2026", time: "11:08" });
  assert.equal(layout.referenceY, layout.dateTimeY);
  assert.ok(layout.separatorY - layout.referenceY >= 2.8, "separator stays below reference/date/time text");
  assert.ok(layout.tableStartY > layout.separatorY);
});

test("A6 layout keeps body, final closing and running footer in separate coordinate bands", () => {
  assert.equal(A6_PAGE.bodyBottom, 106.5);
  assert.deepEqual([A6_PAGE.footerTop, A6_PAGE.footerBottom], [135, 142]);
  assert.ok(A6_PAGE.bodyBottom < A6_PAGE.closingTop);
  assert.ok(A6_PAGE.closingTop < A6_PAGE.footerTop);
  assert.equal(A6_PAGE.width, 105);
  assert.equal(A6_PAGE.height, 148);
  assert.equal(A6_PAGE.left, 6);
  assert.equal(A6_PAGE.right, 99);
});

test("customer metadata variants and long catalogue descriptions render as readable paginated A6 PDFs", async () => {
  const asset = async file => `data:image/png;base64,${(await readFile(new URL(`../public/invoice-assets/${file}`, import.meta.url))).toString("base64")}`;
  const [logo, credit, creditQr] = await Promise.all([asset("DokanTools-Icon.png"), asset("DokanTools-Invoice-Credit@4x.png"), asset("DokanTools-QR-Credit-Code.png")]);
  const base = {
    currency: "BDT", shop: { name: "Synthetic Quick Shop", address: "12 Demo Road, Dhaka", phone: "555-0100" },
    lines: [{ name: "Synthetic product", quantity: "1", unit: "Piece", unitPriceMinor: 50000, lineTotalMinor: 50000 }],
    totals: { subtotalMinor: 50000, discountMinor: 0, serviceChargeMinor: 0, vatMinor: 0, vatRate: "", vatInclusive: false, grandTotalMinor: 50000, paidMinor: null, dueMinor: null },
    logoDataUrl: logo, creditLogoDataUrl: credit, creditQrDataUrl: creditQr, draftReference: "SYN-CUSTOMER", createdAt: "2026-12-18T08:00:00.000Z",
  };
  const cases = [
    { label: "no customer", customer: {} },
    { label: "short name", customer: { name: "A. Customer" } },
    { label: "long name", customer: { name: "Synthetic Customer Name With Enough Words To Wrap Across Several Lines In The Narrow Customer Details Area" } },
    { label: "long address", customer: { address: "Suite 8, 123 Example Avenue, North Badda, Dhaka 1212, Bangladesh, near the synthetic community center and the east entrance" } },
    { label: "name and mobile", customer: { name: "Synthetic Customer", phone: "555-0101" } },
  ];
  for (const scenario of cases) {
    const pdf = createDraftMemoPdf({ ...base, customer: scenario.customer });
    assert.equal(pdf.getNumberOfPages(), 1, `${scenario.label} should fit a normal A6 invoice`);
    assert.ok(Math.abs(pdf.internal.pageSize.getWidth() - 105) < 0.02);
    assert.ok(Math.abs(pdf.internal.pageSize.getHeight() - 148) < 0.02);
    const text = pdf.internal.pages.flat().join(" ");
    assert.ok(text.includes("Created with DokanTools") || pdf.quickInvoiceLayout.pages.at(-1).elements.some(item => item.kind === "credit-logo"), `${scenario.label} retains brand credit`);
    if (scenario.customer.name) assert.ok(text.includes("Customer:"), `${scenario.label} includes the wrapped customer name`);
    if (scenario.customer.phone) assert.ok(text.includes("Mobile:"), `${scenario.label} includes the customer mobile`);
    if (scenario.customer.address) assert.ok(text.includes("Customer address:"), `${scenario.label} includes the wrapped customer address`);
    assert.doesNotMatch(text, /[\u0980-\u09ff]/, `${scenario.label} stays English-only`);
  }

  const lines = Array.from({ length: 5 }, (_, index) => ({
    name: `Synthetic product ${index + 1}`,
    description: `Long synthetic product description ${index + 1}: ${"carefully wrapped English catalog detail ".repeat(38)}`,
    quantity: "1", unit: "Piece", unitPriceMinor: 10000, lineTotalMinor: 10000,
  }));
  const totals = calculateQuickInvoiceTotals({ subtotalMinor: 50000, discountMinor: 1000, serviceChargeMinor: 500, vatRate: "5", paidMinor: 20000 });
  const multiPage = createDraftMemoPdf({
    ...base, customer: { name: "Synthetic Customer With Longer Name", phone: "555-0101", address: "Suite 8, 123 Example Avenue, North Badda, Dhaka 1212, Bangladesh" },
    lines, totals,
    optional: { orderType: "Standard service", counterReference: "POS-01", discount: "10.00", serviceCharge: "5.00", vatRate: "5", vatInclusive: false, paymentMethod: "Cash", paid: "200.00" },
  });
  assert.ok(multiPage.getNumberOfPages() > 1, `long descriptions should exercise A6 pagination; actual pages=${multiPage.getNumberOfPages()}`);
  assert.ok(Math.abs(multiPage.internal.pageSize.getWidth() - 105) < 0.02);
  assert.ok(Math.abs(multiPage.internal.pageSize.getHeight() - 148) < 0.02);
  for (let index = 1; index <= multiPage.getNumberOfPages(); index++) {
    assert.ok(multiPage.internal.pages[index].join(" ").includes(`Page ${index} of ${multiPage.getNumberOfPages()}`));
    assert.ok(multiPage.internal.pages[index].join(" ").includes("DRAFT ONLY - NOT AN ISSUED INVOICE"));
  }
  const lastPage = multiPage.internal.pages[multiPage.getNumberOfPages()].join(" ");
  for (const text of ["Net Total", "Balance Due", "Payment method: Cash", "Thank you for your business!"]) assert.ok(lastPage.includes(text), `final page keeps ${text}`);
  assert.ok(multiPage.quickInvoiceLayout.pages.at(-1).elements.filter(item => item.kind === "credit-logo" || item.kind === "credit-text").length === 1, "promotional credit appears only once");
  for (const page of multiPage.quickInvoiceLayout.pages) {
    for (const box of page.elements) {
      assert.ok(box.x >= A6_PAGE.left && box.x + box.width <= A6_PAGE.right, `${box.kind} stays within horizontal safe margins`);
      assert.ok(box.y >= A6_PAGE.top && box.y + box.height <= A6_PAGE.footerBottom, `${box.kind} stays within vertical safe margins`);
      if (box.region === "body") assert.ok(box.y + box.height <= A6_PAGE.bodyBottom, `${box.kind} stays above reserved footer`);
    }
  }
  for (const page of multiPage.quickInvoiceLayout.pages.slice(1)) {
    const header = page.elements.find(item => item.kind === "continuation-header");
    assert.ok(header, "continuation page has a compact shop header");
    assert.equal(header.height, 10);
    assert.equal(page.elements.some(item => item.kind === "continuation-meta"), false, "continuation metadata is not repeated below its header");
    const table = page.elements.find(item => item.kind === "table-heading");
    if (table) assert.ok(table.y < 25, "repeated table heading follows the compact header without a large blank gap");
    const firstBody = page.elements.find(item => item.region === "body" && item.kind !== "continuation-header");
    assert.ok(firstBody.y < 25, "continuation content follows the compact header without a large blank gap");
  }
  assert.ok(multiPage.quickInvoiceLayout.pages.length > 2, "long catalog descriptions exercise three or more pages");
});
