import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { calculateQuickInvoiceTotals } from "../src/lib/local-first-invoice.mjs";
import { createDraftMemoPdf } from "../src/lib/draft-memo-pdf.mjs";
import { validateQuickInvoiceProfile } from "../src/lib/shop-branding.mjs";
import { DEFAULT_INVOICE_CREDIT_DESTINATION, getInvoiceCreditDestination } from "../src/lib/quick-invoice-branding.mjs";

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
