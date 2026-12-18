import "fake-indexeddb/auto";
import test from "node:test";
import assert from "node:assert/strict";
import { getOrCreateLocalWorkspace, localFirstStore, invoiceSequenceOf } from "../src/lib/local-first-store.mjs";
import { seedRecordsFromPresets } from "../src/lib/menu.mjs";
const presets = await import("../src/lib/product-presets.ts");

const draft = (ws, id) => ({ id, workspace_id: ws.id, status: "draft", lines: [{ name: "x", quantity: "1", unit: "pc", unitPrice: "10" }], total_minor: 1000, customer: { name: "", phone: "" }, shop: { name: "S", address: "", phone: "" } });
const ws = await getOrCreateLocalWorkspace();

test("invoice numbers are sequential per shop, assigned once per draft, and stable on retry", async () => {
  await localFirstStore.saveInvoice(draft(ws, "a"), ws.id);
  await localFirstStore.saveInvoice(draft(ws, "b"), ws.id);
  const a1 = await localFirstStore.assignInvoiceNumber("a", ws.id);
  assert.deepEqual(a1, { number: "INV-000001", created: true });
  assert.deepEqual(await localFirstStore.assignInvoiceNumber("a", ws.id), { number: "INV-000001", created: false });
  assert.equal((await localFirstStore.assignInvoiceNumber("b", ws.id)).number, "INV-000002");
  assert.equal(await localFirstStore.getInvoiceCounter(ws.id), 2);
});

test("double-tap / concurrent calls never duplicate or skip numbers", async () => {
  await localFirstStore.saveInvoice(draft(ws, "c"), ws.id);
  const same = await Promise.all(Array.from({ length: 10 }, () => localFirstStore.assignInvoiceNumber("c", ws.id)));
  assert.equal(new Set(same.map(r => r.number)).size, 1);
  assert.equal(same.filter(r => r.created).length, 1);
  for (const id of ["d1", "d2", "d3", "d4", "d5"]) await localFirstStore.saveInvoice(draft(ws, id), ws.id);
  const many = await Promise.all(["d1", "d2", "d3", "d4", "d5"].map(id => localFirstStore.assignInvoiceNumber(id, ws.id)));
  const seqs = many.map(r => invoiceSequenceOf(r.number)).sort((x, y) => x - y);
  assert.deepEqual(seqs, [4, 5, 6, 7, 8]);
});

test("number survives editing the draft again and a reload (stored on the record), and is not reused after delete", async () => {
  await localFirstStore.saveInvoice({ ...draft(ws, "c"), total_minor: 2000 }, ws.id);
  assert.equal((await localFirstStore.getInvoice("c")).invoice_number, "INV-000003");
  await localFirstStore.deleteInvoice("c", ws.id);
  await localFirstStore.saveInvoice(draft(ws, "e"), ws.id);
  assert.equal((await localFirstStore.assignInvoiceNumber("e", ws.id)).number, "INV-000009");
});

test("counter is per shop (workspace) and rejects a foreign workspace", async () => {
  await assert.rejects(localFirstStore.assignInvoiceNumber("a", "other-ws"), /WORKSPACE_MISMATCH/);
  await assert.rejects(localFirstStore.assignInvoiceNumber("missing", ws.id), /LOCAL_RECORD_NOT_FOUND/);
  assert.equal(await localFirstStore.getInvoiceCounter("other-ws"), 0);
});

test("restoring a backup never lowers the counter and raises it to the highest restored number", async () => {
  const backup = { schemaVersion: 1, workspace: { ...ws }, data: { invoices: [{ ...draft(ws, "r1"), invoice_number: "INV-000050" }], products: [], customers: [] } };
  await localFirstStore.restoreBackup(backup, ws, "merge");
  assert.equal(await localFirstStore.getInvoiceCounter(ws.id), 50);
  await localFirstStore.restoreBackup({ ...backup, data: { ...backup.data, invoices: [{ ...draft(ws, "r2"), invoice_number: "INV-000003" }] } }, ws, "merge");
  assert.equal(await localFirstStore.getInvoiceCounter(ws.id), 50);
});

test("menu seeds once (second call is a no-op even after the owner deletes items); editing it leaves invoices untouched", async () => {
  const records = seedRecordsFromPresets(ws.id, presets.FOOD_CATALOGUE);
  assert.equal(await localFirstStore.seedMenuOnce(ws.id, records), true);
  assert.equal(await localFirstStore.seedMenuOnce(ws.id, seedRecordsFromPresets(ws.id, presets.FOOD_CATALOGUE)), false);
  let products = await localFirstStore.listProducts(ws.id);
  assert.equal(products.length, presets.FOOD_CATALOGUE.length);
  await localFirstStore.deleteProduct(products[0].id, ws.id);
  assert.equal(await localFirstStore.seedMenuOnce(ws.id, seedRecordsFromPresets(ws.id, presets.FOOD_CATALOGUE)), false);
  assert.equal((await localFirstStore.listProducts(ws.id)).length, presets.FOOD_CATALOGUE.length - 1);
  // snapshot: an invoice line copies the item; later menu edits cannot change it
  const item = products[1];
  await localFirstStore.saveInvoice({ ...draft(ws, "snap"), lines: [{ name: item.name, englishName: item.english_name, quantity: "1", unit: item.unit, unitPrice: "30.00" }] }, ws.id);
  await localFirstStore.updateProduct({ ...item, english_name: "Renamed", unitPrice: "99", needs_price: false }, ws.id);
  await localFirstStore.deleteProduct(item.id, ws.id);
  const inv = await localFirstStore.getInvoice("snap");
  assert.equal(inv.lines[0].englishName, item.english_name); assert.equal(inv.lines[0].unitPrice, "30.00");
});

test("unpriced seeded items are accepted only when flagged needs_price; ordinary products still need a price", async () => {
  await assert.rejects(localFirstStore.saveProduct({ id: "bad", workspace_id: ws.id, name: "n", unit: "u", unitPrice: "" }, ws.id), /INVALID_PRODUCT/);
  await assert.rejects(localFirstStore.saveProduct({ id: "bad2", workspace_id: ws.id, name: "n", unit: "u", unitPrice: "0" }, ws.id), /INVALID_PRODUCT/);
});
