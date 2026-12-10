import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { calculateDraftMemo } from "../src/lib/draft-memo-domain.mjs";
import { createDraftMemoPdf } from "../src/lib/draft-memo-pdf.mjs";
import { buildInvoicePdfData, computeInvoiceBilling, findEnglishProblems, parseRate, PAYMENT_METHODS, rateLabel } from "../src/lib/billing.mjs";
import { isOrderable, normalizeMenuItem, planRestoreDefaults, seedRecordsFromPresets, validateMenuItem } from "../src/lib/menu.mjs";
const presets = await import("../src/lib/product-presets.ts");

const L = (price, qty = "1") => [{ product_id: "p", item_name: "Steamed Rice", quantity: qty, unit_price: price }];
const calc = (price, opts) => calculateDraftMemo(L(price), opts);
const bl = (over = {}) => ({ lines: [{ name: "x", englishName: "Steamed Rice", quantity: "1", unitPrice: "100.00" }], serviceRate: "", vatRate: "", taxId: "", paymentMethod: "cash", ...over });
function text(doc) {
  const dir = mkdtempSync(join(tmpdir(), "bo-")), f = join(dir, "i.pdf");
  writeFileSync(f, Buffer.from(doc.output("arraybuffer")));
  const r = spawnSync("pdftotext", ["-layout", f, "-"], { encoding: "utf8" });
  return r.error || r.status !== 0 ? null : r.stdout;
}

test("0% service and 0% VAT add nothing", () => {
  const r = calc("100.00", { serviceChargeEnabled: true, serviceChargeRate: "0", taxEnabled: true, taxRate: "0" });
  assert.deepEqual([r.serviceChargeMinor, r.taxMinor, r.grandTotalMinor], [0, 0, 10000]);
});

test("VAT 7.5% on base+service: 7.5% of (100.00 + 5.00) = 7.875 -> 7.88 (half up)", () => {
  const r = calc("100.00", { serviceChargeEnabled: true, serviceChargeRate: "5", taxEnabled: true, taxRate: "7.5" });
  assert.equal(r.serviceChargeMinor, 500); assert.equal(r.taxMinor, 788); assert.equal(r.grandTotalMinor, 11288);
  assert.equal(calc("100.00", { taxEnabled: true, taxRate: "7.5" }).taxMinor, 750);
});

test("rounding: exact half paisa rounds up, below half rounds down, for service charge and VAT", () => {
  // 0.10 x 5% = 0.005 -> 0.5 paisa -> 1;  0.30 x 5% = 1.5 -> 2;  0.70 x 5% = 3.5 -> 4;  1.01 x 5% = 5.05 -> 5
  for (const [price, expected] of [["0.10", 1], ["0.30", 2], ["0.70", 4], ["1.01", 5], ["0.09", 0]]) {
    assert.equal(calc(price, { serviceChargeEnabled: true, serviceChargeRate: "5" }).serviceChargeMinor, expected, price);
    assert.equal(calc(price, { taxEnabled: true, taxRate: "5" }).taxMinor, expected, "vat " + price);
  }
  assert.equal(calc("1.01", { taxEnabled: true, taxRate: "7.5" }).taxMinor, 8); // 7.575 -> 8
  assert.equal(calc("1.00", { taxEnabled: true, taxRate: "0.5" }).taxMinor, 1);  // 0.5 -> 1
  assert.equal(calc("1.00", { taxEnabled: true, taxRate: "0.49" }).taxMinor, 0); // 0.49 -> 0
});

test("taxable base is subtotal - discount; discount greater than or equal to subtotal is rejected", () => {
  const r = calc("100.00", { discountEnabled: true, discountAmount: "20.00", serviceChargeEnabled: true, serviceChargeRate: "10", taxEnabled: true, taxRate: "5" });
  assert.deepEqual([r.taxableMinor, r.serviceChargeMinor, r.taxMinor, r.grandTotalMinor], [8000, 800, 440, 9240]);
  assert.equal(calc("100.00", { discountEnabled: true, discountAmount: "100.01" }).reason, "DISCOUNT_EXCEEDS_SUBTOTAL");
  assert.equal(calc("100.00", { discountEnabled: true, discountAmount: "100.00" }).valid, false);
});

test("rate ranges: service 0-30 with 2 decimals; VAT 0-100; garbage rejected", () => {
  assert.equal(calc("10.00", { serviceChargeEnabled: true, serviceChargeRate: "30" }).valid, true);
  assert.equal(calc("10.00", { serviceChargeEnabled: true, serviceChargeRate: "30.01" }).reason, "INVALID_SERVICE_CHARGE_RATE");
  assert.equal(calc("10.00", { serviceChargeEnabled: true, serviceChargeRate: "5.123" }).reason, "INVALID_SERVICE_CHARGE_RATE");
  assert.equal(calc("10.00", { taxEnabled: true, taxRate: "100.01" }).reason, "INVALID_TAX_RATE");
  assert.equal(parseRate("", 30), "0.00"); assert.equal(parseRate("7.5", 100), "7.50"); assert.equal(parseRate("-1", 30), null);
  assert.equal(parseRate("30", 30), "30.00"); assert.equal(parseRate("30.01", 30), null); assert.equal(parseRate("abc", 30), null);
  assert.equal(rateLabel("5.00"), "5%"); assert.equal(rateLabel("7.50"), "7.5%"); assert.equal(rateLabel("12.25"), "12.25%");
});

