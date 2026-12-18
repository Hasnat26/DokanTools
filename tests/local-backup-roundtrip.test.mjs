import test from "node:test";
import assert from "node:assert/strict";
import { localFirstStore, saveLocalWorkspace } from "../src/lib/local-first-store.mjs";
import { createLocalInvoiceDraft } from "../src/lib/local-first-invoice.mjs";
import { syntheticLogoDataUrl } from "./fixtures/synthetic-logo.mjs";

let indexedDBFactory;
try { indexedDBFactory = (await import("fake-indexeddb")).indexedDB; } catch {}

test("v5 backup round-trip preserves currency, branding, invoice, inventory, sales, expense and customer amounts", { skip: !indexedDBFactory && "fake-indexeddb is not installed in this checkout" }, async () => {
  const indexedDB = indexedDBFactory;
  Object.defineProperty(globalThis, "indexedDB", { configurable: true, value: indexedDB });
  const sourceId = "backup-roundtrip-source";
  const sourceWorkspace = { id: sourceId, name: "Synthetic USD Shop", address: "Synthetic location", phone: "555-0100", currency: "USD", logo_data_url: syntheticLogoDataUrl(96, 64), map_url: "https://maps.google.com/?q=23.7806,90.4142", created_at: "2026-12-18T00:00:00.000Z", updated_at: "2026-12-18T00:00:00.000Z" };
  try {
    await saveLocalWorkspace(sourceWorkspace);
    await localFirstStore.createProductWithOpeningStock({ product: { id: "roundtrip-product", name: "Synthetic tea", unit: "box", unitPrice: "2.50" }, workspaceId: sourceId, quantity: "5", unitCostMinor: 100, currency: "USD" });
    const draft = createLocalInvoiceDraft({ workspaceId: sourceId, id: "roundtrip-draft", currency: "USD", shop: { name: "Synthetic USD Shop", logoDataUrl: sourceWorkspace.logo_data_url, mapUrl: sourceWorkspace.map_url }, customer: {}, lines: [{ name: "Synthetic tea", quantity: "1", unit: "box", unitPrice: "2.50", productId: "roundtrip-product", catalogUnitPrice: "2.50" }] });
    await localFirstStore.saveInvoice(draft, sourceId);
    await localFirstStore.saveCustomer({ id: "roundtrip-customer", name: "Synthetic customer", phone: "", balance_minor: 321, currency: "USD" }, sourceId);
    await localFirstStore.recordPurchaseReceipt({ id: "roundtrip-receipt", workspaceId: sourceId, currency: "USD", lines: [{ id: "roundtrip-receipt-line", productId: "roundtrip-product", quantity: "2", purchaseUnitCostMinor: 110 }] });
    await localFirstStore.recordCompletedSale({ id: "roundtrip-sale", workspaceId: sourceId, sourceDraftId: draft.id, currency: "USD", lines: [{ productId: "roundtrip-product", name: "Synthetic tea", unit: "box", quantity: "1", unitPrice: "2.50", catalogUnitPrice: "2.50" }] });
    await localFirstStore.recordOperatingExpense({ id: "roundtrip-expense", workspaceId: sourceId, currency: "USD", expenseDate: "2026-12-18", category: "supplies", description: "Synthetic expense", amountMinor: 75 });

    const backup = await localFirstStore.exportBackup(sourceWorkspace);
    assert.equal(backup.schemaVersion, 5);
    assert.equal(backup.workspace.currency, "USD");
    assert.equal(backup.workspace.logo_data_url, sourceWorkspace.logo_data_url);
    assert.equal(backup.workspace.map_url, sourceWorkspace.map_url);
    assert.equal(backup.data.invoices[0].shop.logo_data_url, sourceWorkspace.logo_data_url);
    assert.equal(backup.data.invoices[0].shop.map_url, sourceWorkspace.map_url);
    assert.equal(backup.data.invoices[0].total_minor, 250);
    assert.equal(backup.data.purchaseReceipts[0].purchaseTotalMinor, 220);
    assert.equal(backup.data.stockMovements.reduce((sum, row) => sum + row.valueDeltaMinor, 0), 617);
    assert.equal(backup.data.completedSales[0].total_minor, 250);
    assert.equal(backup.data.operatingExpenses[0].amount_minor, 75);
    assert.equal(backup.data.customers[0].balance_minor, 321);

    await new Promise(resolve => { const req = indexedDB.deleteDatabase("dokantools-local-first"); req.onsuccess = req.onerror = req.onblocked = resolve; });
    await saveLocalWorkspace(sourceWorkspace);
    await localFirstStore.restoreBackup(backup, sourceWorkspace, "replace");
    const restored = await localFirstStore.exportBackup(sourceWorkspace);
    assert.equal(restored.workspace.currency, "USD");
    assert.equal(restored.workspace.logo_data_url, sourceWorkspace.logo_data_url);
    assert.equal(restored.workspace.map_url, sourceWorkspace.map_url);
    assert.equal(restored.data.invoices[0].shop.logo_data_url, sourceWorkspace.logo_data_url);
    assert.equal(restored.data.invoices[0].shop.map_url, sourceWorkspace.map_url);
    for (const store of ["invoices", "products", "customers", "purchaseReceipts", "stockMovements", "completedSales", "operatingExpenses"]) {
      assert.equal(restored.data[store].length, backup.data[store].length, `${store} record count`);
      for (const record of restored.data[store]) assert.equal(record.workspace_id, sourceId, `${store} retains source workspace ownership`);
    }
    assert.equal(restored.data.invoices[0].total_minor, 250);
    assert.equal(restored.data.purchaseReceipts[0].purchaseTotalMinor, 220);
    assert.equal(restored.data.stockMovements.reduce((sum, row) => sum + row.valueDeltaMinor, 0), 617);
    assert.equal(restored.data.completedSales[0].total_minor, 250);
    assert.equal(restored.data.operatingExpenses[0].amount_minor, 75);
    assert.equal(restored.data.customers[0].balance_minor, 321);
    assert.ok([...restored.data.invoices, ...restored.data.products, ...restored.data.customers, ...restored.data.purchaseReceipts, ...restored.data.stockMovements, ...restored.data.completedSales, ...restored.data.operatingExpenses].every(row => row.currency === "USD"));
  } finally {
    await new Promise(resolve => { const req = indexedDB.deleteDatabase("dokantools-local-first"); req.onsuccess = req.onerror = req.onblocked = resolve; });
    delete globalThis.indexedDB;
  }
});
