import test from "node:test";
import assert from "node:assert/strict";
import { localFirstStore, saveLocalWorkspace } from "../src/lib/local-first-store.mjs";
import { calculateLocalInvoice, createLocalInvoiceDraft, validateLocalBackup } from "../src/lib/local-first-invoice.mjs";
import { currencyMinorFactor, formatLocalCurrency } from "../src/lib/local-currency.mjs";
import { validateGoogleMapsUrl } from "../src/lib/shop-branding.mjs";
import { createDraftMemoPdf } from "../src/lib/draft-memo-pdf.mjs";
import { syntheticLogoDataUrl } from "./fixtures/synthetic-logo.mjs";

let indexedDBFactory;
try { indexedDBFactory = (await import("fake-indexeddb")).indexedDB; } catch {}

test("Quick Invoice totals retain BDT, INR, USD and EUR precision", () => {
  for (const currency of ["BDT", "INR", "USD", "EUR"]) {
    const result = calculateLocalInvoice([{ name: "Synthetic item", quantity: "2", unitPrice: "12.34" }], currency);
    assert.equal(result.valid, true, currency);
    assert.equal(result.totalMinor, Math.round(24.68 * currencyMinorFactor(currency)), currency);
    assert.match(formatLocalCurrency(result.totalMinor, currency), new RegExp(currency));
  }
});

test("shop Maps links are validated and no location is inferred", () => {
  assert.equal(validateGoogleMapsUrl("https://maps.google.com/?q=23.7806,90.4142"), "https://maps.google.com/?q=23.7806,90.4142");
  assert.equal(validateGoogleMapsUrl(""), null);
  assert.equal(validateGoogleMapsUrl("https://example.com/location"), null);
  assert.equal(validateGoogleMapsUrl("javascript:alert(1)"), null);
});

test("branded A6 PDF includes optional customer, logo, provided location QR and draft status", async () => {
  const QRCode = (await import("qrcode")).default;
  const mapUrl = "https://maps.google.com/?q=23.7806,90.4142";
  const logoDataUrl = syntheticLogoDataUrl(96, 64);
  const qrDataUrl = await QRCode.toDataURL(mapUrl, { width: 260, margin: 2 });
  const pdf = createDraftMemoPdf({
    currency: "EUR", shop: { name: "Synthetic Shop", address: "Synthetic Street", phone: "555-0100", mapUrl },
    customer: { name: "Synthetic Customer", phone: "555-0101" },
    lines: [{ name: "Tea", quantity: "2", unit: "Box", unitPrice: "EUR 12.34", lineTotal: "EUR 24.68" }],
    totals: { subtotal: "EUR 24.68", discount: null, tax: null, taxLabel: null, grandTotal: "EUR 24.68", paid: null, due: null },
    logoDataUrl, qrDataUrl,
  });
  const page = pdf.internal.pageSize;
  assert.ok(Math.abs(page.getWidth() - 105) < 0.02);
  assert.ok(Math.abs(page.getHeight() - 148) < 0.02);
  assert.equal(pdf.getNumberOfPages(), 1);
  assert.equal(Buffer.from(pdf.output("arraybuffer")).subarray(0, 5).toString(), "%PDF-");
});