test("VAT requires an owner-entered BIN; no BIN is ever defaulted", () => {
  assert.equal(computeInvoiceBilling(bl({ vatRate: "5" })).reason, "VAT_REQUIRES_BIN");
  assert.equal(computeInvoiceBilling(bl({ vatRate: "5", taxId: "   " })).reason, "VAT_REQUIRES_BIN");
  assert.equal(computeInvoiceBilling(bl({ vatRate: "0" })).valid, true);
  const ok = computeInvoiceBilling(bl({ vatRate: "5", taxId: "BIN-PLACEHOLDER-1" }));
  assert.equal(ok.valid, true); assert.equal(ok.calc.taxMinor, 500);
  assert.equal(computeInvoiceBilling(bl({ serviceRate: "31" })).reason, "INVALID_SERVICE_CHARGE_RATE");
});

test("payment: Cash leaves Paid/Due off; non-cash defaults Paid to the full total", () => {
  const cash = computeInvoiceBilling(bl());
  assert.equal(buildInvoicePdfData({ shop: { name: "S" }, lines: bl().lines, billing: cash, paymentMethod: "cash" }).totals.paid, null);
  const b = computeInvoiceBilling(bl({ paymentMethod: "bkash", serviceRate: "5" }));
  assert.equal(b.calc.paidMinor, 10500); assert.equal(b.calc.dueMinor, 0);
  const partial = computeInvoiceBilling(bl({ paymentMethod: "bkash", paid: "50" }));
  assert.equal(partial.calc.dueMinor, 5000);
  assert.deepEqual(PAYMENT_METHODS.map(m => m.en), ["Cash", "bKash", "Nagad", "Rocket", "Upay", "Bangla QR", "Card (Credit/Debit)", "Bank Transfer", "Other"]);
  for (const m of PAYMENT_METHODS) assert.match(m.bn, /[ঀ-৿]/);
});

test("PDF: Payment Method + Txn ID, Service Charge (x%), VAT (x%), BIN; Customer omitted when blank; title stays INVOICE", t => {
  const shop = { name: "Rahim Hotel", address: "Station Road, Jashore", phone: "01711-000000" };
  const billing = computeInvoiceBilling(bl({ paymentMethod: "bkash", serviceRate: "5", vatRate: "7.5", taxId: "BIN-TEST-000" }));
  const doc = createDraftMemoPdf({ ...buildInvoicePdfData({ shop: { ...shop, taxId: "BIN-TEST-000" }, invoiceNumber: "INV-000001", lines: bl().lines, billing, paymentMethod: "bkash", txnId: "9A8B7C6D", customerName: "  " }), draft: false });
  const out = text(doc); if (out === null) return t.skip("pdftotext unavailable");
  for (const s of ["INVOICE", "Service Charge (5%)", "VAT (7.5%)", "BIN: BIN-TEST-000", "Payment Method: bKash", "Txn ID: 9A8B7C6D", "BDT 5.00", "BDT 7.88", "BDT 112.88"]) assert.ok(out.includes(s), `${s}\n${out}`);
  assert.ok(!/Customer/.test(out), "blank customer -> no Customer line at all");
  assert.ok(!/Tax Invoice|Mushak/i.test(out));
  const plain = text(createDraftMemoPdf({ ...buildInvoicePdfData({ shop, lines: bl().lines, billing: computeInvoiceBilling(bl()), paymentMethod: "cash" }), draft: false }));
  assert.ok(!/VAT|BIN|Service Charge|Txn ID|Customer|Paid|Due/.test(plain), plain);
  assert.ok(plain.includes("Payment Method: Cash"));
});

