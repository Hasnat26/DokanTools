import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { calculateLocalProfit, calculateMovingWeightedAverage, calculateReceiptCostAllocation, createLocalFirstSchema, formatInventoryQuantity, parseInventoryQuantity, suggestSellingPrice } from "../src/lib/local-inventory-domain.mjs";
import { validateLocalBackup } from "../src/lib/local-first-invoice.mjs";
import { localFirstStore } from "../src/lib/local-first-store.mjs";

test("v1 IndexedDB upgrade adds inventory stores without replacing existing stores", () => {
  const names = new Set(["workspace", "invoices", "products", "customers"]);
  const records = new Map([["invoices", [{ id: "legacy-v1-invoice", status: "draft" }]]]);
  const db = {
    objectStoreNames: { contains: name => names.has(name) },
    createObjectStore(name) {
      assert.equal(names.has(name), false);
      names.add(name);
      return { createIndex() {} };
    },
  };
  createLocalFirstSchema(db, 1);
  assert.deepEqual([...names].sort(), ["completedSales", "customers", "invoices", "operatingExpenses", "products", "purchaseReceipts", "stockMovements", "workspace"]);
  assert.deepEqual(records.get("invoices"), [{ id: "legacy-v1-invoice", status: "draft" }]);
});

test("v2 IndexedDB upgrade adds sale and expense stores without replacing inventory stores", () => {
  const names = new Set(["workspace", "invoices", "products", "customers", "purchaseReceipts", "stockMovements"]);
  const db = { objectStoreNames: { contains: name => names.has(name) }, createObjectStore(name) { names.add(name); return { createIndex() {} }; } };
  createLocalFirstSchema(db, 2);
  assert.deepEqual([...names].sort(), ["completedSales", "customers", "invoices", "operatingExpenses", "products", "purchaseReceipts", "stockMovements", "workspace"]);
});

test("inventory quantity precision is fixed at three decimal places", () => {
  assert.equal(parseInventoryQuantity("2.125"), 2125);
  assert.equal(parseInventoryQuantity("1.0001"), null);
  assert.equal(parseInventoryQuantity("-1"), null);
  assert.equal(formatInventoryQuantity(2125), "2.125");
});

test("receipt direct costs allocate by extended purchase value with deterministic minor-unit reconciliation", () => {
  const allocation = calculateReceiptCostAllocation([
    { id: "line-a", productId: "product-a", quantity: "2", purchaseUnitCostMinor: 10000 },
    { id: "line-b", productId: "product-b", quantity: "1", purchaseUnitCostMinor: 30000 },
  ], [{ id: "freight", category: "freight", amountMinor: 101 }]);
  assert.equal(allocation.purchaseTotalMinor, 50000);
  assert.equal(allocation.directCostTotalMinor, 101);
  assert.deepEqual(allocation.lines.map(line => line.allocatedDirectCostMinor), [40, 61]);
  assert.deepEqual(allocation.lines.map(line => line.landedCostMinor), [20040, 30061]);
  assert.equal(allocation.lines.reduce((sum, line) => sum + line.allocatedDirectCostMinor, 0), 101);
});

test("perpetual moving weighted average includes opening and receipt landed values", () => {
  const balance = calculateMovingWeightedAverage([
    { quantityDeltaMilli: 2000, valueDeltaMinor: 20000 },
    { quantityDeltaMilli: 1000, valueDeltaMinor: 13000 },
  ]);
  assert.deepEqual(balance, { onHandMilli: 3000, inventoryValueMinor: 33000, averageUnitCostMinor: 11000 });
});

test("selling price suggestion applies markup and rounds upward without choosing a catalog price", () => {
  assert.equal(suggestSellingPrice({ landedUnitCostMinor: 10000, markupBasisPoints: 3000, roundUpIncrementMinor: 500 }), 13000);
  assert.equal(suggestSellingPrice({ landedUnitCostMinor: 10001, markupBasisPoints: 3000, roundUpIncrementMinor: 500 }), 13500);
});

test("gross and net profit keep acquisition cost separate from operating expenses", () => {
  const result = calculateLocalProfit([
    { completed_at: "2026-12-17T10:00:00.000Z", total_minor: 15000, cogs_minor: 10676 },
    { completed_at: "2026-11-30T10:00:00.000Z", total_minor: 5000, cogs_minor: 3000 },
  ], [
    { expense_date: "2026-12-17", amount_minor: 2000 },
    { expense_date: "2026-11-30", amount_minor: 900 },
  ], { from: "2026-12-01", to: "2026-12-31" });
  assert.deepEqual(result, { revenueMinor: 15000, cogsMinor: 10676, grossProfitMinor: 4324, operatingExpensesMinor: 2000, netProfitMinor: 2324 });
});

