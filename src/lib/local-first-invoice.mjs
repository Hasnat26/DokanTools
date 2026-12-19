import { calculateReceiptCostAllocation, parseInventoryQuantity } from "./local-inventory-domain.mjs";
import { currencyMinorFactor, formatLocalCurrency, isLocalCurrency, parseCurrencyMinor } from "./local-currency.mjs";
import { validateGoogleMapsUrl } from "./shop-branding.mjs";
import { validateStoredLogo } from "./shop-logo.mjs";

export function validateLocalUnitPrice(value, currency = "BDT") {
  const minor = parseCurrencyMinor(value, currency);
  if (minor === null) return { valid: false, reason: "INVALID_PRICE", minor: null };
  if (minor <= 0) return { valid: false, reason: "PRICE_MUST_BE_POSITIVE", minor };
  return { valid: true, reason: null, minor };
}

export function calculateLocalInvoice(lines, currency = "BDT") {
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
    const price = validateLocalUnitPrice(line?.unitPrice, currency);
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

// All adjustments are integer minor units. VAT is rounded half-up once on the
// taxable base; inclusive prices extract the VAT already present in subtotal.
/** @param {{subtotalMinor:number, discountMinor?:number, serviceChargeMinor?:number, vatRate?:string, vatInclusive?:boolean, paidMinor?:number|null}} input */
export function calculateQuickInvoiceTotals({ subtotalMinor, discountMinor = 0, serviceChargeMinor = 0, vatRate = "", vatInclusive = false, paidMinor = null }) {
  const invalid = reason => ({ valid: false, reason, subtotalMinor, discountMinor, serviceChargeMinor, vatMinor: 0, grandTotalMinor: 0, paidMinor, dueMinor: null, vatRate: String(vatRate ?? ""), vatInclusive: Boolean(vatInclusive) });
  if (![subtotalMinor, discountMinor, serviceChargeMinor].every(Number.isSafeInteger) || subtotalMinor < 0 || discountMinor < 0 || serviceChargeMinor < 0 || discountMinor > subtotalMinor) return invalid("INVALID_ADJUSTMENTS");
  const rateText = String(vatRate ?? "").trim();
  if (rateText && (!/^(?:0|[1-9]\d?)(?:\.\d{1,2})?$/.test(rateText) || Number(rateText) > 100)) return invalid("INVALID_VAT_RATE");
  const base = subtotalMinor - discountMinor;
  const rate = rateText ? Number(rateText) : 0;
  const vatMinor = rate ? Math.round(vatInclusive ? base * rate / (100 + rate) : base * rate / 100) : 0;
  const grandTotalMinor = base + serviceChargeMinor + (vatInclusive ? 0 : vatMinor);
  if (!Number.isSafeInteger(grandTotalMinor) || grandTotalMinor < 0 || !Number.isSafeInteger(vatMinor)) return invalid("TOTAL_OVERFLOW");
  if (paidMinor !== null && (!Number.isSafeInteger(paidMinor) || paidMinor < 0 || paidMinor > grandTotalMinor)) return invalid("INVALID_PAID_AMOUNT");
  return { valid: true, subtotalMinor, discountMinor, serviceChargeMinor, vatMinor, grandTotalMinor, paidMinor, dueMinor: paidMinor === null ? null : grandTotalMinor - paidMinor, vatRate: rateText, vatInclusive: Boolean(vatInclusive) };
}

export function formatLocalBDT(minor) {
  if (!Number.isSafeInteger(minor) || minor < 0) return "—";
  return formatLocalCurrency(minor, "BDT").replace(/^BDT\s*/, "");
}

/** @param {{workspaceId:string, shop?:any, customer?:any, lines:any[], currency?:string, optional?:Record<string, unknown>, id?:string}} input */
export function createLocalInvoiceDraft({ workspaceId, shop, customer, lines, currency = "BDT", optional = {}, id = globalThis.crypto?.randomUUID?.() }) {
  if (!workspaceId || !id) throw new Error("WORKSPACE_AND_INVOICE_ID_REQUIRED");
  if (!isLocalCurrency(currency)) throw new Error("UNSUPPORTED_CURRENCY");
  const calculation = calculateLocalInvoice(lines, currency);
  if (!calculation.valid) throw new Error(calculation.reason);
  if (lines.some(line => line.productId && !validateLocalUnitPrice(line.catalogUnitPrice, currency).valid)) throw new Error("INVALID_CATALOG_PRICE_SNAPSHOT");
  if (lines.some(line => line.productId && line.catalogUnitPrice &&
      validateLocalUnitPrice(line.catalogUnitPrice, currency).minor !== validateLocalUnitPrice(line.unitPrice, currency).minor &&
      !String(line.overrideReason || "").trim())) {
    throw new Error("PRICE_OVERRIDE_REASON_REQUIRED");
  }
  const now = new Date().toISOString();
  return {
    id,
    workspace_id: workspaceId,
    schema_version: 1,
    currency,
    currency_minor_factor: currencyMinorFactor(currency),
    status: "draft",
    created_at: now,
    updated_at: now,
    revision: 1,
    shop: {
      name: String(shop?.name ?? "").trim(),
      address: String(shop?.address ?? "").trim(),
      phone: String(shop?.phone ?? "").trim(),
      ...(typeof shop?.logoDataUrl === "string" && shop.logoDataUrl ? { logo_data_url: shop.logoDataUrl } : {}),
      ...(typeof shop?.mapUrl === "string" && shop.mapUrl ? { map_url: shop.mapUrl } : {}),
      ...(typeof shop?.bin === "string" && shop.bin.trim() ? { bin: shop.bin.trim() } : {}),
      ...(typeof shop?.footerMessage === "string" && shop.footerMessage.trim() ? { footer_message: shop.footerMessage.trim() } : {}),
    },
    customer: {
      name: String(customer?.name ?? "").trim(),
      phone: String(customer?.phone ?? "").trim(),
    },
    optional: { ...optional },
    lines: lines.map(line => ({
      name: String(line.name).trim(),
      ...(typeof line.description === "string" && line.description.trim() ? { description: line.description.trim() } : {}),
      ...(typeof line.catalogProductId === "string" && line.catalogProductId ? { catalogProductId: line.catalogProductId } : {}),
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

  if (!object(backup) || ![1, 2, 3, 4, 5].includes(backup.schemaVersion) ||
      !object(backup.workspace) ||
      !nonEmpty(backup.workspace.id) ||
      backup.workspace.id === "active" ||
      !object(backup.data) ||
      (backup.schemaVersion >= 4 && !isLocalCurrency(backup.workspace.currency)) ||
      (backup.schemaVersion >= 5 && backup.workspace.logo_data_url !== undefined && backup.workspace.logo_data_url !== "" && !validateStoredLogo(backup.workspace.logo_data_url).ok) ||
      (backup.schemaVersion >= 5 && backup.workspace.map_url !== undefined && backup.workspace.map_url !== "" && !validateGoogleMapsUrl(backup.workspace.map_url)) ||
      !Array.isArray(backup.data.invoices) ||
      !Array.isArray(backup.data.products) ||
      !Array.isArray(backup.data.customers) ||
      (backup.schemaVersion >= 2 && (!Array.isArray(backup.data.purchaseReceipts) || !Array.isArray(backup.data.stockMovements))) ||
      (backup.schemaVersion >= 3 && (!Array.isArray(backup.data.completedSales) || !Array.isArray(backup.data.operatingExpenses)))) {
    throw new Error("INVALID_BACKUP_FORMAT");
  }

  const backupCurrency = backup.schemaVersion >= 4 ? backup.workspace.currency : "BDT";
  const stores = backup.schemaVersion >= 3
    ? ["invoices", "products", "customers", "purchaseReceipts", "stockMovements", "completedSales", "operatingExpenses"]
    : backup.schemaVersion === 2
      ? ["invoices", "products", "customers", "purchaseReceipts", "stockMovements"]
      : ["invoices", "products", "customers"];
  for (const storeName of stores) {
    const ids = new Set();

    for (const record of backup.data[storeName]) {
      if (!object(record) || !nonEmpty(record.id) ||
          record.workspace_id !== backup.workspace.id ||
          ids.has(record.id) ||
          (record.currency !== undefined && record.currency !== backupCurrency) ||
          (backup.schemaVersion >= 4 && record.currency !== backupCurrency)) {
        throw new Error("INVALID_BACKUP_RECORD");
      }

      ids.add(record.id);

      if (storeName === "invoices" && record.optional !== undefined) {
        const optional = record.optional;
        if (!object(optional) || (optional.orderType !== undefined && typeof optional.orderType !== "string") ||
            (optional.counterReference !== undefined && typeof optional.counterReference !== "string") ||
            (optional.referenceNumber !== undefined && typeof optional.referenceNumber !== "string") ||
            (optional.businessNote !== undefined && typeof optional.businessNote !== "string") ||
            (optional.paymentMethod !== undefined && typeof optional.paymentMethod !== "string") ||
            (optional.vatRate !== undefined && typeof optional.vatRate !== "string") ||
            (optional.vatInclusive !== undefined && typeof optional.vatInclusive !== "boolean") ||
            !["discountMinor", "serviceChargeMinor"].every(key => optional[key] === undefined || (Number.isSafeInteger(optional[key]) && optional[key] >= 0)) ||
            (optional.paidMinor !== undefined && optional.paidMinor !== null && (!Number.isSafeInteger(optional.paidMinor) || optional.paidMinor < 0))) throw new Error("INVALID_BACKUP_INVOICE_OPTIONAL_FIELDS");
        const totals = calculateQuickInvoiceTotals({ subtotalMinor: record.total_minor, ...optional });
        if (!totals.valid) throw new Error("INVALID_BACKUP_INVOICE_OPTIONAL_FIELDS");
      }

      if (storeName === "products") {
        if (!nonEmpty(record.name) ||
            !nonEmpty(record.unit) ||
            !validateLocalUnitPrice(record.unitPrice, backupCurrency).valid ||
            (record.description !== undefined && typeof record.description !== "string") ||
            (record.stock_quantity !== undefined && (typeof record.stock_quantity !== "string" || !/^(?:0|[1-9]\d*)(?:\.\d{1,3})?$/.test(record.stock_quantity))) ||
            (record.archived !== undefined && typeof record.archived !== "boolean")) {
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
            (record.shop.footer_message !== undefined && typeof record.shop.footer_message !== "string") ||
            (backup.schemaVersion >= 5 && record.shop.logo_data_url !== undefined && record.shop.logo_data_url !== "" && !validateStoredLogo(record.shop.logo_data_url).ok) ||
            (backup.schemaVersion >= 5 && record.shop.map_url !== undefined && record.shop.map_url !== "" && !validateGoogleMapsUrl(record.shop.map_url)) ||
            typeof record.customer.name !== "string" ||
            typeof record.customer.phone !== "string" ||
            (backup.schemaVersion >= 4 && record.currency !== backupCurrency) ||
            !Array.isArray(record.lines) ||
            !record.lines.every(line =>
              object(line) &&
              nonEmpty(line.name) &&
              (line.description === undefined || typeof line.description === "string") &&
              (line.catalogProductId === undefined || (typeof line.catalogProductId === "string" && line.catalogProductId.length > 0)) &&
              typeof line.quantity === "string" &&
              typeof line.unit === "string" &&
              typeof line.unitPrice === "string" &&
              (line.productId === undefined || (nonEmpty(line.productId) && validateLocalUnitPrice(line.catalogUnitPrice, backupCurrency).valid)) &&
              (line.catalogUnitPrice === undefined || validateLocalUnitPrice(line.catalogUnitPrice, backupCurrency).valid) &&
              (!(line.productId && line.catalogUnitPrice && validateLocalUnitPrice(line.catalogUnitPrice, backupCurrency).minor !== validateLocalUnitPrice(line.unitPrice, backupCurrency).minor) || nonEmpty(line.overrideReason))) ||
            !Number.isSafeInteger(record.total_minor)) {
          throw new Error("INVALID_BACKUP_INVOICE");
        }

        const calculation = calculateLocalInvoice(record.lines, backupCurrency);

        if (!calculation.valid ||
            calculation.totalMinor !== record.total_minor ||
            record.pdf_artifact != null) {
          throw new Error("INVALID_BACKUP_INVOICE");
        }
      }

      if (storeName === "stockMovements") {
        if (!nonEmpty(record.product_id) || !nonEmpty(record.event_type) || !nonEmpty(record.event_id) ||
            !["opening_stock", "purchase_receipt", ...(backup.schemaVersion >= 3 ? ["completed_sale"] : [])].includes(record.event_type) ||
            !Number.isSafeInteger(record.quantityDeltaMilli) || !Number.isSafeInteger(record.valueDeltaMinor) ||
            (record.event_type === "completed_sale" ? record.quantityDeltaMilli >= 0 || record.valueDeltaMinor > 0 : record.quantityDeltaMilli <= 0 || record.valueDeltaMinor <= 0) || !nonEmpty(record.unit) ||
            !nonEmpty(record.effective_at) || !nonEmpty(record.recorded_at)) throw new Error("INVALID_BACKUP_STOCK_MOVEMENT");
      }

      if (storeName === "purchaseReceipts") {
        if (!Array.isArray(record.lines) || !nonEmpty(record.received_at) || record.currency !== backupCurrency || record.allocationMethod !== "extended_purchase_value" || !Array.isArray(record.directCosts) ||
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

  if (backup.schemaVersion >= 2) {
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

  if (backup.schemaVersion >= 3) {
    const products = new Map(backup.data.products.map(product => [product.id, product]));
    const invoices = new Map(backup.data.invoices.map(invoice => [invoice.id, invoice]));
    const sales = new Map(backup.data.completedSales.map(sale => [sale.id, sale]));
    for (const sale of backup.data.completedSales) {
      if (sale.status !== "completed" || sale.invoice_issued !== false || !nonEmpty(sale.completed_at) || !nonEmpty(sale.source_draft_id) || !nonEmpty(sale.request_fingerprint) ||
          !Array.isArray(sale.lines) || !sale.lines.length || !Number.isSafeInteger(sale.total_minor) || sale.total_minor <= 0 ||
          !Number.isSafeInteger(sale.cogs_minor) || sale.cogs_minor < 0 ||
          !sale.lines.every(line => object(line) && nonEmpty(line.productId) && products.has(line.productId) && nonEmpty(line.name) && nonEmpty(line.unit) &&
            Number.isSafeInteger(line.quantityMilli) && line.quantityMilli > 0 && Number.isSafeInteger(line.unitPriceMinor) && line.unitPriceMinor > 0 &&
            Number.isSafeInteger(line.lineTotalMinor) && line.lineTotalMinor === Math.round(line.quantityMilli * line.unitPriceMinor / 1000) && Number.isSafeInteger(line.cogsMinor) && line.cogsMinor >= 0 &&
            validateLocalUnitPrice(line.catalogUnitPrice, backupCurrency).valid && typeof line.overrideReason === "string") ||
          sale.lines.reduce((sum, line) => sum + line.lineTotalMinor, 0) !== sale.total_minor ||
          sale.lines.reduce((sum, line) => sum + line.cogsMinor, 0) !== sale.cogs_minor) throw new Error("INVALID_BACKUP_COMPLETED_SALE");
      if (sale.source_draft_id) {
        const draft = invoices.get(sale.source_draft_id);
        if (!draft || draft.workspace_id !== sale.workspace_id || draft.status !== "draft" || draft.lines.length !== sale.lines.length ||
            draft.lines.some((line, index) => line.productId !== sale.lines[index].productId || line.name !== sale.lines[index].name || line.unit !== sale.lines[index].unit || parseInventoryQuantity(line.quantity) !== sale.lines[index].quantityMilli || validateLocalUnitPrice(line.unitPrice, backupCurrency).minor !== sale.lines[index].unitPriceMinor || (line.catalogUnitPrice || "") !== (sale.lines[index].catalogUnitPrice || "") || (line.overrideReason || "") !== (sale.lines[index].overrideReason || ""))) throw new Error("INVALID_BACKUP_COMPLETED_SALE");
      }
    }
    for (const expense of backup.data.operatingExpenses) {
      const expenseDate = String(expense.expense_date || "");
      const parsedExpenseDate = Date.parse(`${expenseDate}T00:00:00.000Z`);
      const validDate = /^\d{4}-\d{2}-\d{2}$/.test(expenseDate) && Number.isFinite(parsedExpenseDate) && new Date(parsedExpenseDate).toISOString().slice(0, 10) === expenseDate;
      if (!validDate || !nonEmpty(expense.category) || !nonEmpty(expense.description) || !Number.isSafeInteger(expense.amount_minor) || expense.amount_minor <= 0) throw new Error("INVALID_BACKUP_OPERATING_EXPENSE");
    }
    for (const movement of backup.data.stockMovements.filter(item => item.event_type === "completed_sale")) {
      const sale = sales.get(movement.event_id);
      if (!sale || !products.has(movement.product_id) || movement.quantityDeltaMilli >= 0 || movement.valueDeltaMinor > 0 ||
          !sale.lines.some(line => line.productId === movement.product_id)) throw new Error("INVALID_BACKUP_STOCK_MOVEMENT");
    }
    for (const sale of backup.data.completedSales) {
      for (const productId of new Set(sale.lines.map(line => line.productId))) {
        const movements = backup.data.stockMovements.filter(item => item.event_type === "completed_sale" && item.event_id === sale.id && item.product_id === productId);
        const lines = sale.lines.filter(line => line.productId === productId);
        if (movements.length !== 1 || movements[0].quantityDeltaMilli !== -lines.reduce((sum, line) => sum + line.quantityMilli, 0) || movements[0].valueDeltaMinor !== -lines.reduce((sum, line) => sum + line.cogsMinor, 0)) throw new Error("INVALID_BACKUP_COMPLETED_SALE");
      }
    }
  }

  return true;
}

export function invoiceContentFingerprint(invoice) {
  return JSON.stringify({
    currency: invoice.currency || "BDT",
    shop: invoice.shop,
    customer: invoice.customer,
    lines: invoice.lines,
    total_minor: invoice.total_minor,
  });
}
