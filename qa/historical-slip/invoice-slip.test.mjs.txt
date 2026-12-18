import "fake-indexeddb/auto";
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInvoicePdf, InvoiceOverflowError, NonEnglishTextError, PAPER_SIZES, MIN_SLIP_HEIGHT_MM } from "../src/lib/invoice-slip-pdf.mjs";
import { buildInvoicePdfData, computeInvoiceBilling } from "../src/lib/billing.mjs";
import { fitLogoSize, logoPlacement, normalizeLogoFile, validateStoredLogo, sanitizeWorkspaceLogo, logoMessageBn, LOGO_MAX_BYTES } from "../src/lib/shop-logo.mjs";
import { migrateWorkspace, workspaceFromBackup } from "../src/lib/workspace-settings.mjs";
import { getOrCreateLocalWorkspace, saveLocalWorkspace, localFirstStore } from "../src/lib/local-first-store.mjs";
import { syntheticLogoDataUrl, syntheticLogoPng } from "./fixtures/synthetic-logo.mjs";

const NAMES = ["Steamed Rice", "Beef Bhuna with Extra Gravy", "Special Hilsa Fish Curry with Mustard Paste and Green Chilli Family Platter", "Mineral Water 500 ml"];
const mkLines = n => Array.from({ length: n }, (_, i) => ({ name: NAMES[i % 4] + " " + i, englishName: NAMES[i % 4] + " " + i, quantity: String((i % 3) + 1), unit: "pc", englishUnit: "pc", unitPrice: String(20 + ((i * 17) % 90)) }));
const shop = { name: "Rahim Hotel", address: "Station Road, Jashore", phone: "01711-000000" };
function build(n, over = {}, input = {}) {
  const lines = mkLines(n);
  const billing = computeInvoiceBilling({ lines, discount: "", serviceRate: "0", vatRate: "0", taxId: "", paymentMethod: "cash", paid: "", ...input });
  assert.ok(billing.valid, billing.reason);
  return { data: { ...buildInvoicePdfData({ shop, invoiceNumber: "INV-000007", issuedAt: new Date("2026-12-11T08:35:00Z"), lines, billing, paymentMethod: "cash", ...over }) }, billing, lines };
}
const text = doc => {
  const dir = mkdtempSync(join(tmpdir(), "slip-")), file = join(dir, "i.pdf");
  writeFileSync(file, Buffer.from(doc.output("arraybuffer")));
  const r = spawnSync("pdftotext", ["-layout", file, "-"], { encoding: "utf8" });
  return r.error || r.status !== 0 ? null : r.stdout;
};
const mm = doc => ({ w: doc.internal.pageSize.getWidth(), h: doc.internal.pageSize.getHeight() });

test("80 mm slip: width 80, height from content (min 100 mm), exactly one page, grows with items", () => {
  const small = createInvoicePdf(build(1).data), big = createInvoicePdf(build(12).data);
  assert.equal(small.getNumberOfPages(), 1); assert.equal(big.getNumberOfPages(), 1);
  assert.ok(Math.abs(mm(small).w - 80) < 0.01 && Math.abs(mm(big).w - 80) < 0.01);
  assert.ok(mm(small).h >= MIN_SLIP_HEIGHT_MM - 0.01 && mm(small).h < 130, `small height ${mm(small).h}`);
  assert.ok(mm(big).h > mm(small).h + 40);
  assert.equal(small.invoiceLayout.bodySizePt, 7.5);
});

test("30 long-named items on 80 mm and 58 mm are ONE page with nothing clipped", t => {
  for (const paper of ["slip80", "slip58"]) {
    const { data, lines } = build(30, {}, { serviceRate: "10" });
    const doc = createInvoicePdf({ ...data, allowContinuation: true }, { paper });
    assert.equal(doc.getNumberOfPages(), 1, paper);
    assert.ok(Math.abs(mm(doc).w - PAPER_SIZES[paper].width) < 0.01);
    const out = text(doc);
    if (out === null) { t.diagnostic("pdftotext unavailable"); continue; }
    assert.ok(!/Page \d+\/\d+/.test(out), "no Page x/y on the local path");
    assert.equal((out.match(/GRAND TOTAL/g) || []).length, 1);
    assert.ok(out.includes(lines[29].englishName.split(" ").at(-1)), "last item present");
    for (const s of ["Subtotal", "Service Charge (10%)", "Payment Method: Cash", "Thank you", "computer-generated invoice", "DRAFT - NOT AN ISSUED INVOICE"]) assert.ok(out.includes(s), `${paper} missing ${s}`);
  }
});

