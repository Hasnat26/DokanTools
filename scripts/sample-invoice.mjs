#!/usr/bin/env node
// Generates a realistic sample English hotel-style A6 invoice: node scripts/sample-invoice.mjs <out.pdf>
import { writeFileSync } from "node:fs";
import QRCode from "qrcode";
import { createDraftMemoPdf, formatInvoiceNumber } from "../src/lib/draft-memo-pdf.mjs";
import { calculateDraftMemo } from "../src/lib/draft-memo-domain.mjs";

const out = process.argv[2] || "sample-invoice.pdf";
const mapUrl = "https://maps.google.com/?q=23.1634,89.2182";
const items = [["Steamed Rice", "plate", 3, "20.00"], ["Aloo Bhorta (Mashed Potato)", "pc", 2, "15.00"], ["Begun Bhorta (Mashed Eggplant)", "pc", 1, "15.00"], ["Rui Fish Curry", "pc", 2, "60.00"], ["Katla Fish Curry", "pc", 1, "70.00"], ["Dal (Lentil Soup)", "bowl", 2, "15.00"]];
const lines = items.map(([item_name, unit, quantity, unit_price], i) => ({ product_id: "p" + i, item_name, unit, quantity: String(quantity), unit_price }));
const r = calculateDraftMemo(lines, { discountEnabled: true, discountAmount: "10.00", serviceChargeEnabled: true, serviceChargeRate: "5", paidEnabled: true, paidAmount: "200.00" });
if (!r.valid) throw new Error(r.reason);
const m = v => (v / 100).toFixed(2);
const pdf = createDraftMemoPdf({
  shop: { name: "Rahim Hotel & Restaurant", address: "Station Road, Jashore", phone: "01711-000000", mapUrl },
  invoice: { number: formatInvoiceNumber(123), issuedAt: new Date("2026-12-11T08:35:00Z"), table: "T-5", customer: "Mr. Karim" },
  lines: lines.map((l, i) => ({ name: l.item_name, quantity: l.quantity, unit: l.unit, unitPrice: l.unit_price, lineTotal: m(r.lineTotals[i]) })),
  totals: { subtotal: m(r.subtotalMinor), discount: m(r.discountMinor), serviceCharge: m(r.serviceChargeMinor), serviceChargeLabel: "Service Charge (5%)", tax: null, taxLabel: null, grandTotal: m(r.grandTotalMinor), paid: m(r.paidMinor), due: m(r.dueMinor) },
  payment: { method: "Cash" },
  qrDataUrl: await QRCode.toDataURL(mapUrl, { margin: 1, width: 240 }),
  draft: false,
});
writeFileSync(out, Buffer.from(pdf.output("arraybuffer")));
console.log("wrote", out, JSON.stringify({ subtotal: r.subtotalMinor, discount: r.discountMinor, service: r.serviceChargeMinor, grand: r.grandTotalMinor, paid: r.paidMinor, due: r.dueMinor }));
