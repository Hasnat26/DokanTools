import test from "node:test";
import { assertLocalWorkspaceOwnership } from "../src/lib/local-first-store.mjs";
import assert from "node:assert/strict";
import {
  makeHistoricalBillingAdjustedBackup,
  makeHistoricalV1AdditiveBackup,
} from "./fixtures/historical-backup-fixtures.mjs";
import {
  calculateLocalInvoice,
  createLocalInvoiceDraft,
  formatLocalBDT,
  invoiceContentFingerprint,
  shouldApplyBackupRecord,
  validateLocalBackup,
  validateLocalUnitPrice,
} from "../src/lib/local-first-invoice.mjs";

test("local invoice calculates integer minor units with quantity precision", () => {
  const result = calculateLocalInvoice([
    { name: "Rice", quantity: "2.5", unitPrice: "45.20" },
    { name: "Oil", quantity: "1", unitPrice: "120" },
  ]);
  assert.deepEqual(result, {
    valid: true, reason: null, lineTotalsMinor: [11300, 12000], totalMinor: 23300,
  });
  assert.equal(formatLocalBDT(result.totalMinor), "233.00");
});

test("local invoice rejects invalid and zero values", () => {
  assert.equal(calculateLocalInvoice([]).reason, "EMPTY_INVOICE");
  assert.equal(calculateLocalInvoice([{ name: "X", quantity: "0", unitPrice: "10" }]).reason, "INVALID_LINE");
  assert.equal(calculateLocalInvoice([{ name: "X", quantity: "1", unitPrice: "1.001" }]).reason, "INVALID_LINE");
  assert.equal(calculateLocalInvoice([{ name: "X", quantity: "1.0011", unitPrice: "10" }]).reason, "INVALID_QUANTITY");
});

test("currency formatting and invoice arithmetic use ISO currency precision", async () => {
  const { LOCAL_CURRENCIES, formatLocalCurrency, parseCurrencyMinor, currencyFractionDigits } = await import("../src/lib/local-currency.mjs");
  assert.deepEqual(LOCAL_CURRENCIES, ["BDT", "INR", "PKR", "USD", "EUR", "GBP", "AED", "SAR", "CAD", "AUD", "JPY", "KWD"]);
  assert.equal(currencyFractionDigits("JPY"), 0);
  assert.equal(currencyFractionDigits("BDT"), 2);
  assert.equal(currencyFractionDigits("KWD"), 3);
  assert.equal(parseCurrencyMinor("123", "JPY"), 123);
  assert.equal(parseCurrencyMinor("1.23", "JPY"), null);
  assert.equal(parseCurrencyMinor("1.234", "KWD"), 1234);
  assert.equal(parseCurrencyMinor("1.234", "BDT"), null);
  assert.equal(formatLocalCurrency(123, "JPY"), "JPY 123");
  assert.match(formatLocalCurrency(1234, "KWD"), /KWD.*1\.234/);
  assert.equal(calculateLocalInvoice([{ name: "Demo", quantity: "1", unitPrice: "1.234" }], "KWD").totalMinor, 1234);
  assert.equal(calculateLocalInvoice([{ name: "Demo", quantity: "1", unitPrice: "1.23" }], "JPY").valid, false);
});

test("draft is local, total-only and has no issued state", () => {
  const draft = createLocalInvoiceDraft({
    workspaceId: "workspace-1",
    shop: { name: "Local Shop" },
    customer: { name: "Customer" },
    lines: [{ name: "Item", quantity: "2", unit: "pc", unitPrice: "15.50" }],
    id: "invoice-1",
  });
  assert.equal(draft.status, "draft");
  assert.equal(draft.total_minor, 3100);
  assert.equal(draft.pdf_artifact, null);
  for (const prohibited of ["discount", "tax", "paid", "due"]) assert.equal(prohibited in draft, false);
});

