import test from "node:test";
import assert from "node:assert/strict";
import { calculateLocalInvoice, formatLocalBDT } from "../src/lib/local-first-invoice.mjs";
import { removeLocalInvoiceLine } from "../src/lib/local-invoice-lines.mjs";

test("removing an empty placeholder preserves the QA Notebook line and its BDT 100 total", () => {
  const placeholder = { rowKey: 4, name: "", quantity: "1", unit: "pc", unitPrice: "" };
  const qaNotebook = { rowKey: 5, name: "QA Notebook", quantity: "1", unit: "pc", unitPrice: "100" };
  const remaining = removeLocalInvoiceLine([placeholder, qaNotebook], placeholder.rowKey);

  assert.deepEqual(remaining, [qaNotebook]);
  const calculation = calculateLocalInvoice(remaining);
  assert.equal(calculation.valid, true);
  assert.equal(calculation.totalMinor, 10000);
  assert.equal(`BDT ${formatLocalBDT(calculation.totalMinor)}`, "BDT 100.00");
});
