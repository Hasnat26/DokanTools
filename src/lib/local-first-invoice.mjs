import { calculateReceiptCostAllocation } from "./local-inventory-domain.mjs";

const toMinor = value => {
  const text = String(value ?? "").trim();
  if (!/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(text)) return null;
  const [whole, fraction = ""] = text.split(".");
  const minor = Number(whole) * 100 + Number((fraction + "00").slice(0, 2));
  return Number.isSafeInteger(minor) ? minor : null;
};

export function validateLocalUnitPrice(value) {
  const minor = toMinor(value);
  if (minor === null) return { valid: false, reason: "INVALID_PRICE", minor: null };
  if (minor <= 0) return { valid: false, reason: "PRICE_MUST_BE_POSITIVE", minor };
  return { valid: true, reason: null, minor };
}

export function calculateLocalInvoice(lines) {
  if (!Array.isArray(lines) || lines.length === 0) {
    return { valid: false, reason: "EMPTY_INVOICE", lineTotalsMinor: [], totalMinor: 0 };
  }
  const lineTotalsMinor = [];
  let totalMinor = 0;
  for (const line of lines) {
    const name = String(line?.name ?? "").trim();
    const quantityText = String(line?.quantity ?? "").trim();
    if (!name) return { valid: false, reason: "ITEM_NAME_REQUIRED", lineTotalsMinor: [], totalMinor: 0 };
    if (!/^(?:0|[1-9]\d*)(?:\.\d{1,3})?$/.test(quantityText)) {
      return { valid: false, reason: "INVALID_QUANTITY", lineTotalsMinor: [], totalMinor: 0 };
    }
    const quantity = Number(quantityText);
    const price = validateLocalUnitPrice(line?.unitPrice);
    const priceMinor = price.minor;
    if (!Number.isFinite(quantity) || quantity <= 0 || !price.valid) {
      return { valid: false, reason: "INVALID_LINE", lineTotalsMinor: [], totalMinor: 0 };
    }
    const lineMinor = Math.round(quantity * priceMinor);
    if (!Number.isSafeInteger(lineMinor) || lineMinor <= 0) {
      return { valid: false, reason: "INVALID_LINE_AMOUNT", lineTotalsMinor: [], totalMinor: 0 };
    }
    totalMinor += lineMinor;
    if (!Number.isSafeInteger(totalMinor)) {
      return { valid: false, reason: "TOTAL_OVERFLOW", lineTotalsMinor: [], totalMinor: 0 };
    }
    lineTotalsMinor.push(lineMinor);
  }
  return { valid: true, reason: null, lineTotalsMinor, totalMinor };
}