test("draft invoice lines retain selected catalog price and an explicit override reason", () => {
  const draft = createLocalInvoiceDraft({ workspaceId: "workspace-1", id: "snapshot-1", shop: {}, customer: {}, lines: [{
    name: "Synthetic item", quantity: "1", unit: "pc", unitPrice: "12.00", productId: "product-1", catalogUnitPrice: "10.00", overrideReason: "One-time negotiated price",
  }] });
  assert.deepEqual(draft.lines[0], { name: "Synthetic item", quantity: "1", unit: "pc", unitPrice: "12.00", productId: "product-1", catalogUnitPrice: "10.00", overrideReason: "One-time negotiated price" });
  assert.throws(() => createLocalInvoiceDraft({ workspaceId: "workspace-1", id: "snapshot-2", shop: {}, customer: {}, lines: [{
    name: "Synthetic item", quantity: "1", unit: "pc", unitPrice: "12.00", productId: "product-1", catalogUnitPrice: "10.00",
  }] }), /PRICE_OVERRIDE_REASON_REQUIRED/);
});

test("drafts retain catalogue identity and immutable product description snapshots", () => {
  const draft = createLocalInvoiceDraft({ workspaceId: "workspace-1", id: "catalog-snapshot", shop: {}, customer: {}, lines: [{
    name: "Synthetic tea", description: "Original product description", catalogProductId: "stable-product-id", quantity: "2", unit: "Box", unitPrice: "12.00", catalogUnitPrice: "12.00",
  }] });
  assert.deepEqual(draft.lines[0], { name: "Synthetic tea", description: "Original product description", catalogProductId: "stable-product-id", quantity: "2", unit: "Box", unitPrice: "12.00", catalogUnitPrice: "12.00" });
  assert.equal(draft.total_minor, 2400);
});

test("draft snapshot preserves selected currency code and minor-unit scale", () => {
  const draft = createLocalInvoiceDraft({ workspaceId: "workspace-1", id: "kwd-draft", currency: "KWD", shop: {}, customer: {}, lines: [{ name: "Demo item", quantity: "1", unit: "pc", unitPrice: "1.234" }] });
  assert.equal(draft.currency, "KWD");
  assert.equal(draft.currency_minor_factor, 1000);
  assert.equal(draft.total_minor, 1234);
});

test("fingerprint changes when invoice content changes", () => {
  const invoice = { shop: {}, customer: {}, lines: [{ name: "A", quantity: "1", unitPrice: "2" }], total_minor: 200 };
  const first = invoiceContentFingerprint(invoice);
  invoice.lines[0].quantity = "2";
  invoice.total_minor = 400;
  assert.notEqual(invoiceContentFingerprint(invoice), first);
});

test("invoice content fingerprint includes workspace currency", () => {
  const invoice = { currency: "USD", shop: {}, customer: {}, lines: [], total_minor: 500 };
  const usd = invoiceContentFingerprint(invoice);
  invoice.currency = "JPY";
  assert.notEqual(invoiceContentFingerprint(invoice), usd);
});

test("backup validation rejects malformed or cross-workspace invoice records", () => {
  const valid = {
    schemaVersion: 1,
    workspace: { id: "workspace-1" },
    data: { invoices: [createLocalInvoiceDraft({ workspaceId: "workspace-1", id: "i1", shop: { name: "QA Shop" }, customer: {}, lines: [{ name: "Rice", quantity: "1", unit: "kg", unitPrice: "10" }] })], products: [], customers: [] },
  };
  assert.equal(validateLocalBackup(valid), true);
  assert.throws(() => validateLocalBackup({
    ...valid,
    data: { ...valid.data, invoices: [{ ...valid.data.invoices[0], workspace_id: "other" }] },
  }), /INVALID_BACKUP_RECORD/);
});

test("backup merge applies newer cloud records and preserves newer local edits", () => {
  const local = { id: "i1", updated_at: "2026-11-24T10:00:00.000Z" };
  const olderBackup = { id: "i1", updated_at: "2026-11-24T09:00:00.000Z" };
  const newerBackup = { id: "i1", updated_at: "2026-11-24T11:00:00.000Z" };
  assert.equal(shouldApplyBackupRecord(local, olderBackup), false);
  assert.equal(shouldApplyBackupRecord(local, newerBackup), true);
  assert.equal(shouldApplyBackupRecord(null, olderBackup), true);
  assert.equal(shouldApplyBackupRecord(local, { id: "i1", updated_at: local.updated_at }), false);
});

