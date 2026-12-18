#!/usr/bin/env node
// Generates the five review samples: node scripts/slip-samples.mjs <outDir>
// Uses a synthetic generated logo (no real brand mark). Money comes from the same billing code the app uses.
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import QRCode from "qrcode";
import { createInvoicePdf } from "../src/lib/invoice-slip-pdf.mjs";
import { buildInvoicePdfData, computeInvoiceBilling } from "../src/lib/billing.mjs";
import { syntheticLogoDataUrl } from "../tests/fixtures/synthetic-logo.mjs";

const outDir = process.argv[2] || "slip-out";
mkdirSync(outDir, { recursive: true });
const NAMES = ["Steamed Rice", "Rui Fish Curry", "Beef Bhuna with Extra Gravy", "Chicken Roast", "Dal (Lentil Soup)", "Aloo Bhorta (Mashed Potato)", "Special Hilsa Fish Curry with Mustard Paste and Green Chilli Family Platter", "Mixed Vegetable", "Borhani", "Mineral Water 500 ml"];
const mkLines = n => Array.from({ length: n }, (_, i) => ({ name: NAMES[i % NAMES.length] + (i >= NAMES.length ? ` ${i}` : ""), englishName: NAMES[i % NAMES.length] + (i >= NAMES.length ? ` ${i}` : ""), quantity: String((i % 3) + 1), unit: "pc", englishUnit: "pc", unitPrice: String(20 + ((i * 17) % 90)) }));
const shop = { name: "Rahim Hotel & Restaurant", address: "Station Road, Jashore", phone: "01711-000000", mapUrl: "https://maps.google.com/?q=23.1634,89.2182" };
const logo = syntheticLogoDataUrl(256, 128); // synthetic ring/bar mark

async function make(file, { paper, n, logoDataUrl = "", qr = false, input = {}, customer = "", txn = "", method = "cash", bin = "" }) {
  const lines = mkLines(n);
  const billing = computeInvoiceBilling({ lines, discount: "", serviceRate: "0", vatRate: "0", taxId: bin, paymentMethod: method, paid: "", ...input });
  if (!billing.valid) throw new Error(billing.reason);
  const qrDataUrl = qr ? await QRCode.toDataURL(shop.mapUrl, { margin: 1, width: 240 }) : "";
  const data = buildInvoicePdfData({ shop: { ...shop, mapUrl: qr ? shop.mapUrl : "", taxId: bin }, invoiceNumber: "INV-000042", issuedAt: new Date("2026-12-11T08:35:00Z"), customerName: customer, lines, billing, paymentMethod: method, txnId: txn, qrDataUrl, logoDataUrl });
  const pdf = createInvoicePdf(data, { paper });
  writeFileSync(join(outDir, file), Buffer.from(pdf.output("arraybuffer")));
  const s = pdf.internal.pageSize;
  console.log(file, JSON.stringify({ pages: pdf.getNumberOfPages(), bodyPt: pdf.invoiceLayout.bodySizePt, w: +s.getWidth().toFixed(2), h: +s.getHeight().toFixed(2), subtotal: billing.calc.subtotalMinor, service: billing.calc.serviceChargeMinor, tax: billing.calc.taxMinor, grand: billing.calc.grandTotalMinor, due: billing.calc.dueMinor }));
}
await make("slip-1-80mm-logo-4items.pdf", { paper: "slip80", n: 4, logoDataUrl: logo, qr: true, customer: "Mr. Karim", input: { serviceRate: "5", discount: "10" } });
await make("slip-2-80mm-30items.pdf", { paper: "slip80", n: 30, logoDataUrl: logo, qr: true, input: { serviceRate: "10", vatRate: "15" }, bin: "000123456-0101", method: "bkash", txn: "TXN8H2K9QX7LM" });
await make("slip-3-58mm-logo-8items.pdf", { paper: "slip58", n: 8, logoDataUrl: logo, qr: true, customer: "Mrs. Sultana Rahman", input: { serviceRate: "5", discount: "20" }, method: "bkash", txn: "TXN8H2K9QX7LM" });
await make("slip-4-a6-logo-6items.pdf", { paper: "a6", n: 6, logoDataUrl: logo, qr: true, customer: "Mr. Karim", input: { serviceRate: "5", discount: "10" } });
await make("slip-5-80mm-plain.pdf", { paper: "slip80", n: 3 });
