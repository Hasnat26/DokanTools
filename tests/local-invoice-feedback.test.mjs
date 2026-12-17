import test from "node:test";
import assert from "node:assert/strict";
import { formatLocalInvoiceFailure, localInvoiceValidationMessage } from "../src/lib/local-invoice-feedback.mjs";

test("local invoice failures name the action and preserve the operation reason", () => {
  assert.equal(
    formatLocalInvoiceFailure("shopProfile", new Error("Storage is unavailable.")),
    "Could not save the shop profile. Storage is unavailable.",
  );
  assert.equal(
    formatLocalInvoiceFailure("backupImport", new Error("Invalid backup format.")),
    "Could not import the backup. Invalid backup format.",
  );
});

test("local invoice failures without a readable reason remain actionable", () => {
  assert.equal(
    formatLocalInvoiceFailure("pdfShare", null),
    "Could not share the PDF. Please try again.",
  );
});

test("storage and backup error codes are presented as plain English", () => {
  assert.equal(
    formatLocalInvoiceFailure("shopProfile", new Error("LOCAL_STORAGE_UNAVAILABLE")),
    "Could not save the shop profile. IndexedDB is not available in this browser.",
  );
  assert.equal(
    formatLocalInvoiceFailure("backupImport", new Error("INVALID_BACKUP_FORMAT")),
    "Could not import the backup. The selected file is not a valid DokanTools backup.",
  );
});

test("incomplete invoice lines show a clear English validation message", () => {
  assert.equal(
    localInvoiceValidationMessage("ITEM_NAME_REQUIRED"),
    "Enter an item name on each line, or remove unused lines.",
  );
  assert.equal(
    localInvoiceValidationMessage("INVALID_LINE"),
    "Enter a valid quantity and a positive unit price using the selected currency's decimal precision.",
  );
});