test("continuation: Page x/y on every page, totals once on the last page", t => {
  const lines = Array.from({ length: 20 }, (_, i) => ({ name: "x", englishName: `Item ${i + 1}`, quantity: "1", unit: "pc", englishUnit: "pc", unitPrice: "10.00" }));
  const billing = computeInvoiceBilling({ lines, paymentMethod: "cash" });
  const doc = createDraftMemoPdf({ ...buildInvoicePdfData({ shop: { name: "Rahim Hotel", address: "Jashore", phone: "017" }, lines, billing, paymentMethod: "cash" }), allowContinuation: true });
  const n = doc.getNumberOfPages(); assert.ok(n >= 2);
  const out = text(doc); if (out === null) return t.skip("pdftotext unavailable");
  for (let i = 1; i <= n; i++) assert.ok(out.includes(`Page ${i}/${n}`), `Page ${i}/${n}`);
  assert.equal((out.match(/GRAND TOTAL/g) || []).length, 1);
  assert.ok(out.indexOf("GRAND TOTAL") > out.indexOf("Item 20"));
  assert.ok(!/Page 1\/1/.test(text(createDraftMemoPdf({ ...buildInvoicePdfData({ shop: { name: "S", address: "", phone: "" }, lines: lines.slice(0, 2), billing: computeInvoiceBilling({ lines: lines.slice(0, 2), paymentMethod: "cash" }), paymentMethod: "cash" }), allowContinuation: true }))));
});

test("pre-flight English check returns Bangla messages instead of ENGLISH_TEXT_REQUIRED", () => {
  const ok = findEnglishProblems({ shop: { name: "Rahim Hotel", address: "Jashore", phone: "017" }, lines: [{ englishName: "Rice", englishUnit: "plate" }] });
  assert.deepEqual(ok, []);
  const bad = findEnglishProblems({ shop: { name: "রহিম হোটেল", address: "যশোর", phone: "০১৭" }, customerName: "করিম", txnId: "টাকা", lines: [{ englishName: "", unit: "প্লেট" }, { englishName: "ভাত", englishUnit: "plate" }] });
  assert.ok(bad.length >= 7);
  for (const p of bad) { assert.match(p.message, /[ঀ-৿]/); assert.ok(!/ENGLISH_TEXT_REQUIRED/.test(p.message)); }
  assert.ok(bad.some(p => p.field === "line.0.english") && bad.some(p => p.field === "line.1.english") && bad.some(p => p.field === "shop.name"));
});

test("menu seeding copies the food catalogue (no live reference, no invented prices)", () => {
  let n = 0; const rows = seedRecordsFromPresets("w1", presets.FOOD_CATALOGUE, () => "id" + ++n);
  assert.equal(rows.length, presets.FOOD_CATALOGUE.length);
  rows[0].name = "changed"; assert.notEqual(presets.FOOD_CATALOGUE[0].name, "changed");
  assert.ok(rows.every(r => r.unitPrice === "" && r.needs_price && r.active && r.english_name && validateMenuItem(r).valid && !isOrderable(r)));
  assert.ok(isOrderable(normalizeMenuItem({ ...rows[0], unitPrice: "20" })));
  assert.equal(isOrderable({ ...normalizeMenuItem({ ...rows[0], unitPrice: "20" }), active: false }), false);
});

test("menu validation: English name required and must be English; price positive", () => {
  const item = { name: "নতুন", english_name: "New Dish", unit: "প্লেট", english_unit: "plate", unitPrice: "10" };
  assert.equal(validateMenuItem(item).valid, true);
  assert.equal(validateMenuItem({ ...item, english_name: "" }).reason, "ENGLISH_NAME_REQUIRED");
  assert.equal(validateMenuItem({ ...item, english_name: "নতুন" }).reason, "ENGLISH_NAME_NOT_ENGLISH");
  assert.equal(validateMenuItem({ ...item, english_unit: "" }).reason, "ENGLISH_UNIT_REQUIRED");
  assert.equal(validateMenuItem({ ...item, unitPrice: "0" }).reason, "INVALID_PRICE");
  assert.equal(validateMenuItem({ ...item, name: " " }).reason, "NAME_REQUIRED");
  assert.equal(presets.englishNameFor("সাদা ভাত", "food"), "Steamed Rice");
});

test("restore defaults re-adds deleted presets, re-activates, keeps prices and custom items", () => {
  let n = 0; const mk = () => "n" + ++n;
  const seeded = seedRecordsFromPresets("w1", presets.FOOD_CATALOGUE, mk);
  const custom = { id: "c1", workspace_id: "w1", name: "স্পেশাল", english_name: "Special", unit: "প্লেট", english_unit: "plate", unitPrice: "99", active: true };
  const edited = seeded.slice(1).map((r, i) => i === 0 ? { ...r, unitPrice: "25", needs_price: false, active: false, english_name: r.english_name, name: "ভাত (বদলানো)" } : r);
  const plan = planRestoreDefaults([custom, ...edited], presets.FOOD_CATALOGUE, "w1", mk);
  assert.equal(plan.length, 2); // 1 deleted preset re-added + 1 edited/deactivated preset reset
  const reset = plan.find(p => p.unitPrice === "25"); assert.equal(reset.active, true); assert.equal(reset.name, presets.FOOD_CATALOGUE[1].name);
  assert.ok(plan.some(p => p.preset_key === presets.FOOD_CATALOGUE[0].english_name && p.needs_price));
  assert.ok(!plan.some(p => p.id === "c1"));
});