test("58 mm slip stacks description above Qty/Rate/Amount; A6 stays one page and overflows loudly with a code", () => {
  const doc = createInvoicePdf(build(8).data, { paper: "slip58" });
  assert.equal(doc.getNumberOfPages(), 1); assert.equal(doc.invoiceLayout.bodySizePt, 7);
  const a6 = createInvoicePdf(build(6).data, { paper: "a6" });
  assert.equal(a6.getNumberOfPages(), 1); assert.ok(Math.abs(mm(a6).w - 105) < 0.02 && Math.abs(mm(a6).h - 148) < 0.02);
  assert.throws(() => createInvoicePdf({ ...build(40).data, allowContinuation: true }, { paper: "a6" }), e => e instanceof InvoiceOverflowError && e.code === "A6_OVERFLOW");
});

test("unknown paper falls back to the 80 mm slip; Bangla text is still rejected", () => {
  assert.ok(Math.abs(mm(createInvoicePdf(build(2).data, { paper: "bogus" })).w - 80) < 0.01);
  const { data } = build(1);
  assert.throws(() => createInvoicePdf({ ...data, shop: { ...data.shop, name: "রহিম" } }), NonEnglishTextError);
});

test("slip content: header fields, optional rows appear only when given, draft footer follows data.draft", t => {
  const full = text(createInvoicePdf({ ...build(2, { customerName: "Mr. Karim", txnId: "TXN123" }).data, invoice: { number: "INV-000007", issuedAt: new Date("2026-12-11T08:35:00Z"), table: "T-5", customer: "Mr. Karim" }, payment: { method: "bKash", txnId: "TXN123" } }));
  const plain = text(createInvoicePdf({ ...build(2).data, draft: false }));
  if (full === null) return t.skip("pdftotext unavailable");
  for (const s of ["Rahim Hotel", "Station Road, Jashore", "Tel: 01711-000000", "INVOICE", "INV-000007", "11 Dec 2026", "14:35", "T-5", "Mr. Karim", "Description", "Qty", "Rate", "Amount", "Txn ID: TXN123", "Payment Method: bKash"]) assert.ok(full.includes(s), s);
  assert.ok(!/Customer|Table|Txn ID|DRAFT|VAT|BIN|Discount|Service Charge/.test(plain), "optional lines absent:\n" + plain);
});

test("totals printed match integer billing math (hand-checked case)", t => {
  const lines = [{ name: "A", englishName: "Item A", quantity: "2", unit: "pc", englishUnit: "pc", unitPrice: "37.00" }, { name: "B", englishName: "Item B", quantity: "3", unit: "pc", englishUnit: "pc", unitPrice: "54.00" }];
  const billing = computeInvoiceBilling({ lines, discount: "10", serviceRate: "5", vatRate: "0", taxId: "", paymentMethod: "cash", paid: "" });
  // subtotal 74+162=236.00; base 226.00; service 5% = 11.30; grand 237.30
  assert.deepEqual([billing.calc.subtotalMinor, billing.calc.serviceChargeMinor, billing.calc.grandTotalMinor], [23600, 1130, 23730]);
  const out = text(createInvoicePdf(buildInvoicePdfData({ shop, invoiceNumber: "INV-000001", lines, billing, paymentMethod: "cash" })));
  if (out === null) return t.skip("pdftotext unavailable");
  for (const s of ["BDT 236.00", "- BDT 10.00", "BDT 11.30", "BDT 237.30"]) assert.ok(out.includes(s), s);
});

// ---------------- logo
test("logo prints automatically when passed, centred at top, aspect preserved; no placeholder without it", () => {
  const logo = syntheticLogoDataUrl(256, 128);
  const withLogo = createInvoicePdf(build(2, { logoDataUrl: logo }).data), without = createInvoicePdf(build(2).data);
  assert.ok(mm(withLogo).h > mm(without).h + 10, "logo adds height above the shop name");
  const raw = Buffer.from(withLogo.output("arraybuffer")).toString("latin1");
  assert.match(raw, /\/Subtype\s*\/Image/); assert.ok(!/\/Subtype\s*\/Image/.test(Buffer.from(without.output("arraybuffer")).toString("latin1")), "no image object without a logo");
});