test("draft save preserves stock ledger and branded backup data without issuing", { skip: !indexedDBFactory && "fake-indexeddb is not installed in this checkout" }, async () => {
  Object.defineProperty(globalThis, "indexedDB", { configurable: true, value: indexedDBFactory });
  const deleteDatabase = () => new Promise(resolve => {
    const request = indexedDBFactory.deleteDatabase("dokantools-local-first");
    request.onsuccess = request.onerror = request.onblocked = resolve;
  });
  await deleteDatabase();
  const workspace = {
    id: "phase-a-synthetic-workspace", name: "Synthetic Quick Shop", address: "Test Street", phone: "555-0100", currency: "BDT",
    logo_data_url: syntheticLogoDataUrl(96, 64), map_url: "https://maps.google.com/?q=23.7806,90.4142",
  };
  try {
    await saveLocalWorkspace(workspace);
    await localFirstStore.saveProduct({ id: "phase-a-tracked-item", workspace_id: workspace.id, name: "Synthetic tea", unit: "Box", unitPrice: "160.00", currency: "BDT", stock_tracking: true }, workspace.id);
    await localFirstStore.recordOpeningStock({ workspaceId: workspace.id, productId: "phase-a-tracked-item", quantity: "3", unitCostMinor: 10000, currency: "BDT" });
    const before = await localFirstStore.listStockMovements(workspace.id);
    const invoice = createLocalInvoiceDraft({
      workspaceId: workspace.id, id: "phase-a-draft", currency: "BDT",
      shop: { name: workspace.name, address: workspace.address, phone: workspace.phone, logoDataUrl: workspace.logo_data_url, mapUrl: workspace.map_url },
      customer: { name: "Synthetic Customer", phone: "" },
      optional: { orderType: "Takeaway", counterReference: "POS-01", discount: "5.00", discountMinor: 500, serviceCharge: "0.00", serviceChargeMinor: 0, vatRate: "5", vatInclusive: false, paymentMethod: "Cash", paid: "100.00", paidMinor: 10000 },
      lines: [{ name: "Synthetic tea", quantity: "1", unit: "Box", unitPrice: "160.00", productId: "phase-a-tracked-item", catalogUnitPrice: "160.00" }],
    });
    await localFirstStore.saveInvoice(invoice, workspace.id);
    const after = await localFirstStore.listStockMovements(workspace.id);
    assert.deepEqual(after, before, "saving a draft does not create a stock movement");
    assert.equal((await localFirstStore.listCompletedSales(workspace.id)).length, 0);
    assert.equal((await localFirstStore.getInvoice(invoice.id)).status, "draft");
    assert.equal((await localFirstStore.getInvoice(invoice.id)).invoice_issued, undefined);

    const backup = await localFirstStore.exportBackup(workspace);
    assert.equal(validateLocalBackup(backup), true);
    assert.equal(backup.workspace.logo_data_url, workspace.logo_data_url);
    assert.equal(backup.workspace.map_url, workspace.map_url);
    assert.equal(backup.data.invoices[0].shop.logo_data_url, workspace.logo_data_url);
    assert.equal(backup.data.invoices[0].shop.map_url, workspace.map_url);
    assert.equal(backup.data.invoices[0].optional.orderType, "Takeaway");
    assert.equal(backup.data.invoices[0].optional.discountMinor, 500);

    await deleteDatabase();
    await saveLocalWorkspace({ ...workspace, name: "My shop", address: "", phone: "", logo_data_url: "", map_url: "" });
    await localFirstStore.restoreBackup(backup, workspace, "merge");
    const restored = await localFirstStore.exportBackup(workspace);
    assert.equal(restored.workspace.currency, "BDT");
    assert.equal(restored.workspace.logo_data_url, workspace.logo_data_url);
    assert.equal(restored.workspace.map_url, workspace.map_url);
    assert.equal((await localFirstStore.getInvoice(invoice.id)).optional.counterReference, "POS-01");
    const restoredMovements = await localFirstStore.listStockMovements(workspace.id);
    assert.equal(restoredMovements.length, before.length);
    assert.equal(restoredMovements[0].quantityDeltaMilli, before[0].quantityDeltaMilli);
    assert.equal(restoredMovements[0].valueDeltaMinor, before[0].valueDeltaMinor);
    assert.equal((await localFirstStore.listCompletedSales(workspace.id)).length, 0);

    await saveLocalWorkspace({ ...workspace, name: "Newer user shop", address: "Newer address", logo_data_url: "", map_url: "" });
    await localFirstStore.restoreBackup(backup, workspace, "merge");
    const keptNewerProfile = await localFirstStore.exportBackup(workspace);
    assert.equal(keptNewerProfile.workspace.name, "Newer user shop");
    assert.equal(keptNewerProfile.workspace.address, "Newer address");
  } finally { await deleteDatabase(); }
});

test("untracked catalog products reject stock ledger operations", { skip: !indexedDBFactory && "fake-indexeddb is not installed in this checkout" }, async () => {
  Object.defineProperty(globalThis, "indexedDB", { configurable: true, value: indexedDBFactory });
  const workspace = { id: "phase-a-untracked-workspace", name: "Synthetic Shop", currency: "BDT" };
  try {
    await saveLocalWorkspace(workspace);
    await localFirstStore.saveProduct({ id: "phase-a-untracked-product", workspace_id: workspace.id, name: "Synthetic service", unit: "Hour", unitPrice: "25.00", currency: "BDT", stock_tracking: false }, workspace.id);
    await assert.rejects(localFirstStore.recordOpeningStock({ workspaceId: workspace.id, productId: "phase-a-untracked-product", quantity: "1", unitCostMinor: 100, currency: "BDT" }), /PRODUCT_STOCK_TRACKING_DISABLED/);
    await assert.rejects(localFirstStore.recordPurchaseReceipt({ workspaceId: workspace.id, currency: "BDT", lines: [{ id: "phase-a-untracked-line", productId: "phase-a-untracked-product", quantity: "1", purchaseUnitCostMinor: 100 }] }), /PRODUCT_STOCK_TRACKING_DISABLED/);
    assert.equal((await localFirstStore.listStockMovements(workspace.id)).length, 0);
  } finally {
    await new Promise(resolve => { const request = indexedDBFactory.deleteDatabase("dokantools-local-first"); request.onsuccess = request.onerror = request.onblocked = resolve; });
  }
});

