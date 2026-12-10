#!/usr/bin/env node
// Writes three sample invoices through the same builders the local-invoice page uses:
//   node scripts/billing-samples.mjs <out-dir>
// (a) cash, 0% service, 0% VAT, no customer, 3 items; (b) bKash + Txn ID, 5% service, 5% VAT with a PLACEHOLDER BIN,
// 6 items; (c) 20 items on two pages with a QR code. All identifiers below are placeholders, not real data.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import QRCode from "qrcode";
import { createDraftMemoPdf } from "../src/lib/draft-memo-pdf.mjs";
import { buildInvoicePdfData, computeInvoiceBilling } from "../src/lib/billing.mjs";

const out = process.argv[2] || "samples";
mkdirSync(out, { recursive: true });
const shop = { name: "Rahim Hotel & Restaurant", address: "Station Road, Jashore", phone: "01711-000000" };
const mk = ([englishName, englishUnit, quantity, unitPrice]) => ({ name: englishName, englishName, unit: englishUnit, englishUnit, quantity, unitPrice });
const A = [["Steamed Rice", "plate", "2", "20.00"], ["Rui Fish Curry", "pc", "1", "60.00"], ["Dal (Lentil Soup)", "bowl", "1", "15.00"]].map(mk);
const B = [["Steamed Rice", "plate", "3", "20.00"], ["Aloo Bhorta (Mashed Potato)", "pc", "2", "15.00"], ["Begun Bhorta (Mashed Eggplant)", "pc", "1", "15.00"], ["Rui Fish Curry", "pc", "2", "60.00"], ["Katla Fish Curry", "pc", "1", "70.00"], ["Dal (Lentil Soup)", "bowl", "2", "15.00"]].map(mk);
const names = ["Steamed Rice", "Khichuri", "Kacchi Biryani", "Tehari", "Dal (Lentil Soup)", "Rui Fish Curry", "Katla Fish Curry", "Chicken Curry", "Beef Curry", "Mutton Curry", "Fried Egg", "Mixed Vegetables", "Paratha", "Roti (Flatbread)", "Singara", "Samosa", "Haleem", "Milk Tea", "Lassi", "Soft Drink"];
const C = names.map((n, i) => mk([n, "pc", String(1 + (i % 3)), (20 + i * 5).toFixed(2)]));

async function write(file, { lines, opts, bin, txn, qr, customer, issued }) {
  const billing = computeInvoiceBilling({ lines, ...opts, taxId: bin || "" });
  if (!billing.valid) throw new Error(file + ": " + billing.reason);
  const mapUrl = "https://maps.google.com/?q=23.1634,89.2182";
  const data = buildInvoicePdfData({ shop: { ...shop, taxId: bin, mapUrl: qr ? mapUrl : "" }, invoiceNumber: file.invoice, issuedAt: new Date(issued), customerName: customer, lines, billing, paymentMethod: opts.paymentMethod, txnId: txn, qrDataUrl: qr ? await QRCode.toDataURL(mapUrl, { margin: 1, width: 240 }) : "" });
  const pdf = createDraftMemoPdf({ ...data, allowContinuation: true });
  writeFileSync(join(out, file.name), Buffer.from(pdf.output("arraybuffer")));
  console.log(file.name, "pages", pdf.getNumberOfPages(), JSON.stringify({ subtotal: billing.calc.subtotalMinor, service: billing.calc.serviceChargeMinor, vat: billing.calc.taxMinor, grand: billing.calc.grandTotalMinor, paid: billing.calc.paidMinor, due: billing.calc.dueMinor }));
}
await write({ name: "sample-a-cash.pdf", invoice: "INV-000001" }, { lines: A, opts: { paymentMethod: "cash", serviceRate: "0", vatRate: "0" }, issued: "2026-12-11T08:35:00Z" });
await write({ name: "sample-b-bkash.pdf", invoice: "INV-000002" }, { lines: B, opts: { paymentMethod: "bkash", serviceRate: "5", vatRate: "5" }, bin: "PLACEHOLDER-BIN-0000", txn: "9A8B7C6D5E", customer: "Mr. Karim", issued: "2026-12-11T09:10:00Z" });
await write({ name: "sample-c-20-items.pdf", invoice: "INV-000003" }, { lines: C, opts: { paymentMethod: "cash", serviceRate: "10", vatRate: "0" }, qr: true, issued: "2026-12-11T10:00:00Z" });