test("logo placement: 14 mm tall, width <= 50% of content, ratio kept (never stretched)", () => {
  const sq = logoPlacement(200, 200, 72); assert.deepEqual([sq.height, sq.width], [14, 14]);
  const wide = logoPlacement(256, 64, 72); assert.equal(wide.width, 36); assert.ok(Math.abs(wide.width / wide.height - 4) < 1e-9); assert.ok(wide.height < 14);
  const tall = logoPlacement(64, 256, 50); assert.equal(tall.height, 14); assert.ok(Math.abs(tall.width / tall.height - 0.25) < 1e-9);
  for (const [w, h, c] of [[256, 128, 72], [100, 300, 50], [300, 100, 93]]) { const p = logoPlacement(w, h, c); assert.ok(p.width <= c * 0.5 + 1e-9); assert.ok(Math.abs(p.width / p.height - w / h) < 1e-9); assert.ok(p.height <= 16); }
  assert.throws(() => logoPlacement(0, 10, 72));
});

test("fitLogoSize scales down only, keeps ratio, longest side <= 256", () => {
  assert.deepEqual(fitLogoSize(1024, 512), { width: 256, height: 128 });
  assert.deepEqual(fitLogoSize(100, 80), { width: 100, height: 80 });
  const p = fitLogoSize(3000, 4000); assert.equal(p.height, 256); assert.equal(p.width, 192);
});

test("stored logo validation: PNG only, <= 64 KB, <= 256 px, >= 32 px (validateShopLogoFile limits)", () => {
  assert.equal(validateStoredLogo(syntheticLogoDataUrl(200, 100)).ok, true);
  assert.equal(validateStoredLogo("data:image/jpeg;base64,AAAA").reason, "INVALID_STORED_LOGO");
  assert.equal(validateStoredLogo("").reason, "INVALID_STORED_LOGO");
  assert.equal(validateStoredLogo(syntheticLogoDataUrl(300, 100)).reason, "INVALID_STORED_LOGO");
  assert.equal(validateStoredLogo(syntheticLogoDataUrl(20, 20)).reason, "TOO_SMALL");
  const noisy = syntheticLogoPng(256, 256, { noise: 1 }); assert.ok(noisy.length > LOGO_MAX_BYTES);
  assert.equal(validateStoredLogo("data:image/png;base64," + noisy.toString("base64")).reason, "TOO_LARGE_AFTER_SCALING");
});

test("normalizeLogoFile: type/size gate, retries smaller sides until <= 64 KB, Bangla reasons", async () => {
  const sides = [];
  const io = { decode: async () => ({ width: 1200, height: 600 }), render: async (_img, w, h) => { sides.push(Math.max(w, h)); return w >= 250 ? "data:image/png;base64," + syntheticLogoPng(w, h, { noise: 1 }).toString("base64") : syntheticLogoDataUrl(w, h); } };
  const ok = await normalizeLogoFile({ type: "image/jpeg", size: 400000 }, io);
  assert.equal(ok.ok, true); assert.deepEqual(sides, [256, 192]); assert.equal(ok.width, 192); assert.equal(ok.height, 96); assert.ok(ok.bytes <= LOGO_MAX_BYTES);
  assert.equal((await normalizeLogoFile({ type: "image/gif", size: 10 }, io)).reason, "UNSUPPORTED_TYPE");
  assert.equal((await normalizeLogoFile({ type: "image/png", size: 50 * 1024 * 1024 }, io)).reason, "INPUT_TOO_LARGE");
  assert.equal((await normalizeLogoFile({ type: "image/png", size: 10 }, { ...io, decode: async () => { throw new Error("x"); } })).reason, "DECODE_FAILED");
  assert.equal((await normalizeLogoFile({ type: "image/png", size: 10 }, { ...io, decode: async () => ({ width: 20, height: 20 }), render: async (_i, w, h) => syntheticLogoDataUrl(w, h) })).reason, "TOO_SMALL");
  const hopeless = await normalizeLogoFile({ type: "image/png", size: 10 }, { decode: async () => ({ width: 800, height: 800 }), render: async (_i, w, h) => "data:image/png;base64," + syntheticLogoPng(256, 256, { noise: 1 }).toString("base64") });
  assert.equal(hopeless.reason, "TOO_LARGE_AFTER_SCALING");
  for (const r of ["UNSUPPORTED_TYPE", "INPUT_TOO_LARGE", "DECODE_FAILED", "TOO_SMALL", "TOO_LARGE_AFTER_SCALING"]) assert.match(logoMessageBn(r), /[ঀ-৿]/);
});