test("duplicate draft writes are idempotent by draft ID and workspace-scoped", { skip: !indexedDBFactory && "fake-indexeddb is not installed in this checkout" }, async () => {
  Object.defineProperty(globalThis, "indexedDB", { configurable: true, value: indexedDBFactory });
  const workspaceA = { id: "phase-a-isolation-a", name: "Synthetic A", currency: "BDT" };
  const workspaceB = { id: "phase-a-isolation-b", name: "Synthetic B", currency: "BDT" };
  const removeDb = () => new Promise(resolve => { const request = indexedDBFactory.deleteDatabase("dokantools-local-first"); request.onsuccess = request.onerror = request.onblocked = resolve; });
  try {
    await removeDb();
    await saveLocalWorkspace(workspaceA);
    await saveLocalWorkspace(workspaceB);
    const draftA = createLocalInvoiceDraft({ workspaceId: workspaceA.id, id: "same-draft-id-a", currency: "BDT", shop: { name: workspaceA.name }, customer: {}, lines: [{ name: "Synthetic item A", quantity: "1", unit: "Piece", unitPrice: "10.00" }] });
    const draftB = createLocalInvoiceDraft({ workspaceId: workspaceB.id, id: "same-draft-id-b", currency: "BDT", shop: { name: workspaceB.name }, customer: {}, lines: [{ name: "Synthetic item B", quantity: "1", unit: "Piece", unitPrice: "20.00" }] });
    await localFirstStore.saveInvoice(draftA, workspaceA.id);
    await localFirstStore.saveInvoice({ ...draftA, customer: { name: "Updated synthetic customer", phone: "" } }, workspaceA.id);
    await localFirstStore.saveInvoice(draftB, workspaceB.id);
    const rowsA = await localFirstStore.listInvoices(workspaceA.id);
    assert.equal(rowsA.length, 1, "repeat save updates the draft instead of creating a duplicate");
    assert.equal(rowsA[0].revision, 2);
    assert.equal((await localFirstStore.listInvoices(workspaceB.id)).length, 1);
    await assert.rejects(localFirstStore.deleteInvoice(draftA.id, workspaceB.id), /WORKSPACE_MISMATCH/);
    assert.equal((await localFirstStore.listInvoices(workspaceA.id)).length, 1);
    assert.equal((await localFirstStore.listStockMovements(workspaceA.id)).length, 0);
    assert.equal(await localFirstStore.deleteInvoice(draftA.id, workspaceA.id), true);
    assert.equal((await localFirstStore.listInvoices(workspaceA.id)).length, 0);
    assert.equal((await localFirstStore.listInvoices(workspaceB.id))[0].id, draftB.id);
  } finally { await removeDb(); }
});

test("invalid backup imports preserve local data and interrupted restore rolls back and recovers", { skip: !indexedDBFactory && "fake-indexeddb is not installed in this checkout" }, async () => {
  Object.defineProperty(globalThis, "indexedDB", { configurable: true, value: indexedDBFactory });
  const workspace = { id: "phase-a-restore-atomic", name: "Original synthetic shop", currency: "BDT" };
  const removeDb = () => new Promise(resolve => { const request = indexedDBFactory.deleteDatabase("dokantools-local-first"); request.onsuccess = request.onerror = request.onblocked = resolve; });
  try {
    await removeDb();
    await saveLocalWorkspace(workspace);
    await localFirstStore.saveProduct({ id: "phase-a-restore-product", workspace_id: workspace.id, name: "Synthetic item", unit: "Piece", unitPrice: "10.00", currency: "BDT", stock_tracking: true }, workspace.id);
    await localFirstStore.recordOpeningStock({ id: "phase-a-restore-opening", workspaceId: workspace.id, productId: "phase-a-restore-product", quantity: "2", unitCostMinor: 500, currency: "BDT" });
    const backup = await localFirstStore.exportBackup(workspace);

    const invalid = structuredClone(backup);
    invalid.workspace.map_url = "javascript:alert(1)";
    await assert.rejects(localFirstStore.restoreBackup(invalid, workspace, "replace"), /INVALID_BACKUP_FORMAT/);
    assert.equal((await localFirstStore.exportBackup(workspace)).workspace.name, workspace.name);
    assert.equal((await localFirstStore.listStockMovements(workspace.id)).length, 1);

    const interrupted = structuredClone(backup);
    interrupted.workspace.name = "Must roll back synthetic name";
    interrupted.data.stockMovements[0].valueDeltaMinor += 1;
    await assert.rejects(localFirstStore.restoreBackup(interrupted, workspace, "replace"), /BACKUP_IMMUTABLE_RECORD_CONFLICT/);
    const afterRollback = await localFirstStore.exportBackup(workspace);
    assert.equal(afterRollback.workspace.name, workspace.name, "workspace write rolled back with the interrupted restore");
    assert.equal(afterRollback.data.stockMovements[0].valueDeltaMinor, backup.data.stockMovements[0].valueDeltaMinor);

    backup.workspace.name = "Recovered synthetic shop";
    await localFirstStore.restoreBackup(backup, workspace, "replace");
    assert.equal((await localFirstStore.exportBackup(workspace)).workspace.name, "Recovered synthetic shop");
    assert.equal((await localFirstStore.listStockMovements(workspace.id)).length, 1);
  } finally { await removeDb(); }
});