test("backup validation rejects cross-workspace product and customer records", () => {
  const base = {
    schemaVersion: 1,
    workspace: { id: "workspace-1" },
    data: { invoices: [], products: [{ id: "p1", workspace_id: "workspace-1", name: "Rice", unit: "kg", unitPrice: "10" }], customers: [] },
  };
  assert.equal(validateLocalBackup(base), true);
  assert.throws(() => validateLocalBackup({
    ...base,
    data: { ...base.data, products: [{ id: "p1", workspace_id: "other" }] },
  }), /INVALID_BACKUP_RECORD/);
});


test("shared Product and invoice unit-price validation preserves positive-price policy", () => {
  assert.deepEqual(validateLocalUnitPrice("0.01"), { valid: true, reason: null, minor: 1 });
  assert.deepEqual(validateLocalUnitPrice("12.50"), { valid: true, reason: null, minor: 1250 });
  assert.equal(validateLocalUnitPrice("0").valid, false);
  assert.equal(validateLocalUnitPrice("-1").valid, false);
  assert.equal(validateLocalUnitPrice("1.001").valid, false);
  assert.equal(validateLocalUnitPrice("abc").valid, false);
  assert.equal(calculateLocalInvoice([{ name: "Free item", quantity: "1", unitPrice: "0" }]).valid, false);
});


test("workspace ownership assertion rejects cross-workspace mutation targets", () => {
  const target = { id: "customer-b", workspace_id: "workspace-b", name: "Synthetic B" };
  assert.equal(assertLocalWorkspaceOwnership(target, "workspace-b"), true);
  assert.throws(() => assertLocalWorkspaceOwnership(target, "workspace-a"), /WORKSPACE_MISMATCH/);
  assert.throws(() => assertLocalWorkspaceOwnership(null, "workspace-a"), /LOCAL_RECORD_NOT_FOUND/);
});

function makeValidIntegrityBackup() {
  const workspaceId = "workspace-qa";

  return {
    schemaVersion: 1,
    workspace: { id: workspaceId, name: "QA Shop" },
    data: {
      products: [{
        id: "p1", workspace_id: workspaceId,
        name: "Rice", unit: "kg", unitPrice: "25.50"
      }],
      customers: [{
        id: "c1", workspace_id: workspaceId,
        name: "QA Customer", phone: ""
      }],
      invoices: [createLocalInvoiceDraft({
        workspaceId,
        id: "i1",
        shop: { name: "QA Shop" },
        customer: { name: "QA Customer" },
        lines: [{
          name: "Rice", quantity: "2",
          unit: "kg", unitPrice: "25.50"
        }]
      })]
    }
  };
}

test("DT-002 accepts a valid local backup", () => {
  assert.equal(validateLocalBackup(makeValidIntegrityBackup()), true);
});