// ---------------- storage / backup / restore / migration
test("migrateWorkspace is additive and idempotent: no existing field is lost", () => {
  const old = { id: "w1", name: "My shop", address: "A", phone: "1", tax_id: "B", service_default: "5", created_at: "c", updated_at: "u" };
  const m = migrateWorkspace(old);
  assert.deepEqual({ ...m, paper_size: undefined, settings_version: undefined }, { ...old, paper_size: undefined, settings_version: undefined });
  assert.equal(m.paper_size, "slip80"); assert.equal(m.settings_version, 3);
  assert.equal(migrateWorkspace(m), m);
  assert.equal(migrateWorkspace({ ...old, paper_size: "bogus" }).paper_size, "slip80");
  const bad = migrateWorkspace({ ...old, logo_data_url: "data:image/png;base64,AAAA" });
  assert.ok(!("logo_data_url" in bad)); assert.equal(sanitizeWorkspaceLogo({ id: "x" }).id, "x");
});

test("IndexedDB: logo + paper survive save/reload, are exported in the backup and restored; older backups never wipe the logo", async () => {
  const ws = await getOrCreateLocalWorkspace();
  assert.equal(ws.paper_size, "slip80"); assert.equal(ws.settings_version, 3);
  const logo = syntheticLogoDataUrl(200, 100);
  await saveLocalWorkspace({ ...ws, name: "Rahim Hotel", logo_data_url: logo, paper_size: "slip58" });
  const again = await getOrCreateLocalWorkspace();
  assert.equal(again.logo_data_url, logo); assert.equal(again.paper_size, "slip58"); assert.equal(again.name, "Rahim Hotel");
  const backup = await localFirstStore.exportBackup(again);
  assert.equal(backup.workspace.logo_data_url, logo); assert.equal(backup.workspace.paper_size, "slip58"); assert.equal(backup.schemaVersion, 1);
  // replace: remove logo locally, then restore the backup -> logo returns
  await saveLocalWorkspace({ ...again, logo_data_url: undefined });
  assert.equal((await getOrCreateLocalWorkspace()).logo_data_url, undefined);
  await localFirstStore.restoreBackup({ ...backup, workspace: { ...backup.workspace, updated_at: "2999-01-01T00:00:00.000Z" } }, again, "replace");
  const restored = await getOrCreateLocalWorkspace();
  assert.equal(restored.logo_data_url, logo); assert.equal(restored.paper_size, "slip58");
  // an old (pre-v3) backup merged over a workspace that has a logo keeps the local logo and paper size
  const legacy = { ...backup, workspace: { id: backup.workspace.id, name: "Old name", address: "", phone: "", created_at: "2020-01-01T00:00:00.000Z", updated_at: "2999-06-01T00:00:00.000Z" } };
  await localFirstStore.restoreBackup(legacy, restored, "merge");
  const merged = await getOrCreateLocalWorkspace();
  assert.equal(merged.name, "Old name"); assert.equal(merged.logo_data_url, logo); assert.equal(merged.paper_size, "slip58");
  // a tampered backup with an oversized/invalid logo is dropped, the rest restores
  const evil = { ...backup, workspace: { ...backup.workspace, logo_data_url: "data:image/png;base64,AAAA", updated_at: "2999-12-01T00:00:00.000Z" } };
  await localFirstStore.restoreBackup(evil, merged, "replace");
  assert.equal((await getOrCreateLocalWorkspace()).logo_data_url, undefined);
  assert.equal(workspaceFromBackup({ id: "z", name: "n" }, { logo_data_url: logo, paper_size: "a6" }, "w", "merge").paper_size, "a6");
});

test("local page passes the stored logo and paper to the slip generator; no continuation on the local path", () => {
  const page = readFileSync("src/app/local-invoice/page.tsx", "utf8");
  assert.match(page, /buildInvoicePdfData\(.*qrDataUrl, logoDataUrl \}\)/);
  assert.match(page, /createInvoicePdf\(data, \{ paper \}\)/);
  assert.ok(!/allowContinuation|Page x\/y|createDraftMemoPdf/.test(page), "local page must not use the continuation/legacy generator");
  assert.match(page, /type="file"[^>]*accept="image\/png,image\/jpeg,image\/webp"/);
});
