import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createDraftMemoPdf, formatInvoiceDateTime, formatInvoiceNumber, NonEnglishTextError } from "../src/lib/draft-memo-pdf.mjs";
import { calculateDraftMemo } from "../src/lib/draft-memo-domain.mjs";
// Node >= 22.18 strips TypeScript types natively; the presets module is plain data + pure functions.
const presets = await import("../src/lib/product-presets.ts");

const line = (name, q = "1", price = "10.00", extra = {}) => ({ name, quantity: q, unit: "plate", unitPrice: price, lineTotal: (Number(q) * Number(price)).toFixed(2), ...extra });
const base = (over = {}) => ({
  shop: { name: "Rahim Hotel", address: "Station Road, Jashore", phone: "01711-000000" },
  invoice: { number: "INV-000123", issuedAt: new Date("2026-12-11T08:35:00Z"), table: "T-5", customer: "Mr. Karim" },
  lines: [line("Steamed Rice", "3", "20.00")],
  totals: { subtotal: "60.00", discount: null, tax: null, taxLabel: null, grandTotal: "60.00", paid: null, due: null },
  payment: { method: "Cash" }, draft: false, ...over,
});
function pdfText(doc) {
  const dir = mkdtempSync(join(tmpdir(), "inv-")), file = join(dir, "i.pdf");
  writeBytes(file, doc);
  const r = spawnSync("pdftotext", ["-layout", file, "-"], { encoding: "utf8" });
  if (r.error || r.status !== 0) return null; // poppler not installed: caller falls back to structural checks
  return r.stdout;
}
function writeBytes(file, doc) { writeFileSync(file, Buffer.from(doc.output("arraybuffer"))); }

test("invoice prints the required English hotel-style fields and BDT, never the taka glyph", t => {
  const doc = createDraftMemoPdf(base());
  assert.equal(doc.getNumberOfPages(), 1);
  const out = pdfText(doc);
  if (out === null) return t.skip("pdftotext unavailable");
  for (const s of ["INVOICE", "INV-000123", "11 Dec 2026", "14:35", "T-5", "Mr. Karim", "Description", "Qty", "Rate", "Amount", "Steamed Rice", "Subtotal", "GRAND TOTAL", "BDT 60.00", "Payment Method", "Cash", "Thank you", "computer-generated invoice"]) assert.ok(out.includes(s), `missing "${s}" in:\n${out}`);
  assert.ok(!out.includes("৳"), "taka glyph must not be printed");
  assert.ok(!/\bVAT\b|\bBIN\b|\bTIN\b/i.test(out), "no VAT/BIN/tax text unless the owner entered it");
});