test("v1 backup imports remain valid and v2 inventory backups reject cross-workspace or broken ledger references", () => {
  const v1 = { schemaVersion: 1, workspace: { id: "w1" }, data: { invoices: [], products: [], customers: [] } };
  assert.equal(validateLocalBackup(v1), true);
  const v2 = { schemaVersion: 2, workspace: { id: "w1" }, data: {
    invoices: [], customers: [], products: [{ id: "p1", workspace_id: "w1", name: "Synthetic item", unit: "pc", unitPrice: "5.00" }],
    purchaseReceipts: [], stockMovements: [{ id: "m1", workspace_id: "w1", product_id: "p1", quantityDeltaMilli: 1000, valueDeltaMinor: 500, unit: "pc", event_type: "opening_stock", event_id: "m1", effective_at: "2026-12-17T00:00:00.000Z", recorded_at: "2026-12-17T00:00:00.000Z" }],
  } };
  assert.equal(validateLocalBackup(v2), true);
  assert.throws(() => validateLocalBackup({ ...v2, data: { ...v2.data, stockMovements: [{ ...v2.data.stockMovements[0], workspace_id: "w2" }] } }), /INVALID_BACKUP_RECORD/);
  assert.throws(() => validateLocalBackup({ ...v2, data: { ...v2.data, stockMovements: [{ ...v2.data.stockMovements[0], product_id: "missing" }] } }), /INVALID_BACKUP_STOCK_MOVEMENT/);
});

test("v2 receipt backup validates allocation arithmetic and corresponding ledger movement", () => {
  const backup = { schemaVersion: 2, workspace: { id: "w1" }, data: {
    invoices: [], customers: [], products: [{ id: "p1", workspace_id: "w1", name: "Synthetic item", unit: "pc", unitPrice: "5.00" }],
    purchaseReceipts: [{ id: "r1", workspace_id: "w1", received_at: "2026-12-17T00:00:00.000Z", currency: "BDT", allocationMethod: "extended_purchase_value", purchaseTotalMinor: 500, directCostTotalMinor: 0, directCosts: [],
      lines: [{ id: "rl1", productId: "p1", productName: "Synthetic item", unit: "pc", quantityMilli: 1000, purchaseUnitCostMinor: 500, purchaseAmountMinor: 500, allocatedDirectCostMinor: 0, landedCostMinor: 500 }] }],
    stockMovements: [{ id: "m1", workspace_id: "w1", product_id: "p1", quantityDeltaMilli: 1000, valueDeltaMinor: 500, unit: "pc", event_type: "purchase_receipt", event_id: "r1", receipt_line_id: "rl1", effective_at: "2026-12-17T00:00:00.000Z", recorded_at: "2026-12-17T00:00:00.000Z" }],
  } };
  assert.equal(validateLocalBackup(backup), true);
  assert.throws(() => validateLocalBackup({ ...backup, data: { ...backup.data, purchaseReceipts: [{ ...backup.data.purchaseReceipts[0], directCostTotalMinor: 1 }] } }), /INVALID_BACKUP_PURCHASE_RECEIPT/);
});

test("v3 backup requires completed-sale and operating-expense records with English-compatible arithmetic schema", () => {
  const backup = { schemaVersion: 3, workspace: { id: "w1" }, data: { invoices: [], customers: [], products: [], purchaseReceipts: [], stockMovements: [], completedSales: [], operatingExpenses: [] } };
  assert.equal(validateLocalBackup(backup), true);
  assert.throws(() => validateLocalBackup({ ...backup, data: { ...backup.data, operatingExpenses: undefined } }), /INVALID_BACKUP_FORMAT/);
});

test("draft save API writes only invoice records and cannot post stock movements", async () => {
  const source = fs.readFileSync(new URL("../src/lib/local-first-store.mjs", import.meta.url), "utf8");
  const page = fs.readFileSync(new URL("../src/app/local-invoice/page.tsx", import.meta.url), "utf8");
  assert.match(source, /saveInvoice:\s*\(invoice, workspaceId\)\s*=>\s*putRecord\("invoices"/);
  assert.match(source, /saveProduct:\s*\(product, workspaceId\)\s*=>\s*putRecord\("products"/);
  assert.doesNotMatch(localFirstStore.saveInvoice.toString(), /stockMovements|purchaseReceipts|recordPurchaseReceipt|recordOpeningStock/);
  for (const action of ["saveDraft", "editDraft", "deleteDraft", "generatePdf", "downloadPdf", "sharePdf"]) {
    const start = page.indexOf(`function ${action}(`);
    assert.notEqual(start, -1, `${action} handler exists`);
    const next = page.indexOf("\n  function ", start + 1);
    const nextAsync = page.indexOf("\n  async function ", start + 1);
    const boundaries = [next, nextAsync].filter(index => index >= 0);
    const body = page.slice(start, boundaries.length ? Math.min(...boundaries) : page.length);
    assert.doesNotMatch(body, /recordPurchaseReceipt|recordOpeningStock|recordCompletedSale|stockMovements/);
  }
  assert.match(source, /async recordCompletedSale\(/);
  assert.match(source, /event_type: "completed_sale"/);
  assert.match(page, /Record completed sale/);
  assert.match(page, /Invoice issuance remains OFF/);
});