export function formatLocalBDT(minor) {
  if (!Number.isSafeInteger(minor) || minor < 0) return "—";
  return new Intl.NumberFormat("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(minor / 100);
}

export function createLocalInvoiceDraft({ workspaceId, shop, customer, lines, id = globalThis.crypto?.randomUUID?.() }) {
  if (!workspaceId || !id) throw new Error("WORKSPACE_AND_INVOICE_ID_REQUIRED");
  const calculation = calculateLocalInvoice(lines);
  if (!calculation.valid) throw new Error(calculation.reason);
  if (lines.some(line => line.productId && !validateLocalUnitPrice(line.catalogUnitPrice).valid)) throw new Error("INVALID_CATALOG_PRICE_SNAPSHOT");
  if (lines.some(line => line.productId && line.catalogUnitPrice &&
      validateLocalUnitPrice(line.catalogUnitPrice).minor !== validateLocalUnitPrice(line.unitPrice).minor &&
      !String(line.overrideReason || "").trim())) {
    throw new Error("PRICE_OVERRIDE_REASON_REQUIRED");
  }
  const now = new Date().toISOString();
  return {
    id,
    workspace_id: workspaceId,
    schema_version: 1,
    status: "draft",
    created_at: now,
    updated_at: now,
    revision: 1,
    shop: {
      name: String(shop?.name ?? "").trim(),
      address: String(shop?.address ?? "").trim(),
      phone: String(shop?.phone ?? "").trim(),
    },
    customer: {
      name: String(customer?.name ?? "").trim(),
      phone: String(customer?.phone ?? "").trim(),
    },
    lines: lines.map(line => ({
      name: String(line.name).trim(),
      quantity: String(line.quantity),
      unit: String(line.unit ?? "").trim(),
      unitPrice: String(line.unitPrice),
      ...(typeof line.productId === "string" && line.productId ? { productId: line.productId } : {}),
      ...(typeof line.catalogUnitPrice === "string" && line.catalogUnitPrice ? { catalogUnitPrice: line.catalogUnitPrice } : {}),
      ...(typeof line.overrideReason === "string" && line.overrideReason.trim() ? { overrideReason: line.overrideReason.trim() } : {}),
    })),
    total_minor: calculation.totalMinor,
    pdf_artifact: null,
  };
}

export function shouldApplyBackupRecord(localRecord, incomingRecord) {
  if (!localRecord) return true;
  const localTime = Date.parse(localRecord.updated_at || localRecord.created_at || "");
  const incomingTime = Date.parse(incomingRecord.updated_at || incomingRecord.created_at || "");
  if (!Number.isFinite(localTime)) return Number.isFinite(incomingTime);
  if (!Number.isFinite(incomingTime)) return false;
  // Local record wins ties; a backup only replaces a record when it is newer.
  return incomingTime > localTime;
}

export function validateLocalBackup(backup) {
  const nonEmpty = value =>
    typeof value === "string" && value.trim().length > 0;

  const object = value =>
    value !== null && typeof value === "object" &&
    !Array.isArray(value);

  if (!object(backup) || ![1, 2].includes(backup.schemaVersion) ||
      !object(backup.workspace) ||
      !nonEmpty(backup.workspace.id) ||
      backup.workspace.id === "active" ||
      !object(backup.data) ||
      !Array.isArray(backup.data.invoices) ||
      !Array.isArray(backup.data.products) ||
      !Array.isArray(backup.data.customers) ||
      (backup.schemaVersion === 2 && (!Array.isArray(backup.data.purchaseReceipts) || !Array.isArray(backup.data.stockMovements)))) {
    throw new Error("INVALID_BACKUP_FORMAT");
  }

  const stores = backup.schemaVersion === 2
    ? ["invoices", "products", "customers", "purchaseReceipts", "stockMovements"]
    : ["invoices", "products", "customers"];
  for (const storeName of stores) {
    const ids = new Set();

    for (const record of backup.data[storeName]) {
      if (!object(record) || !nonEmpty(record.id) ||
          record.workspace_id !== backup.workspace.id ||
          ids.has(record.id)) {
        throw new Error("INVALID_BACKUP_RECORD");
      }

      ids.add(record.id);

      if (storeName === "products") {
        if (!nonEmpty(record.name) ||
            !nonEmpty(record.unit) ||
            !validateLocalUnitPrice(record.unitPrice).valid) {
          throw new Error("INVALID_BACKUP_PRODUCT");
        }
      }

      if (storeName === "customers") {
        if (!nonEmpty(record.name) ||
            typeof record.phone !== "string") {
          throw new Error("INVALID_BACKUP_CUSTOMER");
        }
      }

      if (storeName === "invoices") {
        if (record.status !== "draft" ||
            !object(record.shop) ||
            !object(record.customer) ||
            typeof record.shop.name !== "string" ||
            typeof record.shop.address !== "string" ||
            typeof record.shop.phone !== "string" ||
            typeof record.customer.name !== "string" ||
            typeof record.customer.phone !== "string" ||
            !Array.isArray(record.lines) ||
            !record.lines.every(line =>
              object(line) &&
              nonEmpty(line.name) &&
              typeof line.quantity === "string" &&
              typeof line.unit === "string" &&
              typeof line.unitPrice === "string" &&
              (line.productId === undefined || (nonEmpty(line.productId) && validateLocalUnitPrice(line.catalogUnitPrice).valid)) &&
              (line.catalogUnitPrice === undefined || validateLocalUnitPrice(line.catalogUnitPrice).valid) &&
              (!(line.productId && line.catalogUnitPrice && validateLocalUnitPrice(line.catalogUnitPrice).minor !== validateLocalUnitPrice(line.unitPrice).minor) || nonEmpty(line.overrideReason))) ||
            !Number.isSafeInteger(record.total_minor)) {
          throw new Error("INVALID_BACKUP_INVOICE");
        }

        const calculation = calculateLocalInvoice(record.lines);

        if (!calculation.valid ||
            calculation.totalMinor !== record.total_minor ||
            record.pdf_artifact != null) {
          throw new Error("INVALID_BACKUP_INVOICE");
        }
      }

      if (storeName === "stockMovements") {
        if (!nonEmpty(record.product_id) || !nonEmpty(record.event_type) || !nonEmpty(record.event_id) ||
            !["opening_stock", "purchase_receipt"].includes(record.event_type) ||
            !Number.isSafeInteger(record.quantityDeltaMilli) || record.quantityDeltaMilli <= 0 ||
            !Number.isSafeInteger(record.valueDeltaMinor) || record.valueDeltaMinor <= 0 || !nonEmpty(record.unit) ||
            !nonEmpty(record.effective_at) || !nonEmpty(record.recorded_at)) throw new Error("INVALID_BACKUP_STOCK_MOVEMENT");
      }

      if (storeName === "purchaseReceipts") {
        if (!Array.isArray(record.lines) || !nonEmpty(record.received_at) || record.currency !== "BDT" || record.allocationMethod !== "extended_purchase_value" || !Array.isArray(record.directCosts) ||
            !Number.isSafeInteger(record.purchaseTotalMinor) || record.purchaseTotalMinor <= 0 ||
            !Number.isSafeInteger(record.directCostTotalMinor) || record.directCostTotalMinor < 0 ||
            !record.lines.length || !record.lines.every(line => object(line) && nonEmpty(line.id) && nonEmpty(line.productId) &&
              nonEmpty(line.productName) && nonEmpty(line.unit) && Number.isSafeInteger(line.quantityMilli) && line.quantityMilli > 0 &&
              Number.isSafeInteger(line.purchaseUnitCostMinor) && line.purchaseUnitCostMinor > 0 &&
              Number.isSafeInteger(line.purchaseAmountMinor) && line.purchaseAmountMinor > 0 &&
              Number.isSafeInteger(line.allocatedDirectCostMinor) && line.allocatedDirectCostMinor >= 0 &&
              line.landedCostMinor === line.purchaseAmountMinor + line.allocatedDirectCostMinor) ||
            record.lines.reduce((sum, line) => sum + line.purchaseAmountMinor, 0) !== record.purchaseTotalMinor ||
            record.lines.reduce((sum, line) => sum + line.allocatedDirectCostMinor, 0) !== record.directCostTotalMinor ||
            !record.directCosts.every(cost => object(cost) && nonEmpty(cost.id) && nonEmpty(cost.category) && Number.isSafeInteger(cost.amountMinor) && cost.amountMinor > 0) ||
            record.directCosts.reduce((sum, cost) => sum + cost.amountMinor, 0) !== record.directCostTotalMinor ||
            record.directCosts.some(cost => cost.allocationBasis !== "extended_purchase_value")) throw new Error("INVALID_BACKUP_PURCHASE_RECEIPT");
        try {
          const calculated = calculateReceiptCostAllocation(record.lines.map(line => ({ id: line.id, productId: line.productId, quantity: String(line.quantityMilli / 1000), purchaseUnitCostMinor: line.purchaseUnitCostMinor })), record.directCosts);
          if (calculated.purchaseTotalMinor !== record.purchaseTotalMinor || calculated.directCostTotalMinor !== record.directCostTotalMinor ||
              calculated.lines.some((line, index) => line.purchaseAmountMinor !== record.lines[index].purchaseAmountMinor || line.allocatedDirectCostMinor !== record.lines[index].allocatedDirectCostMinor || line.landedCostMinor !== record.lines[index].landedCostMinor)) throw new Error("INVALID_BACKUP_PURCHASE_RECEIPT");
        } catch { throw new Error("INVALID_BACKUP_PURCHASE_RECEIPT"); }
      }
    }
  }

  if (backup.schemaVersion === 2) {
    const products = new Map(backup.data.products.map(product => [product.id, product]));
    const receipts = new Map(backup.data.purchaseReceipts.map(receipt => [receipt.id, receipt]));
    const openedProducts = new Set();
    for (const receipt of backup.data.purchaseReceipts) {
      if (receipt.lines.some(line => !products.has(line.productId))) throw new Error("INVALID_BACKUP_PURCHASE_RECEIPT");
      const receiptProductIds = receipt.lines.map(line => line.productId);
      const receiptLineIds = receipt.lines.map(line => line.id);
      if (new Set(receiptProductIds).size !== receiptProductIds.length || new Set(receiptLineIds).size !== receiptLineIds.length) throw new Error("INVALID_BACKUP_PURCHASE_RECEIPT");
    }
    for (const movement of backup.data.stockMovements) {
      if (movement.event_type === "opening_stock") {
        if (openedProducts.has(movement.product_id)) throw new Error("INVALID_BACKUP_STOCK_MOVEMENT");
        openedProducts.add(movement.product_id);
      }
      if (!products.has(movement.product_id) ||
          (movement.event_type === "purchase_receipt" && !receipts.has(movement.event_id)) ||
          (movement.event_type === "opening_stock" && movement.quantityDeltaMilli <= 0)) {
        throw new Error("INVALID_BACKUP_STOCK_MOVEMENT");
      }
    }
    for (const receipt of backup.data.purchaseReceipts) {
      for (const line of receipt.lines) {
        const movement = backup.data.stockMovements.find(item => item.event_type === "purchase_receipt" && item.event_id === receipt.id && item.product_id === line.productId && item.receipt_line_id === line.id);
        if (!movement || movement.quantityDeltaMilli !== line.quantityMilli || movement.valueDeltaMinor !== line.landedCostMinor || movement.unit !== line.unit) throw new Error("INVALID_BACKUP_PURCHASE_RECEIPT");
      }
      if (backup.data.stockMovements.filter(item => item.event_type === "purchase_receipt" && item.event_id === receipt.id).length !== receipt.lines.length) throw new Error("INVALID_BACKUP_PURCHASE_RECEIPT");
    }
  }

  return true;
}

export function invoiceContentFingerprint(invoice) {
  return JSON.stringify({
    shop: invoice.shop,
    customer: invoice.customer,
    lines: invoice.lines,
    total_minor: invoice.total_minor,
  });
}