test("v1/v2/v3 backups retain BDT semantics and v4 validates currency-tagged snapshots", () => {
  for (const schemaVersion of [1, 2, 3]) {
    const legacy = { ...makeValidIntegrityBackup(), schemaVersion };
    if (schemaVersion >= 2) Object.assign(legacy.data, { purchaseReceipts: [], stockMovements: [] });
    if (schemaVersion >= 3) Object.assign(legacy.data, { completedSales: [], operatingExpenses: [] });
    assert.equal(validateLocalBackup(legacy), true, `schema ${schemaVersion} stays compatible`);
    legacy.data.products[0].currency = "USD";
    assert.throws(() => validateLocalBackup(legacy), /INVALID_BACKUP_RECORD/, "legacy backup cannot relabel its BDT amounts");
  }
  const draft = createLocalInvoiceDraft({ workspaceId: "currency-ws", id: "currency-invoice", currency: "KWD", shop: {}, customer: {}, lines: [{ name: "Synthetic", quantity: "1", unit: "pc", unitPrice: "1.234" }] });
  const v4 = { schemaVersion: 4, workspace: { id: "currency-ws", currency: "KWD" }, data: { invoices: [{ ...draft, currency: "KWD" }], products: [], customers: [{ id: "customer-1", workspace_id: "currency-ws", name: "Synthetic customer", phone: "", balance_minor: 1250, currency: "KWD" }], purchaseReceipts: [], stockMovements: [], completedSales: [], operatingExpenses: [] } };
  assert.equal(validateLocalBackup(v4), true);
  assert.throws(() => validateLocalBackup({ ...v4, workspace: { ...v4.workspace, currency: "BDT" } }), /INVALID_BACKUP_RECORD/);
  assert.throws(() => validateLocalBackup({ ...v4, data: { ...v4.data, customers: [{ ...v4.data.customers[0], currency: undefined }] } }), /INVALID_BACKUP_RECORD/);
});

test("DT-B01-QA-R4 accepts verified historical v1 additive fields", () => {
  const backup = makeHistoricalV1AdditiveBackup();
  assert.equal(validateLocalBackup(backup), true);
  assert.equal(backup.schemaVersion, 1);
  assert.equal(backup.workspace.settings_version, 3);
  assert.equal(backup.data.invoices[0].invoice_number, "INV-000007");
  assert.deepEqual(Object.keys(backup.data.invoices[0].billing).sort(),
    ["discount", "service_rate", "tax_id", "vat_rate"]);
  assert.deepEqual(Object.keys(backup.data.invoices[0].payment).sort(),
    ["method", "paid", "txn_id"]);
});

test("DT-B01-QA-R4 rejects historical billing-adjusted total with exact code", () => {
  assert.throws(
    () => validateLocalBackup(makeHistoricalBillingAdjustedBackup()),
    error => error instanceof Error && error.message === "INVALID_BACKUP_INVOICE"
  );
});

test("DT-002 rejects invalid backup product prices", () => {
  for (const price of ["0", "-1", "1.001", "abc", ""]) {
    const backup = makeValidIntegrityBackup();
    backup.data.products[0].unitPrice = price;

    assert.throws(
      () => validateLocalBackup(backup),
      /INVALID_BACKUP_PRODUCT/
    );
  }
});

test("DT-002 rejects incomplete customer records", () => {
  const backup = makeValidIntegrityBackup();
  backup.data.customers[0].name = "";

  assert.throws(
    () => validateLocalBackup(backup),
    /INVALID_BACKUP_CUSTOMER/
  );
});

test("DT-002 rejects incorrect invoice totals", () => {
  const backup = makeValidIntegrityBackup();
  backup.data.invoices[0].total_minor = 1;

  assert.throws(
    () => validateLocalBackup(backup),
    /INVALID_BACKUP_INVOICE/
  );
});

test("DT-002 rejects issued invoices", () => {
  const backup = makeValidIntegrityBackup();
  backup.data.invoices[0].status = "issued";

  assert.throws(
    () => validateLocalBackup(backup),
    /INVALID_BACKUP_INVOICE/
  );
});

test("DT-002 rejects duplicate record IDs", () => {
  const backup = makeValidIntegrityBackup();
  backup.data.products.push({ ...backup.data.products[0] });

  assert.throws(
    () => validateLocalBackup(backup),
    /INVALID_BACKUP_RECORD/
  );
});

test("DT-002 rejects cross-workspace records", () => {
  const backup = makeValidIntegrityBackup();
  backup.data.customers[0].workspace_id = "other";

  assert.throws(
    () => validateLocalBackup(backup),
    /INVALID_BACKUP_RECORD/
  );
});

test("DT-002 rejects reserved workspace ID", () => {
  const backup = makeValidIntegrityBackup();
  backup.workspace.id = "active";

  assert.throws(
    () => validateLocalBackup(backup),
    /INVALID_BACKUP_FORMAT/
  );
});