test("VAT/BIN printed only when the owner entered it; never invented", t => {
  const withId = pdfText(createDraftMemoPdf(base({ shop: { name: "Rahim Hotel", address: "Jashore", phone: "017", taxId: "000123456-0101" } })));
  const without = pdfText(createDraftMemoPdf(base()));
  if (withId === null) return t.skip("pdftotext unavailable");
  assert.ok(withId.includes("BIN: 000123456-0101"));
  assert.ok(!/BIN|VAT/i.test(without));
  const src = readFileSync("src/lib/draft-memo-pdf.mjs", "utf8");
  assert.ok(!/BIN\s*[:=]\s*["'`]\d/.test(src), "no hard-coded BIN");
});

test("service charge and optional lines are omitted when absent and shown when present", t => {
  const o = pdfText(createDraftMemoPdf(base({ totals: { subtotal: "60.00", discount: "5.00", serviceCharge: "2.75", serviceChargeLabel: "Service Charge (5%)", tax: null, taxLabel: null, grandTotal: "57.75", paid: "50.00", due: "7.75" } })));
  const plain = pdfText(createDraftMemoPdf(base()));
  if (o === null) return t.skip("pdftotext unavailable");
  for (const s of ["Discount", "- BDT 5.00", "Service Charge (5%)", "BDT 2.75", "Paid", "BDT 50.00", "Due", "BDT 7.75"]) assert.ok(o.includes(s), s);
  assert.ok(!/Discount|Service Charge|\bDue\b|\bPaid\b/.test(plain));
});

test("Bangla in shop name, address, item or unit is rejected loudly, not printed as garbage", () => {
  assert.throws(() => createDraftMemoPdf(base({ shop: { name: "রহিম হোটেল", address: "Jashore" } })), NonEnglishTextError);
  assert.throws(() => createDraftMemoPdf(base({ shop: { name: "Rahim Hotel", address: "যশোর" } })), /ENGLISH_TEXT_REQUIRED.*shop address/);
  assert.throws(() => createDraftMemoPdf(base({ lines: [line("সাদা ভাত")] })), /item name/);
  assert.throws(() => createDraftMemoPdf(base({ lines: [{ ...line("Steamed Rice"), unit: "প্লেট" }] })), /unit/);
  assert.throws(() => createDraftMemoPdf(base({ invoice: { customer: "করিম" } })), /customer/);
});

test("englishName takes precedence over the Bangla shopkeeper name", () => {
  const doc = createDraftMemoPdf(base({ lines: [line("সাদা ভাত", "1", "20.00", { englishName: "Steamed Rice", englishUnit: "plate", unit: "প্লেট" })] }));
  assert.equal(doc.getNumberOfPages(), 1);
});

test("long names wrap and moderate line counts shrink to fit one A6 page; overflow is rejected unless continuation is opted in", t => {
  const longName = "Special Hilsa Fish Curry with Mustard Paste and Green Chilli Family Platter Serving";
  const doc = createDraftMemoPdf(base({ lines: Array.from({ length: 4 }, (_, i) => line(`${longName} ${i}`, "1", "10.00")) }));
  assert.equal(doc.getNumberOfPages(), 1);
  const out = pdfText(doc);
  if (out !== null) { assert.ok(/Serving 3/.test(out), "wrapped tail of the last long name must be present, not clipped"); assert.ok(out.includes("computer-generated invoice")); }
  const eight = createDraftMemoPdf(base({ lines: Array.from({ length: 8 }, (_, i) => line("Item " + i)) }));
  assert.equal(eight.getNumberOfPages(), 1);
  const many = base({ lines: Array.from({ length: 60 }, (_, i) => line("Item " + i)) });
  assert.throws(() => createDraftMemoPdf(many), /overflow/i);
  const paged = createDraftMemoPdf({ ...many, allowContinuation: true });
  assert.ok(paged.getNumberOfPages() >= 3);
  const size = paged.internal.pageSize; assert.ok(Math.abs(size.getWidth() - 105) < 0.02 && Math.abs(size.getHeight() - 148) < 0.02);
  const all = pdfText(paged);
  if (all !== null) {
    for (const i of [0, 30, 59]) assert.ok(all.includes("Item " + i + " "), "Item " + i);
    assert.equal((all.match(/GRAND TOTAL/g) || []).length, 1, "totals appear once");
    assert.ok(all.lastIndexOf("computer-generated invoice") > all.lastIndexOf("Item 59"), "totals/footer land after the last item");
  }
});

test("service charge arithmetic uses integer minor units; VAT applies after service charge; due balances", () => {
  const lines = [{ product_id: "a", item_name: "Steamed Rice", unit: "plate", quantity: "3", unit_price: "20.00" }, { product_id: "b", item_name: "Rui Fish Curry", unit: "pc", quantity: "2", unit_price: "60.00" }, { product_id: "c", item_name: "Katla Fish Curry", unit: "pc", quantity: "1", unit_price: "70.00" }, { product_id: "d", item_name: "Dal", unit: "bowl", quantity: "2", unit_price: "15.00" }];
  const r = calculateDraftMemo(lines, { discountEnabled: true, discountAmount: "10.00", serviceChargeEnabled: true, serviceChargeRate: "5", paidEnabled: true, paidAmount: "200.00" });
  assert.deepEqual([r.subtotalMinor, r.discountMinor, r.serviceChargeMinor, r.grandTotalMinor, r.dueMinor], [28000, 1000, 1350, 28350, 8350]);
  for (const v of [r.subtotalMinor, r.serviceChargeMinor, r.grandTotalMinor, r.dueMinor]) assert.ok(Number.isInteger(v));
  const v = calculateDraftMemo(lines, { serviceChargeEnabled: true, serviceChargeRate: "10", taxEnabled: true, taxRate: "15" });
  assert.equal(v.serviceChargeMinor, 2800); assert.equal(v.taxMinor, 4620); assert.equal(v.grandTotalMinor, 28000 + 2800 + 4620);
  assert.equal(calculateDraftMemo(lines, { serviceChargeEnabled: true, serviceChargeRate: "x" }).reason, "INVALID_SERVICE_CHARGE_RATE");
  assert.equal(calculateDraftMemo(lines).serviceChargeMinor, 0);
});

test("invoice number and Dhaka date/time formatting", () => {
  assert.equal(formatInvoiceNumber(7), "INV-000007");
  assert.throws(() => formatInvoiceNumber(0));
  assert.deepEqual(formatInvoiceDateTime(new Date("2026-12-11T18:05:00Z")), { date: "12 Dec 2026", time: "00:05" });
  assert.deepEqual(formatInvoiceDateTime(new Date("2026-12-11T08:35:00Z")), { date: "11 Dec 2026", time: "14:35" });
  assert.throws(() => formatInvoiceDateTime("nope"));
});

test("food catalogue: 40+ dishes, Bangla + English names, no duplicates, correct sample mappings", () => {
  const food = presets.FOOD_CATALOGUE;
  assert.ok(food.length >= 40);
  assert.equal(new Set(food.map(p => p.name)).size, food.length);
  assert.equal(new Set(food.map(p => p.english_name.toLowerCase())).size, food.length);
  for (const p of food) { assert.match(p.name, /[ঀ-৿]/); assert.match(p.english_name, /^[\x20-\x7E]+$/); assert.match(p.english_unit, /^[a-z]+$/); }
  assert.equal(presets.PRODUCT_PRESETS.food, food);
  assert.equal(presets.englishNameFor("সাদা ভাত"), "Steamed Rice");
  assert.equal(presets.englishNameFor("আলু ভর্তা"), "Aloo Bhorta (Mashed Potato)");
  assert.equal(presets.englishNameFor("রুই মাছ"), "Rui Fish Curry");
  assert.equal(presets.englishNameFor("ডাল", "food"), "Dal (Lentil Soup)");
  assert.equal(presets.englishNameFor("ডাল", "grocery"), "Lentils");
  assert.equal(presets.englishNameFor("অজানা পণ্য"), null);
  assert.equal(presets.englishUnitFor("প্লেট"), "plate");
});

test("every preset in every shop type has an English name and unit", () => {
  for (const [type, list] of Object.entries(presets.PRODUCT_PRESETS)) for (const p of list) {
    assert.match(p.english_name, /^[\x20-\x7E]+$/, `${type}/${p.name}`); assert.match(p.english_unit, /^[\x20-\x7E]+$/, `${type}/${p.name}`);
  }
});

test("sample-invoice script produces a one-page A6 PDF whose totals match the domain math", t => {
  const out = join(mkdtempSync(join(tmpdir(), "inv-")), "s.pdf");
  const r = spawnSync(process.execPath, ["scripts/sample-invoice.mjs", out], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /"grand":33075.*"due":13075/);
  const info = spawnSync("pdfinfo", [out], { encoding: "utf8" });
  if (info.error) return t.skip("pdfinfo unavailable");
  assert.match(info.stdout, /Pages:\s+1\b/); assert.match(info.stdout, /Page size:\s+297\.\d+ x 419\.\d+ pts/);
});
